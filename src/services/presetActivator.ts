import { db } from '../db/database';
import type { PresetWorkoutDay, WorkoutPreset } from '../data/workoutPresets';
import type {
  WorkoutSession,
  WorkoutTemplate,
  WorkoutTemplateItem,
} from '../types/models';
import { formatLocalDateISO, generateId, normalizeText } from '../utils/text';
import { buildInitialCursorForTemplate, getOrCreateUserExercise } from './workoutScheduler';

async function convertPresetDayToItems(day: PresetWorkoutDay): Promise<WorkoutTemplateItem[]> {
  const items: WorkoutTemplateItem[] = [];
  for (let i = 0; i < day.exercises.length; i++) {
    const ex = day.exercises[i];
    const isCardio = ex.type === 'cardio';
    const userEx = await getOrCreateUserExercise(ex.name, {
      type: isCardio ? 'cardio' : 'strength',
      weightUnit: ex.weightUnit || 'kg',
    });

    items.push({
      userExerciseId: userEx.id,
      exerciseName: userEx.customName,
      targetSets: isCardio ? 1 : Math.max(1, ex.targetSets),
      targetReps: isCardio ? undefined : ex.repHint,
      type: userEx.type,
      weightUnit: ex.weightUnit || userEx.weightUnit || 'kg',
      targetDurationMin: isCardio ? ex.targetDurationMin || 20 : undefined,
      order: i,
    });
  }
  return items;
}

/**
 * Adota um preset completo na rotina do usuário (substituindo ou adicionando aos treinos atuais).
 */
export async function adoptPresetAsRoutine(
  preset: WorkoutPreset,
  options: { mode: 'replace' | 'append' }
): Promise<{ templatesCount: number }> {
  const existingTemplates = await db.workoutTemplates.orderBy('cycleOrder').toArray();
  const baseOrder = options.mode === 'replace' ? 0 : existingTemplates.length;
  const now = Date.now();

  const createdTemplates: WorkoutTemplate[] = [];
  for (let idx = 0; idx < preset.workouts.length; idx++) {
    const day = preset.workouts[idx];
    const items = await convertPresetDayToItems(day);
    createdTemplates.push({
      id: generateId(),
      name: day.name,
      normalizedName: normalizeText(day.name),
      source: 'imported',
      assignedDaysOfWeek: day.assignedDaysOfWeek || [],
      cycleOrder: baseOrder + idx,
      items,
      updatedAt: now,
    });
  }

  if (options.mode === 'replace') {
    await db.workoutTemplates.clear();
    await db.workoutTemplates.bulkPut(createdTemplates);

    const todayISO = formatLocalDateISO();
    const todaySessions = await db.workoutSessions.where('date').equals(todayISO).toArray();
    for (const s of todaySessions) {
      const logsCount = await db.setLogs.where('sessionId').equals(s.id).count();
      if (logsCount === 0) {
        await db.workoutSessions.delete(s.id);
      }
    }

    await db.userSettings.update('default', {
      scheduleMode: preset.recommendedMode,
      lastCompletedTemplateId: undefined,
      lastCompletedSessionDate: undefined,
      hasCompletedOnboarding: true,
    });
  } else {
    await db.workoutTemplates.bulkPut(createdTemplates);
    const settings = await db.userSettings.get('default');
    if (settings && !settings.hasCompletedOnboarding) {
      await db.userSettings.update('default', { hasCompletedOnboarding: true });
    }
  }

  return { templatesCount: createdTemplates.length };
}

/**
 * Inicia um treino da biblioteca como "Fazer só hoje" (Sessão Avulsa)
 * sem modificar a rotina fixa ou avançar o ponteiro cíclico de força.
 */
export async function startPresetForTodayOnly(
  preset: WorkoutPreset,
  dayIndex = 0
): Promise<{ workoutName: string }> {
  const day = preset.workouts[dayIndex] || preset.workouts[0];
  if (!day) {
    throw new Error('Treino sem exercícios configurados.');
  }

  const items = await convertPresetDayToItems(day);
  const todayISO = formatLocalDateISO();
  const now = Date.now();

  const ephemeralTemplate: WorkoutTemplate = {
    id: `guest-${generateId()}`,
    name: day.name,
    normalizedName: normalizeText(day.name),
    source: 'manual',
    assignedDaysOfWeek: [],
    cycleOrder: 999,
    items,
    updatedAt: now,
  };

  const { cursor } = await buildInitialCursorForTemplate(ephemeralTemplate, 0);
  const todaySessions = await db.workoutSessions.where('date').equals(todayISO).toArray();
  const existingToday = todaySessions.sort((a, b) => b.lastActivityAt - a.lastActivityAt)[0];

  if (existingToday) {
    await db.workoutSessions.update(existingToday.id, {
      templateId: undefined,
      workoutName: day.name,
      isCardioOnly: false,
      isGuestPreset: true,
      guestItems: items,
      plannedExerciseIds: items.map((it) => it.userExerciseId),
      activeCursor: cursor,
      lastActivityAt: now,
    });
    await db.userSettings.update('default', { activeSessionId: existingToday.id });
  } else {
    const newSession: WorkoutSession = {
      id: generateId(),
      date: todayISO,
      startedAt: now,
      lastActivityAt: now,
      templateId: undefined,
      workoutName: day.name,
      status: 'in_progress',
      plannedExerciseIds: items.map((it) => it.userExerciseId),
      completedExerciseIds: [],
      skippedExerciseIds: [],
      totalVolumeKg: 0,
      totalCardioMin: 0,
      isCardioOnly: false,
      isGuestPreset: true,
      guestItems: items,
      activeCursor: cursor,
    };
    await db.workoutSessions.put(newSession);
    await db.userSettings.update('default', { activeSessionId: newSession.id });
  }

  return { workoutName: day.name };
}
