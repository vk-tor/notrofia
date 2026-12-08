import { db } from '../db/database';
import type {
  SetLog,
  UserExercise,
  UserSettings,
  WorkoutSession,
  WorkoutTemplate,
} from '../types/models';
import {
  computeEffectiveWeightKg,
  computeEpley1RM,
  formatLocalDateISO,
  generateId,
  normalizeText,
} from '../utils/text';

export interface NotrofiaBackupPayload {
  version: 1;
  exportedAt: string;
  userExercises: UserExercise[];
  workoutTemplates: WorkoutTemplate[];
  workoutSessions: WorkoutSession[];
  setLogs: SetLog[];
  userSettings?: UserSettings;
}

/**
 * Exporta todos os dados do usuário em JSON local zero-cost (Seção 9).
 */
export async function exportDatabaseToJson(): Promise<string> {
  const [userExercises, workoutTemplates, workoutSessions, setLogs, userSettings] =
    await Promise.all([
      db.userExercises.toArray(),
      db.workoutTemplates.toArray(),
      db.workoutSessions.toArray(),
      db.setLogs.toArray(),
      db.userSettings.get('default'),
    ]);

  const payload: NotrofiaBackupPayload = {
    version: 1,
    exportedAt: new Date().toISOString(),
    userExercises,
    workoutTemplates,
    workoutSessions,
    setLogs,
    userSettings,
  };

  return JSON.stringify(payload, null, 2);
}

export async function triggerDownloadBackup(): Promise<void> {
  const jsonStr = await exportDatabaseToJson();
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `notrofia-backup-${formatLocalDateISO()}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

export async function importBackupFromJson(jsonText: string): Promise<{
  sessionsCount: number;
  setsCount: number;
}> {
  const parsed = JSON.parse(jsonText) as Partial<NotrofiaBackupPayload>;
  if (!parsed || !Array.isArray(parsed.setLogs) || !Array.isArray(parsed.workoutSessions)) {
    throw new Error('Arquivo de backup inválido.');
  }

  await db.transaction(
    'rw',
    [db.userExercises, db.workoutTemplates, db.workoutSessions, db.setLogs, db.userSettings],
    async () => {
      await db.userExercises.clear();
      await db.workoutTemplates.clear();
      await db.workoutSessions.clear();
      await db.setLogs.clear();

      if (parsed.userExercises?.length) await db.userExercises.bulkPut(parsed.userExercises);
      if (parsed.workoutTemplates?.length) await db.workoutTemplates.bulkPut(parsed.workoutTemplates);
      if (parsed.workoutSessions?.length) await db.workoutSessions.bulkPut(parsed.workoutSessions);
      if (parsed.setLogs?.length) await db.setLogs.bulkPut(parsed.setLogs);
      if (parsed.userSettings) await db.userSettings.put(parsed.userSettings);
    }
  );

  return {
    sessionsCount: parsed.workoutSessions.length,
    setsCount: parsed.setLogs.length,
  };
}

export async function clearAllUserData(): Promise<void> {
  try {
    window.localStorage.removeItem('notrofia-onboarding-done');
  } catch {
    // ignore storage access errors
  }
  await db.transaction(
    'rw',
    [db.userExercises, db.workoutTemplates, db.workoutSessions, db.setLogs, db.userSettings],
    async () => {
      await db.userExercises.clear();
      await db.workoutTemplates.clear();
      await db.workoutSessions.clear();
      await db.setLogs.clear();
      await db.userSettings.put({
        id: 'default',
        scheduleMode: 'auto-weekly',
        hasCompletedOnboarding: false,
      });
    }
  );
}

/**
 * Popula 4 semanas realistas de treinos (Push / Pull / Legs + Cardio + exercício livre sem vínculo
 * + Panturrilha pulada) para validar imediatamente gráficos, Heatmap, Skipped Tracker e Lazy Linking.
 */
export async function seedRealisticDemoHistory(): Promise<void> {
  await clearAllUserData();
  const now = Date.now();

  const makeEx = (
    name: string,
    type: 'strength' | 'cardio',
    weightUnit: 'kg' | 'plates',
    lastWeightKg: number,
    lastReps: number,
    catalogId?: string,
    extraKg = 0
  ): UserExercise => ({
    id: generateId(),
    customName: name,
    normalizedName: normalizeText(name),
    catalogExerciseId: catalogId,
    type,
    weightUnit,
    kgPerPlate: 5,
    lastWeightKg,
    lastExtraWeightKg: extraKg,
    lastReps,
    lastDurationMin: type === 'cardio' ? 25 : undefined,
    updatedAt: now,
  });

  // Note: "Supino máquina hammer" fica intencionalmente sem catalogExerciseId para demonstrar o Lazy Linking!
  const exSupinoInc = makeEx('Supino Inclinado', 'strength', 'kg', 32, 8, 'Notrofia_Supino_Inclinado_Halteres');
  const exElevPolia = makeEx('Elevação Lateral na Polia', 'strength', 'plates', 3, 12, 'Notrofia_Elevacao_Lateral_Polia', 2);
  const exHammer = makeEx('Supino máquina hammer', 'strength', 'kg', 70, 9, undefined);
  const exTriceps = makeEx('Tríceps Corda', 'strength', 'plates', 6, 12, 'Notrofia_Triceps_Corda');
  const exEsteira = makeEx('Esteira Inclinada', 'cardio', 'kg', 0, 1, 'Notrofia_Esteira_Inclinada');

  const exPuxada = makeEx('Puxada Frontal', 'strength', 'plates', 9, 10, 'Notrofia_Puxada_Frontal', 2);
  const exRemada = makeEx('Remada Curvada', 'strength', 'kg', 65, 8, 'Notrofia_Remada_Curvada');
  const exRosca = makeEx('Rosca Direta', 'strength', 'kg', 20, 10, 'Notrofia_Rosca_Direta');

  const exAgacho = makeEx('Agachamento Livre', 'strength', 'kg', 100, 8, 'Notrofia_Agachamento_Livre');
  const exExtensora = makeEx('Cadeira Extensora', 'strength', 'plates', 8, 12, 'Notrofia_Cadeira_Extensora');
  const exPanturrilha = makeEx('Panturrilha em Pé', 'strength', 'kg', 60, 15, 'Notrofia_Panturrilha_Em_Pe');

  const allEx = [
    exSupinoInc,
    exElevPolia,
    exHammer,
    exTriceps,
    exEsteira,
    exPuxada,
    exRemada,
    exRosca,
    exAgacho,
    exExtensora,
    exPanturrilha,
  ];

  const tplPush: WorkoutTemplate = {
    id: generateId(),
    name: 'Push',
    normalizedName: 'push',
    source: 'imported',
    assignedDaysOfWeek: [1, 4],
    cycleOrder: 0,
    updatedAt: now,
    items: [
      { userExerciseId: exSupinoInc.id, exerciseName: exSupinoInc.customName, targetSets: 3, type: 'strength', weightUnit: 'kg', order: 0 },
      { userExerciseId: exElevPolia.id, exerciseName: exElevPolia.customName, targetSets: 3, type: 'strength', weightUnit: 'plates', order: 1 },
      { userExerciseId: exHammer.id, exerciseName: exHammer.customName, targetSets: 3, type: 'strength', weightUnit: 'kg', order: 2 },
      { userExerciseId: exTriceps.id, exerciseName: exTriceps.customName, targetSets: 3, type: 'strength', weightUnit: 'plates', order: 3 },
      { userExerciseId: exEsteira.id, exerciseName: exEsteira.customName, targetSets: 1, type: 'cardio', targetDurationMin: 20, order: 4 },
    ],
  };

  const tplPull: WorkoutTemplate = {
    id: generateId(),
    name: 'Pull',
    normalizedName: 'pull',
    source: 'imported',
    assignedDaysOfWeek: [2, 5],
    cycleOrder: 1,
    updatedAt: now,
    items: [
      { userExerciseId: exPuxada.id, exerciseName: exPuxada.customName, targetSets: 3, type: 'strength', weightUnit: 'plates', order: 0 },
      { userExerciseId: exRemada.id, exerciseName: exRemada.customName, targetSets: 3, type: 'strength', weightUnit: 'kg', order: 1 },
      { userExerciseId: exRosca.id, exerciseName: exRosca.customName, targetSets: 3, type: 'strength', weightUnit: 'kg', order: 2 },
    ],
  };

  const tplLegs: WorkoutTemplate = {
    id: generateId(),
    name: 'Legs',
    normalizedName: 'legs',
    source: 'imported',
    assignedDaysOfWeek: [3, 6],
    cycleOrder: 2,
    updatedAt: now,
    items: [
      { userExerciseId: exAgacho.id, exerciseName: exAgacho.customName, targetSets: 3, type: 'strength', weightUnit: 'kg', order: 0 },
      { userExerciseId: exExtensora.id, exerciseName: exExtensora.customName, targetSets: 3, type: 'strength', weightUnit: 'plates', order: 1 },
      { userExerciseId: exPanturrilha.id, exerciseName: exPanturrilha.customName, targetSets: 4, type: 'strength', weightUnit: 'kg', order: 2 },
    ],
  };

  const sessions: WorkoutSession[] = [];
  const setLogs: SetLog[] = [];

  const today = new Date();
  const planCycle = [tplPush, tplPull, tplLegs];

  // Gera 12 sessões passadas ao longo das últimas 4 semanas com progressão real de carga
  // terminando ontem (1 dia atrás) + 1 sessão excepcional de Só Cardio há 2 dias para demonstrar streak contínua!
  const offsets = [26, 24, 22, 19, 17, 15, 12, 10, 8, 5, 3, 1];

  offsets.forEach((daysAgo, sIdx) => {
    const dt = new Date(today);
    dt.setDate(today.getDate() - daysAgo);
    const dateISO = formatLocalDateISO(dt);
    const tpl = planCycle[sIdx % 3];
    const weekFactor = Math.floor(sIdx / 3); // 0, 1, 2, 3
    const sessionId = generateId();
    const baseTs = dt.getTime();

    const plannedIds = tpl.items.map((it) => it.userExerciseId);
    const completedIds: string[] = [];
    let sessionVol = 0;
    let sessionCardio = 0;

    tpl.items.forEach((item, iIdx) => {
      // Simula pular Panturrilha em 75% dos treinos de Legs e Esteira em 1 treino de Push
      if (item.userExerciseId === exPanturrilha.id && weekFactor !== 1) return;
      if (item.userExerciseId === exEsteira.id && weekFactor === 2) return;

      completedIds.push(item.userExerciseId);
      const uEx = allEx.find((e) => e.id === item.userExerciseId)!;

      if (item.type === 'cardio') {
        const dur = 18 + weekFactor * 4;
        sessionCardio += dur;
        setLogs.push({
          id: generateId(),
          sessionId,
          date: dateISO,
          userExerciseId: uEx.id,
          exerciseNameSnapshot: uEx.customName,
          setNumber: 1,
          type: 'cardio',
          durationMin: dur,
          distanceKm: +(dur * 0.11).toFixed(1),
          intensity: 'Moderada',
          createdAt: baseTs + iIdx * 300000,
        });
      } else {
        for (let s = 1; s <= item.targetSets; s++) {
          const baseWeight =
            uEx.weightUnit === 'plates'
              ? Math.max(1, (uEx.lastWeightKg || 4) - (3 - weekFactor) * 0.5)
              : Math.max(10, (uEx.lastWeightKg || 30) - (3 - weekFactor) * 2.5);
          const cleanW = uEx.weightUnit === 'plates' ? Math.round(baseWeight) : +baseWeight.toFixed(1);
          const extra = uEx.lastExtraWeightKg || 0;
          const reps = Math.max(6, (uEx.lastReps || 10) - (s === item.targetSets ? 1 : 0));
          const effKg = computeEffectiveWeightKg(cleanW, uEx.weightUnit, extra, 5);
          const vol = +(effKg * reps).toFixed(1);
          sessionVol += vol;

          setLogs.push({
            id: generateId(),
            sessionId,
            date: dateISO,
            userExerciseId: uEx.id,
            exerciseNameSnapshot: uEx.customName,
            setNumber: s,
            type: 'strength',
            reps,
            weightUnit: uEx.weightUnit,
            weightKg: cleanW,
            extraWeightKg: extra,
            technique: s === item.targetSets && iIdx === 0 && weekFactor === 3 ? 'failure' : 'normal',
            volumeKg: vol,
            estimated1RM: computeEpley1RM(effKg, reps),
            createdAt: baseTs + iIdx * 300000 + s * 60000,
          });
        }
      }
    });

    const skippedIds = plannedIds.filter((id) => !completedIds.includes(id));
    sessions.push({
      id: sessionId,
      date: dateISO,
      startedAt: baseTs,
      lastActivityAt: baseTs + 3600000,
      completedAt: baseTs + 3600000,
      templateId: tpl.id,
      workoutName: tpl.name,
      status: skippedIds.length === 0 ? 'full' : 'partial',
      plannedExerciseIds: plannedIds,
      completedExerciseIds: completedIds,
      skippedExerciseIds: skippedIds,
      totalVolumeKg: Math.round(sessionVol),
      totalCardioMin: sessionCardio,
    });
  });

  // Sessão excepcional de "Só Cardio" há 2 dias (para testar calendário, histórico e streak justa)
  const cardioDay = new Date(today);
  cardioDay.setDate(today.getDate() - 2);
  const cardioDateISO = formatLocalDateISO(cardioDay);
  const cardioSessId = generateId();
  const cardioTs = cardioDay.getTime();
  sessions.push({
    id: cardioSessId,
    date: cardioDateISO,
    startedAt: cardioTs,
    lastActivityAt: cardioTs + 1500000,
    completedAt: cardioTs + 1500000,
    workoutName: 'Só Cardio',
    isCardioOnly: true,
    status: 'full',
    plannedExerciseIds: [],
    completedExerciseIds: [exEsteira.id],
    skippedExerciseIds: [],
    totalVolumeKg: 0,
    totalCardioMin: 25,
  });
  setLogs.push({
    id: generateId(),
    sessionId: cardioSessId,
    date: cardioDateISO,
    userExerciseId: exEsteira.id,
    exerciseNameSnapshot: exEsteira.customName,
    setNumber: 1,
    type: 'cardio',
    durationMin: 25,
    distanceKm: 2.8,
    intensity: 'Moderada',
    createdAt: cardioTs + 60000,
  });
  sessions.sort((a, b) => a.date.localeCompare(b.date) || a.startedAt - b.startedAt);

  await db.transaction(
    'rw',
    [db.userExercises, db.workoutTemplates, db.workoutSessions, db.setLogs, db.userSettings],
    async () => {
      await db.userExercises.bulkPut(allEx);
      await db.workoutTemplates.bulkPut([tplPush, tplPull, tplLegs]);
      await db.workoutSessions.bulkPut(sessions);
      await db.setLogs.bulkPut(setLogs);
      await db.userSettings.put({
        id: 'default',
        scheduleMode: 'cyclic',
        lastCompletedTemplateId: tplLegs.id,
        lastCompletedSessionDate: sessions[sessions.length - 1].date,
        hasCompletedOnboarding: true,
      });
    }
  );
}
