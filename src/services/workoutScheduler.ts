import { db } from '../db/database';
import type {
  ActiveQueueCursor,
  ExerciseType,
  UserExercise,
  WeightUnit,
  WorkoutSession,
  WorkoutTemplate,
} from '../types/models';
import { formatLocalDateISO, generateId, normalizeText } from '../utils/text';

export interface ResolvedStartupState {
  session: WorkoutSession | null;
  activeTemplate: WorkoutTemplate | null;
  allTemplates: WorkoutTemplate[];
  isFirstUseEmpty: boolean;
}

/**
 * Busca ou cria um UserExercise pelo nome (com match exato opcional no catálogo PT-BR).
 */
export async function getOrCreateUserExercise(
  name: string,
  options?: {
    catalogExerciseId?: string;
    type?: ExerciseType;
    weightUnit?: WeightUnit;
  }
): Promise<UserExercise> {
  const cleanName = name.trim();
  const norm = normalizeText(cleanName);

  const existing = await db.userExercises.where('normalizedName').equals(norm).first();
  if (existing) {
    return existing;
  }

  let catalogMatchId = options?.catalogExerciseId;
  let inferredType: ExerciseType = options?.type || 'strength';

  if (!catalogMatchId) {
    const exactCatalog = await db.catalogExercises.where('normalizedNamePt').equals(norm).first();
    if (exactCatalog) {
      catalogMatchId = exactCatalog.id;
      if (exactCatalog.category === 'cardio') inferredType = 'cardio';
    }
  } else if (!options?.type) {
    const cat = await db.catalogExercises.get(catalogMatchId);
    if (cat?.category === 'cardio') inferredType = 'cardio';
  }

  const newEx: UserExercise = {
    id: generateId(),
    customName: cleanName,
    normalizedName: norm,
    catalogExerciseId: catalogMatchId,
    type: inferredType,
    weightUnit: options?.weightUnit || 'kg',
    updatedAt: Date.now(),
  };

  await db.userExercises.put(newEx);
  return newEx;
}

/**
 * Resolve o estado inicial ao abrir o aplicativo (iOS crash-proof + agendamento semanal/cíclico).
 */
export async function resolveTodayWorkout(
  todayISO: string = formatLocalDateISO()
): Promise<ResolvedStartupState> {
  const settings = await db.userSettings.get('default');
  const allTemplates = await db.workoutTemplates.orderBy('cycleOrder').toArray();

  // 1. Já existe uma sessão aberta ou registrada hoje? Retoma exatamente onde parou!
  const todaySessions = await db.workoutSessions.where('date').equals(todayISO).toArray();
  if (todaySessions.length > 0) {
    const latestToday = todaySessions.sort((a, b) => b.lastActivityAt - a.lastActivityAt)[0];
    let activeTemplate: WorkoutTemplate | null = null;
    if (latestToday.isGuestPreset && latestToday.guestItems && latestToday.guestItems.length > 0) {
      activeTemplate = {
        id: `guest-${latestToday.id}`,
        name: latestToday.workoutName,
        normalizedName: normalizeText(latestToday.workoutName),
        source: 'manual',
        assignedDaysOfWeek: [],
        cycleOrder: 999,
        items: latestToday.guestItems,
        updatedAt: latestToday.lastActivityAt,
      };
    } else if (latestToday.templateId) {
      activeTemplate = allTemplates.find((t) => t.id === latestToday.templateId) || null;
    }
    return {
      session: latestToday,
      activeTemplate,
      allTemplates,
      isFirstUseEmpty: false,
    };
  }

  // 2. Nenhum template ainda (Primeiro Uso / Modo A)
  if (allTemplates.length === 0) {
    return {
      session: null,
      activeTemplate: null,
      allTemplates: [],
      isFirstUseEmpty: true,
    };
  }

  // 3. Decide o template de hoje conforme scheduleMode ('auto-weekly' vs 'cyclic')
  const mode = settings?.scheduleMode || 'auto-weekly';
  const todayWeekday = new Date().getDay();
  let chosenTemplate: WorkoutTemplate | null = null;

  if (mode === 'auto-weekly') {
    // Prioriza template atribuído ao dia da semana de hoje (importado ou aprendido automaticamente)
    chosenTemplate =
      allTemplates.find((t) => t.assignedDaysOfWeek?.includes(todayWeekday)) || null;
  }

  // Fallback cíclico (ou quando modo === 'cyclic'): pega o próximo da fila após o último treino concluído
  if (!chosenTemplate) {
    let lastId = settings?.lastCompletedTemplateId;

    // Se ainda não há ponteiro salvo (ex: histórico importado), deduz da sessão passada mais recente (ignorando Só Cardio e Sessões Avulsas)
    if (!lastId) {
      const pastSessions = (await db.workoutSessions.toArray())
        .filter((s) => s.date < todayISO && !s.isCardioOnly && !s.isGuestPreset)
        .sort((a, b) => b.date.localeCompare(a.date) || b.lastActivityAt - a.lastActivityAt);
      const latest = pastSessions[0];
      if (latest) {
        if (latest.templateId) {
          lastId = latest.templateId;
        } else if (latest.workoutName) {
          const norm = normalizeText(latest.workoutName);
          lastId = allTemplates.find((t) => t.normalizedName === norm)?.id;
        }
      }
    }

    if (lastId) {
      const lastIdx = allTemplates.findIndex((t) => t.id === lastId);
      if (lastIdx >= 0) {
        chosenTemplate = allTemplates[(lastIdx + 1) % allTemplates.length];
      }
    }
    if (!chosenTemplate) {
      chosenTemplate = allTemplates[0];
    }
  }

  return {
    session: null,
    activeTemplate: chosenTemplate,
    allTemplates,
    isFirstUseEmpty: false,
  };
}

/**
 * Cria o cursor inicial para um template selecionado.
 */
export async function buildInitialCursorForTemplate(
  template: WorkoutTemplate,
  itemIndex = 0
): Promise<{
  cursor: ActiveQueueCursor;
  userExercise: UserExercise | null;
}> {
  const item = template.items[itemIndex] || template.items[0];
  if (!item) {
    return {
      cursor: {
        currentTemplateItemIndex: 0,
        currentUserExerciseId: '',
        currentExerciseName: '',
        currentExerciseType: 'strength',
        currentSetNumber: 1,
        isGhostState: false,
        retainForContinuation: false,
      },
      userExercise: null,
    };
  }

  const userEx = (await db.userExercises.get(item.userExerciseId)) || null;

  return {
    cursor: {
      currentTemplateItemIndex: itemIndex,
      currentUserExerciseId: item.userExerciseId,
      currentExerciseName: userEx?.customName || item.exerciseName,
      currentExerciseType: userEx?.type || item.type,
      currentSetNumber: 1,
      targetSets: item.targetSets,
      targetReps: item.targetReps,
      isGhostState: true,
      retainForContinuation: false,
    },
    userExercise: userEx,
  };
}
