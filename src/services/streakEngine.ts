import { db } from '../db/database';
import type { ScheduleMode, SetLog, WorkoutSession } from '../types/models';
import { formatLocalDateISO, parseLocalDateISO } from '../utils/text';

export type StreakDayStatus =
  | 'workout'
  | 'cardio'
  | 'rest'
  | 'missed'
  | 'today_pending'
  | 'future';

export interface StreakDaySlot {
  date: string;
  weekday: number;
  letter: string;
  status: StreakDayStatus;
  workoutName?: string;
  isToday: boolean;
}

export interface StreakSummary {
  currentStreak: number;
  bestStreak: number;
  trainedToday: boolean;
  scheduleMode: ScheduleMode;
  weekDays: StreakDaySlot[];
}

const WEEKDAY_LETTERS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

function shiftDateISO(iso: string, deltaDays: number): string {
  const dt = parseLocalDateISO(iso);
  dt.setDate(dt.getDate() + deltaDays);
  return formatLocalDateISO(dt);
}

/**
 * Calcula a sequência de treinos justa para musculação e cardio:
 * - No modo Semanal (`auto-weekly`): dias de descanso planejado preservam a streak; falhas nos dias agendados quebram.
 * - No modo Cíclico (`cyclic`): até 1 dia consecutivo de descanso preserva a streak; 2+ dias seguidos sem treinar quebram.
 * - Sessões `Só Cardio` contam e preservam a streak normalmente.
 */
export async function computeStreakSummary(
  todayISO: string = formatLocalDateISO()
): Promise<StreakSummary> {
  const [sessions, logs, templates, settings] = await Promise.all([
    db.workoutSessions.toArray(),
    db.setLogs.toArray(),
    db.workoutTemplates.toArray(),
    db.userSettings.get('default'),
  ]);

  const scheduleMode: ScheduleMode = settings?.scheduleMode || 'auto-weekly';
  const scheduledWeekdays = new Set<number>();
  for (const tpl of templates) {
    for (const d of tpl.assignedDaysOfWeek || []) {
      scheduledWeekdays.add(d);
    }
  }

  // Agrupa logs por sessão e identifica dias realmente ativos (com >= 1 SetLog)
  const logsBySession = new Map<string, SetLog[]>();
  for (const l of logs) {
    const arr = logsBySession.get(l.sessionId) || [];
    arr.push(l);
    logsBySession.set(l.sessionId, arr);
  }

  const activeByDate = new Map<
    string,
    { kind: 'workout' | 'cardio'; workoutName: string }
  >();

  // Ordena para que um treino de musculação tenha precedência visual caso haja 2 sessões no mesmo dia
  const sortedSessions = [...sessions].sort((a, b) => a.startedAt - b.startedAt);
  for (const s of sortedSessions) {
    const sLogs = logsBySession.get(s.id) || [];
    if (sLogs.length === 0) continue;

    const allCardio = Boolean(s.isCardioOnly) || sLogs.every((l) => l.type === 'cardio');
    const prev = activeByDate.get(s.date);
    if (!prev || prev.kind === 'cardio') {
      activeByDate.set(s.date, {
        kind: allCardio ? 'cardio' : 'workout',
        workoutName: s.workoutName || (allCardio ? 'Só Cardio' : 'Treino'),
      });
    }
  }

  // Também cobre eventuais logs órfãos por segurança
  for (const l of logs) {
    if (!activeByDate.has(l.date)) {
      activeByDate.set(l.date, {
        kind: l.type === 'cardio' ? 'cardio' : 'workout',
        workoutName: l.type === 'cardio' ? 'Só Cardio' : 'Treino',
      });
    }
  }

  const trainedToday = activeByDate.has(todayISO);
  const allActiveDates = Array.from(activeByDate.keys()).sort();

  // Helper para checar se um dia sem treino quebra a sequência olhando do dia mais recente para trás
  const isBreakDay = (iso: string, consecutiveRestsAfter: number): boolean => {
    const weekday = parseLocalDateISO(iso).getDay();
    if (scheduleMode === 'auto-weekly' && scheduledWeekdays.size > 0) {
      return scheduledWeekdays.has(weekday);
    }
    // No modo cíclico: 1 dia consecutivo de descanso é permitido; 2+ dias seguidos quebram
    return consecutiveRestsAfter >= 1;
  };

  // 1. Calcula Streak Atual (partindo de hoje se treinou hoje, senão de ontem mantendo hoje vivo)
  let currentStreak = 0;
  if (allActiveDates.length > 0) {
    const firstActiveDate = allActiveDates[0];
    let cursor = trainedToday ? todayISO : shiftDateISO(todayISO, -1);
    let consecutiveRests = 0;

    // Olhando de frente para trás com limite seguro (até 3 anos)
    for (let step = 0; step < 1095 && cursor >= firstActiveDate; step++) {
      if (activeByDate.has(cursor)) {
        currentStreak++;
        consecutiveRests = 0;
      } else {
        if (isBreakDay(cursor, consecutiveRests)) {
          break;
        }
        consecutiveRests++;
      }
      cursor = shiftDateISO(cursor, -1);
    }
  }

  // 2. Calcula Melhor Recorde Histórico varrendo cronologicamente do 1º dia até hoje
  let bestStreak = currentStreak;
  if (allActiveDates.length > 0) {
    const firstDate = allActiveDates[0];
    let running = 0;
    let consecutiveRests = 0;
    let cursor = firstDate;

    while (cursor <= todayISO) {
      if (activeByDate.has(cursor)) {
        running++;
        consecutiveRests = 0;
        if (running > bestStreak) bestStreak = running;
      } else {
        if (cursor === todayISO) {
          // Hoje ainda não acabou, não zera o histórico passado
          break;
        }
        const weekday = parseLocalDateISO(cursor).getDay();
        const breaks =
          scheduleMode === 'auto-weekly' && scheduledWeekdays.size > 0
            ? scheduledWeekdays.has(weekday)
            : consecutiveRests >= 1;
        if (breaks) {
          running = 0;
          consecutiveRests = 0;
        } else {
          consecutiveRests++;
        }
      }
      cursor = shiftDateISO(cursor, 1);
    }
  }

  // 3. Monta a semana atual (Dom..Sáb) para o StreakPopover
  const todayDate = parseLocalDateISO(todayISO);
  const sunday = new Date(todayDate);
  sunday.setDate(todayDate.getDate() - todayDate.getDay());

  const weekDays: StreakDaySlot[] = [];
  for (let i = 0; i < 7; i++) {
    const dt = new Date(sunday);
    dt.setDate(sunday.getDate() + i);
    const iso = formatLocalDateISO(dt);
    const weekday = dt.getDay();
    const active = activeByDate.get(iso);

    let status: StreakDayStatus;
    if (iso > todayISO) {
      status = 'future';
    } else if (active) {
      status = active.kind === 'cardio' ? 'cardio' : 'workout';
    } else if (iso === todayISO) {
      status = 'today_pending';
    } else if (
      scheduleMode === 'auto-weekly' &&
      scheduledWeekdays.size > 0 &&
      scheduledWeekdays.has(weekday)
    ) {
      status = 'missed';
    } else {
      status = 'rest';
    }

    weekDays.push({
      date: iso,
      weekday,
      letter: WEEKDAY_LETTERS[weekday],
      status,
      workoutName: active?.workoutName,
      isToday: iso === todayISO,
    });
  }

  return {
    currentStreak,
    bestStreak,
    trainedToday,
    scheduleMode,
    weekDays,
  };
}

export function isSessionCardioOnly(session: WorkoutSession, sessionLogs: SetLog[]): boolean {
  if (session.isCardioOnly) return true;
  return sessionLogs.length > 0 && sessionLogs.every((l) => l.type === 'cardio');
}
