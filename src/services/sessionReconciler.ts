import { db } from '../db/database';
import type {
  SessionCompletionStatus,
  WorkoutSession,
  WorkoutTemplate,
  WorkoutTemplateItem,
} from '../types/models';
import { formatLocalDateISO, generateId, normalizeText, parseLocalDateISO } from '../utils/text';

/**
 * Reconcilia automaticamente sessões de dias anteriores que ficaram 'in_progress'
 * (já que o usuário Zero-Friction não clica em "Finalizar Treino").
 * - Calcula skippedExerciseIds frente ao template planejado (Seção 6.2)
 * - Atualiza lastCompletedTemplateId para o modo cíclico (Seção 4.1)
 * - Aprende automaticamente templates de sessões feitas no Modo Livre (Seção 4.1)
 */
export async function reconcilePastSessions(todayISO: string = formatLocalDateISO()): Promise<void> {
  const allSessions = await db.workoutSessions.toArray();
  const pastSessions = allSessions
    .filter((s) => s.date < todayISO)
    .sort((a, b) => a.date.localeCompare(b.date) || a.startedAt - b.startedAt);

  // 1. Finaliza sessões abertas ('in_progress') e garante aprendizado de sessões livres passadas (exceto Só Cardio e Sessões Avulsas)
  const sessionsToReconcile = pastSessions.filter(
    (s) =>
      s.status === 'in_progress' ||
      (!s.isCardioOnly && !s.isGuestPreset && !s.templateId && s.workoutName.trim().length > 0)
  );

  for (const session of sessionsToReconcile) {
    await finalizeSession(session);
  }

  // 2. Garante que lastCompletedTemplateId esteja sempre sincronizado com a última sessão da rotina (nunca Só Cardio / Avulsa!)
  const refreshedPast = (await db.workoutSessions.toArray())
    .filter((s) => s.date < todayISO && !s.isCardioOnly && !s.isGuestPreset && Boolean(s.templateId))
    .sort((a, b) => b.date.localeCompare(a.date) || b.lastActivityAt - a.lastActivityAt);

  const latestPast = refreshedPast[0];
  if (latestPast?.templateId) {
    const settings = await db.userSettings.get('default');
    if (
      settings &&
      (!settings.lastCompletedSessionDate ||
        latestPast.date > settings.lastCompletedSessionDate ||
        !settings.lastCompletedTemplateId)
    ) {
      await db.userSettings.update('default', {
        lastCompletedTemplateId: latestPast.templateId,
        lastCompletedSessionDate: latestPast.date,
      });
    }
  }
}

export async function finalizeSession(session: WorkoutSession): Promise<void> {
  const logs = await db.setLogs.where('sessionId').equals(session.id).sortBy('createdAt');

  // Se o usuário abriu a tela no dia mas não registrou nenhuma série, descarta sessão vazia
  if (logs.length === 0) {
    await db.workoutSessions.delete(session.id);
    return;
  }

  const completedSet = new Set<string>(logs.map((l) => l.userExerciseId));
  const completedExerciseIds = Array.from(completedSet);

  let plannedExerciseIds = session.plannedExerciseIds || [];
  let templateId = session.templateId;

  // Se a sessão veio de um template, audita skippedExerciseIds
  if (session.isCardioOnly) {
    plannedExerciseIds = [];
  } else if (session.isGuestPreset) {
    plannedExerciseIds =
      plannedExerciseIds.length > 0
        ? plannedExerciseIds
        : (session.guestItems || []).map((it) => it.userExerciseId);
  } else if (templateId) {
    const tpl = await db.workoutTemplates.get(templateId);
    if (tpl && plannedExerciseIds.length === 0) {
      plannedExerciseIds = tpl.items.map((it) => it.userExerciseId);
    }
  } else if (session.workoutName.trim()) {
    // Aprendizado Implícito (Seção 4.1):
    // Se registrou um treino nomeado em modo livre, aprende o template e associa ao dia da semana!
    templateId = await learnTemplateFromSession(session, logs);
    plannedExerciseIds = completedExerciseIds;
  }

  const skippedExerciseIds = plannedExerciseIds.filter((id) => !completedSet.has(id));

  let status: SessionCompletionStatus;
  if (session.isCardioOnly) {
    status = 'full';
  } else if (plannedExerciseIds.length === 0) {
    status = 'free';
  } else if (skippedExerciseIds.length === 0) {
    status = 'full';
  } else {
    status = 'partial';
  }

  const totalVolumeKg = +logs.reduce((acc, l) => acc + (l.volumeKg || 0), 0).toFixed(1);
  const totalCardioMin = logs.reduce((acc, l) => acc + (l.durationMin || 0), 0);

  await db.workoutSessions.update(session.id, {
    templateId,
    status,
    completedAt: session.lastActivityAt || Date.now(),
    plannedExerciseIds,
    completedExerciseIds,
    skippedExerciseIds,
    totalVolumeKg,
    totalCardioMin,
    activeCursor: undefined,
  });

  // Atualiza ponteiro do último treino concluído (Sessões Só Cardio e Avulsas preservam o ciclo sem avançá-lo!)
  const settings = await db.userSettings.get('default');
  if (settings && !session.isCardioOnly && !session.isGuestPreset) {
    const isNewer =
      !settings.lastCompletedSessionDate || session.date >= settings.lastCompletedSessionDate;
    await db.userSettings.update('default', {
      lastCompletedTemplateId:
        isNewer && templateId ? templateId : settings.lastCompletedTemplateId,
      lastCompletedSessionDate: isNewer ? session.date : settings.lastCompletedSessionDate,
      activeSessionId: settings.activeSessionId === session.id ? undefined : settings.activeSessionId,
    });
  } else if (settings && settings.activeSessionId === session.id) {
    await db.userSettings.update('default', { activeSessionId: undefined });
  }
}

async function learnTemplateFromSession(
  session: WorkoutSession,
  logs: { userExerciseId: string; exerciseNameSnapshot: string; type: 'strength' | 'cardio'; isSubSet?: boolean; weightUnit?: 'kg' | 'plates'; durationMin?: number }[]
): Promise<string> {
  const normName = normalizeText(session.workoutName);
  const weekday = parseLocalDateISO(session.date).getDay();

  // Agrupa exercícios na ordem em que foram feitos e conta séries principais
  const orderIds: string[] = [];
  const counts = new Map<string, number>();
  const meta = new Map<string, { name: string; type: 'strength' | 'cardio'; weightUnit?: 'kg' | 'plates'; durationMin?: number }>();

  for (const log of logs) {
    if (!counts.has(log.userExerciseId)) {
      orderIds.push(log.userExerciseId);
      counts.set(log.userExerciseId, 0);
      meta.set(log.userExerciseId, {
        name: log.exerciseNameSnapshot,
        type: log.type,
        weightUnit: log.weightUnit,
        durationMin: log.durationMin,
      });
    }
    if (!log.isSubSet) {
      counts.set(log.userExerciseId, (counts.get(log.userExerciseId) || 0) + 1);
    }
  }

  const existing = await db.workoutTemplates.where('normalizedName').equals(normName).first();

  const items: WorkoutTemplateItem[] = orderIds.map((exId, idx) => {
    const m = meta.get(exId)!;
    return {
      userExerciseId: exId,
      exerciseName: m.name,
      targetSets: Math.max(1, counts.get(exId) || 1),
      type: m.type,
      weightUnit: m.weightUnit,
      targetDurationMin: m.durationMin,
      order: idx,
    };
  });

  if (existing) {
    const days = new Set(existing.assignedDaysOfWeek || []);
    days.add(weekday);
    await db.workoutTemplates.update(existing.id, {
      assignedDaysOfWeek: Array.from(days).sort((a, b) => a - b),
      items: existing.source === 'auto-learned' ? items : existing.items,
      updatedAt: Date.now(),
    });
    return existing.id;
  }

  const allCount = await db.workoutTemplates.count();
  const newTemplate: WorkoutTemplate = {
    id: generateId(),
    name: session.workoutName.trim(),
    normalizedName: normName,
    source: 'auto-learned',
    assignedDaysOfWeek: [weekday],
    cycleOrder: allCount,
    items,
    updatedAt: Date.now(),
  };

  await db.workoutTemplates.put(newTemplate);
  return newTemplate.id;
}
