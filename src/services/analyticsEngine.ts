import { db } from '../db/database';
import { computeStreakSummary, isSessionCardioOnly } from './streakEngine';
import type {
  ScheduleMode,
  SetLog,
  UserExercise,
  WorkoutSession,
  WorkoutTemplate,
} from '../types/models';
import {
  computeEffectiveWeightKg,
  computeEpley1RM,
  formatLocalDateISO,
  formatShortDatePT,
  normalizeText,
} from '../utils/text';

export type HeatmapDayStatus = 'full' | 'partial' | 'rest' | 'missed' | 'future';

export interface HeatmapCell {
  date: string;
  weekday: number;
  status: HeatmapDayStatus;
  workoutName?: string;
  skippedCount?: number;
}

export interface SkippedStat {
  userExerciseId: string;
  exerciseName: string;
  workoutName: string;
  skippedCount: number;
  plannedCount: number;
  omissionRatePct: number;
}

export interface OverlayExerciseMeta {
  userExerciseId: string;
  name: string;
  latestDeltaPct: number; // +12.4 ou -3.1 relativo à 1ª sessão do exercício
  latestBestDisplay: string;
  baseline1RM: number;
  latest1RM: number;
}

export interface WorkoutOverlayPoint {
  date: string;
  label: string;
  [exerciseId: string]: string | number;
}

export interface WorkoutOverlayData {
  workoutName: string;
  exercises: OverlayExerciseMeta[];
  timeline: WorkoutOverlayPoint[];
}

export interface MicroExercisePoint {
  date: string;
  label: string;
  topSetKg: number;
  volumeKg: number;
  estimated1RM: number;
  rawDisplay: string;
}

export interface CardioDayPoint {
  date: string;
  label: string;
  minutes: number;
}

export interface MonthlySessionEntry {
  sessionId: string;
  date: string;
  workoutName: string;
  status: 'full' | 'partial' | 'cardio' | 'free';
  setsCount: number;
  totalVolumeKg: number;
  totalCardioMin: number;
  skippedCount: number;
}

export interface AnalyticsSnapshot {
  totalSessions: number;
  totalSets: number;
  currentStreakDays: number;
  bestStreakDays: number;
  sessionsLast30Days: number;
  sessionsThisMonth: number;
  volumeThisMonthKg: number;
  heatmapWeeks: HeatmapCell[][];
  sessionsByDate: Record<string, MonthlySessionEntry>;
  scheduledWeekdays: number[];
  scheduleMode: ScheduleMode;
  firstSessionDate: string;
  skippedStats: SkippedStat[];
  workoutNames: string[];
  workoutOverlays: Record<string, WorkoutOverlayData>;
  exercisesWithLogs: UserExercise[];
  exerciseHistoryMap: Record<string, MicroExercisePoint[]>;
  cardioDaily: CardioDayPoint[];
  cardioWeeklyTotalMin: number;
}

export interface SessionComparisonExerciseRow {
  userExerciseId: string;
  exerciseName: string;
  type: 'strength' | 'cardio';
  setsCount: number;
  previousSetsCount?: number;
  currentDisplay: string;
  previousDisplay?: string;
  deltaPct?: number;
  trend: 'up' | 'down' | 'same' | 'new' | 'cardio';
}

export interface SessionComparisonReport {
  workoutName: string;
  currentDateLabel: string;
  previousDateLabel?: string;
  isCardioOnly?: boolean;
  totalCardioMin: number;
  currentSets: number;
  previousSets?: number;
  currentVolumeKg: number;
  previousVolumeKg?: number;
  volumeDeltaPct?: number;
  avgProgressionPct?: number;
  rows: SessionComparisonExerciseRow[];
}

function formatBestSetDisplay(log: SetLog): string {
  if (log.type === 'cardio') {
    return `${log.durationMin || 0} min${log.distanceKm ? ` · ${log.distanceKm}km` : ''}`;
  }
  const wStr =
    log.weightUnit === 'plates'
      ? `${Number.isInteger(log.weightKg) ? log.weightKg : (log.weightKg || 0).toFixed(1).replace('.', ',')} pl${
          log.extraWeightKg ? ` +${log.extraWeightKg}kg` : ''
        }`
      : `${(log.weightKg || 0).toFixed(1).replace('.', ',')} kg`;
  return `${log.reps || 0} × ${wStr}`;
}

/**
 * Compara a sessão recém-concluída com a sessão anterior do mesmo treino (exibido na última série do treino).
 */
export async function computeSessionComparison(
  sessionId: string
): Promise<SessionComparisonReport | null> {
  const currentSession = await db.workoutSessions.get(sessionId);
  if (!currentSession) return null;

  const [currentLogs, allSessionsRaw, allUserEx] = await Promise.all([
    db.setLogs.where('sessionId').equals(sessionId).sortBy('createdAt'),
    db.workoutSessions.toArray(),
    db.userExercises.toArray(),
  ]);

  if (currentLogs.length === 0) return null;

  const allSessions = allSessionsRaw.sort(
    (a, b) => b.date.localeCompare(a.date) || b.startedAt - a.startedAt
  );

  const userExMap = new Map(allUserEx.map((e) => [e.id, e]));
  const normWorkout = normalizeText(currentSession.workoutName);

  // Busca a sessão anterior mais recente do mesmo treino (por templateId ou nome normalizado)
  const previousSession = allSessions.find(
    (s) =>
      s.id !== currentSession.id &&
      (s.date < currentSession.date ||
        (s.date === currentSession.date && s.startedAt < currentSession.startedAt)) &&
      ((currentSession.templateId && s.templateId === currentSession.templateId) ||
        normalizeText(s.workoutName) === normWorkout)
  );

  const prevLogs = previousSession
    ? await db.setLogs.where('sessionId').equals(previousSession.id).sortBy('createdAt')
    : [];

  // Agrupa melhor série e contagem de séries de cada exercício
  const summarizeLogs = (list: SetLog[]) => {
    const map = new Map<
      string,
      {
        name: string;
        type: 'strength' | 'cardio';
        score: number;
        display: string;
        setsCount: number;
        totalDurationMin: number;
      }
    >();
    const order: string[] = [];

    for (const l of list) {
      if (!map.has(l.userExerciseId)) order.push(l.userExerciseId);
      const uEx = userExMap.get(l.userExerciseId);

      if (l.type === 'cardio') {
        const prev = map.get(l.userExerciseId);
        const totalMin = (prev?.totalDurationMin || 0) + (l.durationMin || 0);
        const detailParts = [`${totalMin} min`];
        if (l.distanceKm) {
          detailParts.push(`${String(l.distanceKm).replace('.', ',')} km`);
        } else if (l.intensity) {
          detailParts.push(l.intensity);
        }
        map.set(l.userExerciseId, {
          name: uEx?.customName || l.exerciseNameSnapshot,
          type: 'cardio',
          score: totalMin,
          totalDurationMin: totalMin,
          display: detailParts.join(' · '),
          setsCount: (prev?.setsCount || 0) + 1,
        });
      } else if (!l.isSubSet) {
        const effKg = computeEffectiveWeightKg(
          l.weightKg || 0,
          l.weightUnit || 'kg',
          l.extraWeightKg || 0,
          uEx?.kgPerPlate || 5
        );
        const e1rm = l.estimated1RM || computeEpley1RM(effKg, l.reps || 0);
        const existing = map.get(l.userExerciseId);
        const nextCount = (existing?.setsCount || 0) + 1;
        if (!existing || e1rm >= existing.score) {
          map.set(l.userExerciseId, {
            name: uEx?.customName || l.exerciseNameSnapshot,
            type: 'strength',
            score: e1rm,
            totalDurationMin: 0,
            display: formatBestSetDisplay(l),
            setsCount: nextCount,
          });
        } else {
          existing.setsCount = nextCount;
        }
      }
    }
    return { map, order };
  };

  const curSummary = summarizeLogs(currentLogs);
  const prevSummary = summarizeLogs(prevLogs);

  const rows: SessionComparisonExerciseRow[] = [];
  const deltas: number[] = [];

  for (const exId of curSummary.order) {
    const cur = curSummary.map.get(exId)!;
    const prev = prevSummary.map.get(exId);

    // Cardio nunca exibe percentual de progressão de carga!
    if (cur.type === 'cardio') {
      rows.push({
        userExerciseId: exId,
        exerciseName: cur.name,
        type: 'cardio',
        setsCount: cur.setsCount,
        currentDisplay: cur.display,
        trend: 'cardio',
      });
      continue;
    }

    if (!prev || prev.score <= 0) {
      rows.push({
        userExerciseId: exId,
        exerciseName: cur.name,
        type: cur.type,
        setsCount: cur.setsCount,
        currentDisplay: cur.display,
        trend: 'new',
      });
    } else {
      const pct = +(((cur.score - prev.score) / prev.score) * 100).toFixed(1);
      deltas.push(pct);
      rows.push({
        userExerciseId: exId,
        exerciseName: cur.name,
        type: cur.type,
        setsCount: cur.setsCount,
        previousSetsCount: prev.setsCount,
        currentDisplay: cur.display,
        previousDisplay: prev.display,
        deltaPct: pct,
        trend: pct > 0.3 ? 'up' : pct < -0.3 ? 'down' : 'same',
      });
    }
  }

  const totalCardioMin = currentLogs.reduce(
    (acc, l) => acc + (l.type === 'cardio' ? l.durationMin || 0 : 0),
    0
  );
  const isCardioOnly =
    Boolean(currentSession.isCardioOnly) ||
    (rows.length > 0 && rows.every((r) => r.type === 'cardio'));

  const currentVol = Math.round(
    currentLogs.reduce((acc, l) => acc + (l.volumeKg || 0), 0)
  );
  const previousVol =
    !isCardioOnly && previousSession
      ? Math.round(prevLogs.reduce((acc, l) => acc + (l.volumeKg || 0), 0))
      : undefined;

  const volumeDeltaPct =
    !isCardioOnly && previousVol && previousVol > 0
      ? +(((currentVol - previousVol) / previousVol) * 100).toFixed(1)
      : undefined;

  const avgProgressionPct =
    !isCardioOnly && deltas.length > 0
      ? +(deltas.reduce((a, b) => a + b, 0) / deltas.length).toFixed(1)
      : undefined;

  return {
    workoutName: currentSession.workoutName || (isCardioOnly ? 'Só Cardio' : 'Treino'),
    currentDateLabel: formatShortDatePT(currentSession.date),
    previousDateLabel:
      !isCardioOnly && previousSession ? formatShortDatePT(previousSession.date) : undefined,
    isCardioOnly,
    totalCardioMin,
    currentSets: currentLogs.length,
    previousSets: !isCardioOnly && previousSession ? prevLogs.length : undefined,
    currentVolumeKg: currentVol,
    previousVolumeKg: previousVol,
    volumeDeltaPct,
    avgProgressionPct,
    rows,
  };
}

export async function computeAnalyticsSnapshot(): Promise<AnalyticsSnapshot> {
  const [sessions, logs, templates, userExercises, settings, streakSummary] = await Promise.all([
    db.workoutSessions.orderBy('date').toArray(),
    db.setLogs.orderBy('createdAt').toArray(),
    db.workoutTemplates.orderBy('cycleOrder').toArray(),
    db.userExercises.toArray(),
    db.userSettings.get('default'),
    computeStreakSummary(),
  ]);

  const scheduleMode: ScheduleMode = settings?.scheduleMode || 'auto-weekly';
  const userExMap = new Map<string, UserExercise>(userExercises.map((e) => [e.id, e]));
  const templateMap = new Map<string, WorkoutTemplate>(templates.map((t) => [t.id, t]));

  const logsBySession = new Map<string, SetLog[]>();
  for (const log of logs) {
    const arr = logsBySession.get(log.sessionId) || [];
    arr.push(log);
    logsBySession.set(log.sessionId, arr);
  }

  const validSessions = sessions.filter((s) => (logsBySession.get(s.id)?.length || 0) > 0);
  const sessionByDate = new Map<string, WorkoutSession>();
  const sessionsByDate: Record<string, MonthlySessionEntry> = {};

  for (const s of validSessions) {
    const sLogs = logsBySession.get(s.id) || [];
    const cardioOnly = isSessionCardioOnly(s, sLogs);
    const doneIds = new Set(sLogs.map((l) => l.userExerciseId));
    const planned = s.plannedExerciseIds || [];
    const skipped =
      s.status === 'in_progress'
        ? planned.filter((id) => !doneIds.has(id))
        : s.skippedExerciseIds || [];

    sessionByDate.set(s.date, s);
    sessionsByDate[s.date] = {
      sessionId: s.id,
      date: s.date,
      workoutName: s.workoutName || (cardioOnly ? 'Só Cardio' : 'Treino Livre'),
      status: cardioOnly
        ? 'cardio'
        : planned.length === 0
        ? 'free'
        : skipped.length > 0
        ? 'partial'
        : 'full',
      setsCount: sLogs.length,
      totalVolumeKg: Math.round(s.totalVolumeKg || 0),
      totalCardioMin: s.totalCardioMin || 0,
      skippedCount: skipped.length,
    };
  }

  const today = new Date();
  const currentMonthPrefix = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(
    2,
    '0'
  )}`;
  const thisMonthSessions = validSessions.filter((s) => s.date.startsWith(currentMonthPrefix));
  const sessionsThisMonth = thisMonthSessions.length;
  const volumeThisMonthKg = Math.round(
    thisMonthSessions.reduce((acc, s) => acc + (s.totalVolumeKg || 0), 0)
  );

  // 1. HEATMAP DE CONSISTÊNCIA (12 semanas)
  const todayISO = formatLocalDateISO(today);
  const scheduledWeekdays = new Set<number>();
  for (const tpl of templates) {
    (tpl.assignedDaysOfWeek || []).forEach((d) => scheduledWeekdays.add(d));
  }

  const endOfGrid = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  endOfGrid.setDate(endOfGrid.getDate() + (6 - endOfGrid.getDay()));

  const startOfGrid = new Date(endOfGrid);
  startOfGrid.setDate(endOfGrid.getDate() - (12 * 7 - 1));

  const firstSessionDate = validSessions.length > 0 ? validSessions[0].date : todayISO;
  const heatmapWeeks: HeatmapCell[][] = [];

  const cursorDate = new Date(startOfGrid);
  for (let w = 0; w < 12; w++) {
    const weekCol: HeatmapCell[] = [];
    for (let d = 0; d < 7; d++) {
      const iso = formatLocalDateISO(cursorDate);
      const session = sessionByDate.get(iso);

      let status: HeatmapDayStatus;
      let workoutName: string | undefined;
      let skippedCount: number | undefined;

      if (iso > todayISO) {
        status = 'future';
      } else if (session) {
        workoutName = session.workoutName;
        const sLogs = logsBySession.get(session.id) || [];
        const doneIds = new Set(sLogs.map((l) => l.userExerciseId));
        const planned = session.plannedExerciseIds || [];
        const skipped =
          session.status === 'in_progress'
            ? planned.filter((id) => !doneIds.has(id))
            : session.skippedExerciseIds || [];
        skippedCount = skipped.length;
        status = skipped.length > 0 ? 'partial' : 'full';
      } else if (iso < firstSessionDate) {
        status = 'rest';
      } else if (
        scheduleMode === 'auto-weekly' &&
        scheduledWeekdays.has(cursorDate.getDay()) &&
        iso < todayISO
      ) {
        status = 'missed';
      } else {
        status = 'rest';
      }

      weekCol.push({
        date: iso,
        weekday: cursorDate.getDay(),
        status,
        workoutName,
        skippedCount,
      });
      cursorDate.setDate(cursorDate.getDate() + 1);
    }
    heatmapWeeks.push(weekCol);
  }

  const thirtyDaysAgo = new Date(today);
  thirtyDaysAgo.setDate(today.getDate() - 30);
  const thirtyISO = formatLocalDateISO(thirtyDaysAgo);
  const sessionsLast30Days = validSessions.filter((s) => s.date >= thirtyISO).length;

  // 2. DETECTOR DE EXERCÍCIOS PULADOS
  const plannedCounter = new Map<
    string,
    { planned: number; skipped: number; workoutName: string; exName: string }
  >();

  for (const s of validSessions) {
    if (s.date === todayISO && s.status === 'in_progress') continue;
    const plannedIds = s.plannedExerciseIds || [];
    if (plannedIds.length === 0) continue;

    const skippedSet = new Set(s.skippedExerciseIds || []);
    const tpl = s.templateId ? templateMap.get(s.templateId) : undefined;

    for (const exId of plannedIds) {
      const key = `${s.workoutName}::${exId}`;
      const tplItem = tpl?.items.find((it) => it.userExerciseId === exId);
      const exName = userExMap.get(exId)?.customName || tplItem?.exerciseName || 'Exercício';
      const entry = plannedCounter.get(key) || {
        planned: 0,
        skipped: 0,
        workoutName: s.workoutName,
        exName,
      };
      entry.planned += 1;
      if (skippedSet.has(exId)) entry.skipped += 1;
      plannedCounter.set(key, entry);
    }
  }

  const skippedStats: SkippedStat[] = Array.from(plannedCounter.entries())
    .map(([key, stat]) => ({
      userExerciseId: key.split('::')[1],
      exerciseName: stat.exName,
      workoutName: stat.workoutName,
      skippedCount: stat.skipped,
      plannedCount: stat.planned,
      omissionRatePct: Math.round((stat.skipped / stat.planned) * 100),
    }))
    .filter((s) => s.skippedCount > 0)
    .sort((a, b) => b.omissionRatePct - a.omissionRatePct || b.skippedCount - a.skippedCount)
    .slice(0, 6);

  // 3. HISTÓRICO MICRO POR EXERCÍCIO
  const exerciseSessionBuckets = new Map<string, Map<string, SetLog[]>>();
  for (const log of logs) {
    if (log.type !== 'strength') continue;
    let byDate = exerciseSessionBuckets.get(log.userExerciseId);
    if (!byDate) {
      byDate = new Map();
      exerciseSessionBuckets.set(log.userExerciseId, byDate);
    }
    const arr = byDate.get(log.date) || [];
    arr.push(log);
    byDate.set(log.date, arr);
  }

  const exerciseHistoryMap: Record<string, MicroExercisePoint[]> = {};
  for (const [exId, dateMap] of exerciseSessionBuckets.entries()) {
    const userEx = userExMap.get(exId);
    const kgPerPlate = userEx?.kgPerPlate || 5;
    const sortedDates = Array.from(dateMap.keys()).sort();

    exerciseHistoryMap[exId] = sortedDates.map((date) => {
      const dayLogs = dateMap.get(date)!;
      let topSetKg = 0;
      let topRawDisplay = '';
      let volumeKg = 0;
      let max1RM = 0;

      for (const l of dayLogs) {
        const effKg = computeEffectiveWeightKg(
          l.weightKg || 0,
          l.weightUnit || 'kg',
          l.extraWeightKg || 0,
          kgPerPlate
        );
        const reps = l.reps || 0;
        volumeKg += effKg * reps;

        if (effKg >= topSetKg) {
          topSetKg = effKg;
          topRawDisplay = formatBestSetDisplay(l);
        }

        if (!l.isSubSet) {
          const e1rm = l.estimated1RM || computeEpley1RM(effKg, reps);
          if (e1rm > max1RM) max1RM = e1rm;
        }
      }

      return {
        date,
        label: formatShortDatePT(date),
        topSetKg: +topSetKg.toFixed(1),
        volumeKg: Math.round(volumeKg),
        estimated1RM: +max1RM.toFixed(1),
        rawDisplay: topRawDisplay,
      };
    });
  }

  // 4. SOBREPOSIÇÃO INDIVIDUAL DE EXERCÍCIOS POR TREINO (Push, Pull, Legs...)
  // Mostra exatamente quanto o usuário progrediu (+) ou regrediu (-) em % em cada exercício daquele treino!
  const sessionsByWorkoutName = new Map<string, WorkoutSession[]>();
  for (const s of validSessions) {
    const wName = s.workoutName || 'Treino Livre';
    const arr = sessionsByWorkoutName.get(wName) || [];
    arr.push(s);
    sessionsByWorkoutName.set(wName, arr);
  }

  const workoutOverlays: Record<string, WorkoutOverlayData> = {};
  const workoutNames: string[] = [];

  for (const [wName, wSessions] of sessionsByWorkoutName.entries()) {
    const exOrder: string[] = [];
    const exSeen = new Set<string>();
    const baselineByEx = new Map<string, number>();
    const latest1RMByEx = new Map<string, number>();
    const latestDisplayByEx = new Map<string, string>();
    const timeline: WorkoutOverlayPoint[] = [];

    for (const sess of wSessions) {
      const sLogs = (logsBySession.get(sess.id) || []).filter(
        (l) => l.type === 'strength' && !l.isSubSet
      );
      if (sLogs.length === 0) continue;

      const bestInSession = new Map<string, { e1rm: number; display: string }>();

      for (const l of sLogs) {
        if (!exSeen.has(l.userExerciseId)) {
          exSeen.add(l.userExerciseId);
          exOrder.push(l.userExerciseId);
        }
        const uEx = userExMap.get(l.userExerciseId);
        const effKg = computeEffectiveWeightKg(
          l.weightKg || 0,
          l.weightUnit || 'kg',
          l.extraWeightKg || 0,
          uEx?.kgPerPlate || 5
        );
        const e1rm = l.estimated1RM || computeEpley1RM(effKg, l.reps || 0);
        if (e1rm <= 0) continue;

        const curBest = bestInSession.get(l.userExerciseId);
        if (!curBest || e1rm >= curBest.e1rm) {
          bestInSession.set(l.userExerciseId, {
            e1rm,
            display: formatBestSetDisplay(l),
          });
        }
      }

      if (bestInSession.size === 0) continue;

      const point: WorkoutOverlayPoint = {
        date: sess.date,
        label: formatShortDatePT(sess.date),
      };

      for (const [exId, best] of bestInSession.entries()) {
        if (!baselineByEx.has(exId)) {
          baselineByEx.set(exId, best.e1rm);
        }
        const base = baselineByEx.get(exId)!;
        const deltaPct = +(((best.e1rm - base) / base) * 100).toFixed(1);
        point[exId] = deltaPct;
        latest1RMByEx.set(exId, best.e1rm);
        latestDisplayByEx.set(exId, best.display);
      }

      timeline.push(point);
    }

    if (timeline.length > 0 && exOrder.length > 0) {
      workoutNames.push(wName);
      workoutOverlays[wName] = {
        workoutName: wName,
        timeline,
        exercises: exOrder
          .filter((id) => baselineByEx.has(id))
          .map((id) => {
            const base = baselineByEx.get(id)!;
            const latest = latest1RMByEx.get(id) || base;
            const deltaPct = +(((latest - base) / base) * 100).toFixed(1);
            return {
              userExerciseId: id,
              name: userExMap.get(id)?.customName || 'Exercício',
              latestDeltaPct: deltaPct,
              latestBestDisplay: latestDisplayByEx.get(id) || '',
              baseline1RM: base,
              latest1RM: latest,
            };
          }),
      };
    }
  }

  // 5. CARDIO (Últimos 14 dias)
  const cardioByDate = new Map<string, number>();
  for (const l of logs) {
    if (l.type !== 'cardio') continue;
    cardioByDate.set(l.date, (cardioByDate.get(l.date) || 0) + (l.durationMin || 0));
  }

  const cardioDaily: CardioDayPoint[] = [];
  const sevenDaysAgo = new Date(today);
  sevenDaysAgo.setDate(today.getDate() - 6);
  const sevenISO = formatLocalDateISO(sevenDaysAgo);

  let cardioWeeklyTotalMin = 0;
  for (let i = 13; i >= 0; i--) {
    const dt = new Date(today);
    dt.setDate(today.getDate() - i);
    const iso = formatLocalDateISO(dt);
    const min = cardioByDate.get(iso) || 0;
    if (iso >= sevenISO) cardioWeeklyTotalMin += min;
    cardioDaily.push({
      date: iso,
      label: `${dt.getDate()}/${dt.getMonth() + 1}`,
      minutes: min,
    });
  }

  const exercisesWithLogs = userExercises
    .filter((ex) => (exerciseHistoryMap[ex.id]?.length || 0) > 0)
    .sort((a, b) => b.updatedAt - a.updatedAt);

  return {
    totalSessions: validSessions.length,
    totalSets: logs.length,
    currentStreakDays: streakSummary.currentStreak,
    bestStreakDays: streakSummary.bestStreak,
    sessionsLast30Days,
    sessionsThisMonth,
    volumeThisMonthKg,
    heatmapWeeks,
    sessionsByDate,
    scheduledWeekdays: Array.from(scheduledWeekdays).sort((a, b) => a - b),
    scheduleMode,
    firstSessionDate,
    skippedStats,
    workoutNames,
    workoutOverlays,
    exercisesWithLogs,
    exerciseHistoryMap,
    cardioDaily,
    cardioWeeklyTotalMin,
  };
}
