import { useCallback, useEffect, useRef, useState } from 'react';
import { db } from '../db/database';
import { ensureSeeded } from '../db/seed';
import { reconcilePastSessions } from '../services/sessionReconciler';
import { computeStreakSummary, type StreakSummary } from '../services/streakEngine';
import {
  buildInitialCursorForTemplate,
  getOrCreateUserExercise,
  resolveTodayWorkout,
} from '../services/workoutScheduler';
import type {
  ActiveQueueCursor,
  ExerciseType,
  SetLog,
  SetTechnique,
  UserExercise,
  WeightUnit,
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
import type { ExerciseSearchResult } from './useExerciseSearch';

export interface UndoPayload {
  setLogId: string;
  sessionId: string;
  exerciseName: string;
  exerciseType: ExerciseType;
  userExerciseId: string;
  templateItemIndex: number;
  setNumber: number;
  summary: string;
  reps: number;
  weight: number;
  weightUnit: WeightUnit;
  extraKg: number;
  durationMin: number;
  distanceKm?: number;
  intensity: string;
  wasSubSet: boolean;
  continuationTechnique: SetTechnique | null;
  notes?: string;
}

export interface SkipExerciseOutcome {
  nextTemplateItemIndex?: number;
  completedSessionId?: string;
}

export interface RegisterSetOptions {
  forceExtraSet?: boolean;
}

export interface RegisterSetOutcome {
  loggedSet: SetLog;
  summary: string;
  fromSetNumber: number;
  toSetNumber: number;
  retainedForContinuation: boolean;
  wasEdit?: boolean;
  createdExtraSet?: boolean;
  nextTemplateItemIndex?: number; // Se definido, dispara o Box Slide automático!
  completedSessionId?: string; // Se definido, abre o quadro comparativo do treino!
}

function parseInitialReferenceReps(targetReps?: string): number | undefined {
  if (!targetReps) return undefined;
  const match = targetReps.match(/\d+/);
  if (!match) return undefined;
  const parsed = Number(match[0]);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
}

export function useActiveWorkout() {
  const [isReady, setIsReady] = useState(false);

  // Templates & Sessão do dia
  const [templates, setTemplates] = useState<WorkoutTemplate[]>([]);
  const [activeTemplate, setActiveTemplate] = useState<WorkoutTemplate | null>(null);
  const [isCardioOnlyMode, setIsCardioOnlyMode] = useState<boolean>(false);
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [loggedCountToday, setLoggedCountToday] = useState<number>(0);

  // Streak do usuário
  const [streakSummary, setStreakSummary] = useState<StreakSummary | null>(null);
  const [streakJustIgnited, setStreakJustIgnited] = useState<boolean>(false);
  const prevTrainedTodayRef = useRef<boolean | null>(null);
  const streakIgniteTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Campos visíveis na Tela Principal
  const [workoutName, setWorkoutNameState] = useState('');
  const [exerciseName, setExerciseNameState] = useState('');
  const [activeUserExerciseId, setActiveUserExerciseId] = useState<string>('');
  const [activeTemplateItemIndex, setActiveTemplateItemIndex] = useState<number>(0);
  const [exerciseType, setExerciseType] = useState<ExerciseType>('strength');
  const [targetSets, setTargetSets] = useState<number | undefined>(undefined);
  const [targetReps, setTargetReps] = useState<string | undefined>(undefined);

  // Musculação
  const [reps, setRepsState] = useState<number>(0);
  const [weight, setWeightState] = useState<number>(0);
  const [weightUnit, setWeightUnitState] = useState<WeightUnit>('kg');
  const [extraKg, setExtraKgState] = useState<number>(0);
  const [kgPerPlate, setKgPerPlate] = useState<number>(5);

  // Cardio
  const [durationMin, setDurationMinState] = useState<number>(20);
  const [distanceKm, setDistanceKmState] = useState<number | undefined>(undefined);
  const [intensity, setIntensityState] = useState<'Leve' | 'Moderada' | 'Alta'>('Moderada');

  // Estado de Opacidade (60% Herdado vs 100% Editado) & Séries
  const [isRepsInherited, setIsRepsInherited] = useState<boolean>(false);
  const [isWeightInherited, setIsWeightInherited] = useState<boolean>(false);
  const [setNumber, setSetNumber] = useState<number>(1);
  const [technique, setTechnique] = useState<SetTechnique>('normal');
  const [setNotes, setSetNotes] = useState<string>('');
  const [isSubSetContinuation, setIsSubSetContinuation] = useState<boolean>(false);
  const [continuationTechnique, setContinuationTechnique] = useState<SetTechnique | null>(null);
  const [parentSetIdForContinuation, setParentSetIdForContinuation] = useState<string | undefined>(
    undefined
  );

  // Edição retroativa de série ao clicar na pílula "Série X"
  const [editingSetLogId, setEditingSetLogId] = useState<string | null>(null);
  const [editingFrontierSetNumber, setEditingFrontierSetNumber] = useState<number | null>(null);

  const [lastUndo, setLastUndo] = useState<UndoPayload | null>(null);

  const sessionIdRef = useRef<string | null>(null);
  sessionIdRef.current = sessionId;
  const loadedDateRef = useRef<string>(formatLocalDateISO());

  // Hidrata os controles numéricos a partir de um UserExercise do Dexie (ou sugestão da biblioteca)
  const hydrateMetricsFromUserExercise = useCallback(
    (
      userEx: UserExercise | null,
      fallbackType: ExerciseType = 'strength',
      fallbackUnit?: WeightUnit,
      fallbackDuration?: number,
      fallbackTargetReps?: string
    ) => {
      if (!userEx) {
        const refReps = fallbackType !== 'cardio' ? parseInitialReferenceReps(fallbackTargetReps) : undefined;
        setExerciseType(fallbackType);
        setWeightUnitState(fallbackUnit || 'kg');
        setRepsState(refReps ?? 0);
        setWeightState(0);
        setExtraKgState(0);
        setDurationMinState(fallbackDuration || 20);
        setDistanceKmState(undefined);
        setIsRepsInherited(Boolean(refReps));
        setIsWeightInherited(false);
        return;
      }

      const refReps =
        userEx.type !== 'cardio' && (!userEx.lastReps || userEx.lastReps <= 0)
          ? parseInitialReferenceReps(fallbackTargetReps)
          : undefined;
      const nextReps =
        userEx.lastReps && userEx.lastReps > 0 ? userEx.lastReps : (refReps ?? 0);
      const hasRepsSeed =
        userEx.type !== 'cardio' && ((userEx.lastReps ?? 0) > 0 || Boolean(refReps));
      const hasWeightSeed =
        userEx.type === 'cardio'
          ? Boolean(userEx.lastDurationMin)
          : Boolean(userEx.lastWeightKg);

      setExerciseType(userEx.type);
      setWeightUnitState(userEx.weightUnit || fallbackUnit || 'kg');
      setKgPerPlate(userEx.kgPerPlate || 5);
      setRepsState(nextReps);
      setWeightState(userEx.lastWeightKg ?? 0);
      setExtraKgState(userEx.lastExtraWeightKg ?? 0);
      setDurationMinState(userEx.lastDurationMin ?? fallbackDuration ?? 20);
      setDistanceKmState(userEx.lastDistanceKm);
      setIntensityState(
        userEx.lastIntensity === 'Leve' || userEx.lastIntensity === 'Alta'
          ? userEx.lastIntensity
          : 'Moderada'
      );
      setIsRepsInherited(hasRepsSeed);
      setIsWeightInherited(hasWeightSeed);
    },
    []
  );

  // Atualiza o resumo da streak e detecta ignição na 1ª série/cardio do dia
  const refreshStreak = useCallback(async (allowIgnition = true) => {
    const summary = await computeStreakSummary();
    const wasTrained = prevTrainedTodayRef.current;
    prevTrainedTodayRef.current = summary.trainedToday;
    setStreakSummary(summary);

    if (allowIgnition && wasTrained === false && summary.trainedToday) {
      setStreakJustIgnited(true);
      if (streakIgniteTimerRef.current) clearTimeout(streakIgniteTimerRef.current);
      streakIgniteTimerRef.current = setTimeout(() => {
        setStreakJustIgnited(false);
      }, 1500);
    }
  }, []);

  // Carrega / Recarrega tudo do IndexedDB
  const reloadFromDatabase = useCallback(async () => {
    await ensureSeeded();
    const todayISO = formatLocalDateISO();
    await reconcilePastSessions(todayISO);

    const startup = await resolveTodayWorkout(todayISO);
    setTemplates(startup.allTemplates);
    setActiveTemplate(startup.activeTemplate);
    setEditingSetLogId(null);
    setEditingFrontierSetNumber(null);

    if (startup.session) {
      const sess = startup.session;
      setSessionId(sess.id);
      setWorkoutNameState(sess.workoutName);
      setIsCardioOnlyMode(Boolean(sess.isCardioOnly));

      const todayLogs = await db.setLogs.where('sessionId').equals(sess.id).toArray();
      setLoggedCountToday(todayLogs.length);

      if (sess.isCardioOnly && !sess.activeCursor) {
        const recentCardio =
          (await db.userExercises.where('type').equals('cardio').reverse().first()) || null;
        setActiveTemplateItemIndex(0);
        setActiveUserExerciseId(recentCardio?.id || '');
        setExerciseNameState(recentCardio?.customName || 'Esteira');
        setExerciseType('cardio');
        setSetNumber(todayLogs.length + 1);
        setTargetSets(1);
        setTargetReps(undefined);
        setIsSubSetContinuation(false);
        setContinuationTechnique(null);
        setParentSetIdForContinuation(undefined);
        hydrateMetricsFromUserExercise(recentCardio, 'cardio', 'kg', 25);
      } else if (sess.activeCursor && sess.activeCursor.currentExerciseName) {
        const cur = sess.activeCursor;
        // Se o template foi editado em Ajustes, garante índice e targetSets atualizados
        const matchedItem = startup.activeTemplate?.items.find(
          (it) => it.userExerciseId === cur.currentUserExerciseId
        );
        const safeItemIdx = matchedItem
          ? startup.activeTemplate!.items.indexOf(matchedItem)
          : Math.min(
              cur.currentTemplateItemIndex,
              Math.max(0, (startup.activeTemplate?.items.length || 1) - 1)
            );

        setActiveTemplateItemIndex(safeItemIdx);
        setActiveUserExerciseId(cur.currentUserExerciseId);
        setExerciseNameState(matchedItem?.exerciseName || cur.currentExerciseName);
        setExerciseType(matchedItem?.type || cur.currentExerciseType);
        const resolvedTargetReps = matchedItem?.targetReps ?? cur.targetReps;
        setSetNumber(cur.currentSetNumber);
        setTargetSets(matchedItem?.targetSets ?? cur.targetSets);
        setTargetReps(resolvedTargetReps);
        setIsSubSetContinuation(cur.retainForContinuation);
        setContinuationTechnique(
          cur.retainForContinuation ? cur.continuationTechnique || 'drop' : null
        );
        setParentSetIdForContinuation(cur.parentSetIdForContinuation);

        const userEx = cur.currentUserExerciseId
          ? (await db.userExercises.get(cur.currentUserExerciseId)) || null
          : null;
        hydrateMetricsFromUserExercise(
          userEx,
          cur.currentExerciseType,
          matchedItem?.weightUnit,
          matchedItem?.targetDurationMin,
          resolvedTargetReps
        );
        setIsRepsInherited(cur.isGhostState);
        setIsWeightInherited(cur.isGhostState);
      } else if (startup.activeTemplate) {
        const { cursor, userExercise } = await buildInitialCursorForTemplate(
          startup.activeTemplate,
          0
        );
        setActiveTemplateItemIndex(cursor.currentTemplateItemIndex);
        setActiveUserExerciseId(cursor.currentUserExerciseId);
        setExerciseNameState(cursor.currentExerciseName);
        setSetNumber(cursor.currentSetNumber);
        setTargetSets(cursor.targetSets);
        setTargetReps(cursor.targetReps);
        setIsSubSetContinuation(false);
        setContinuationTechnique(null);
        setParentSetIdForContinuation(undefined);
        hydrateMetricsFromUserExercise(
          userExercise,
          cursor.currentExerciseType,
          startup.activeTemplate.items[0]?.weightUnit,
          startup.activeTemplate.items[0]?.targetDurationMin,
          cursor.targetReps
        );
      }
    } else if (startup.activeTemplate) {
      setSessionId(null);
      setIsCardioOnlyMode(false);
      setLoggedCountToday(0);
      setWorkoutNameState(startup.activeTemplate.name);
      const { cursor, userExercise } = await buildInitialCursorForTemplate(
        startup.activeTemplate,
        0
      );
      setActiveTemplateItemIndex(cursor.currentTemplateItemIndex);
      setActiveUserExerciseId(cursor.currentUserExerciseId);
      setExerciseNameState(cursor.currentExerciseName);
      setSetNumber(1);
      setTargetSets(cursor.targetSets);
      setTargetReps(cursor.targetReps);
      setIsSubSetContinuation(false);
      setContinuationTechnique(null);
      setParentSetIdForContinuation(undefined);
      hydrateMetricsFromUserExercise(
        userExercise,
        cursor.currentExerciseType,
        startup.activeTemplate.items[0]?.weightUnit,
        startup.activeTemplate.items[0]?.targetDurationMin,
        cursor.targetReps
      );
    } else {
      // Modo A — Primeiro Uso Vazio
      setSessionId(null);
      setIsCardioOnlyMode(false);
      setLoggedCountToday(0);
      setWorkoutNameState('');
      setExerciseNameState('');
      setActiveUserExerciseId('');
      setActiveTemplateItemIndex(0);
      setExerciseType('strength');
      setTargetSets(undefined);
      setTargetReps(undefined);
      setRepsState(0);
      setWeightState(0);
      setWeightUnitState('kg');
      setExtraKgState(0);
      setDurationMinState(20);
      setDistanceKmState(undefined);
      setSetNumber(1);
      setIsRepsInherited(false);
      setIsWeightInherited(false);
      setIsSubSetContinuation(false);
      setContinuationTechnique(null);
      setParentSetIdForContinuation(undefined);
    }

    await refreshStreak(false);
    setIsReady(true);
    loadedDateRef.current = formatLocalDateISO();
  }, [hydrateMetricsFromUserExercise, refreshStreak]);

  useEffect(() => {
    void reloadFromDatabase();
  }, [reloadFromDatabase]);

  // Garante que em PWAs (ex: iPhone) abertos de um dia para o outro o app reconcilie ontem
  // e já abra direto no treino do novo dia ao voltar para o primeiro plano!
  useEffect(() => {
    const handleDayRollover = () => {
      if (document.visibilityState === 'hidden') return;
      const nowISO = formatLocalDateISO();
      if (nowISO !== loadedDateRef.current) {
        void reloadFromDatabase();
      }
    };
    document.addEventListener('visibilitychange', handleDayRollover);
    window.addEventListener('focus', handleDayRollover);
    return () => {
      document.removeEventListener('visibilitychange', handleDayRollover);
      window.removeEventListener('focus', handleDayRollover);
    };
  }, [reloadFromDatabase]);

  // Persiste cursor ativo na sessão (iOS WebKit Crash-Recovery)
  const persistCursor = useCallback(async (sid: string, cursor: ActiveQueueCursor) => {
    await db.workoutSessions.update(sid, {
      activeCursor: cursor,
      lastActivityAt: Date.now(),
    });
  }, []);

  // Carrega um exercício específico da fila do template ativo
  const loadTemplateItem = useCallback(
    async (tpl: WorkoutTemplate, itemIndex: number) => {
      if (tpl.items.length === 0) return;
      const safeIdx = ((itemIndex % tpl.items.length) + tpl.items.length) % tpl.items.length;
      const item = tpl.items[safeIdx];
      if (!item) return;

      const userEx = (await db.userExercises.get(item.userExerciseId)) || null;

      // Calcula qual série já foi feita hoje nesse exercício (se houver sessão hoje)
      let nextSetNum = 1;
      if (sessionIdRef.current) {
        const existingLogs = await db.setLogs
          .where('[sessionId+userExerciseId]')
          .equals([sessionIdRef.current, item.userExerciseId])
          .toArray();
        const mainSets = existingLogs.filter((l) => !l.isSubSet);
        nextSetNum = mainSets.length + 1;
      }

      setEditingSetLogId(null);
      setEditingFrontierSetNumber(null);
      setActiveTemplateItemIndex(safeIdx);
      setActiveUserExerciseId(item.userExerciseId);
      setExerciseNameState(userEx?.customName || item.exerciseName);
      setTargetSets(item.targetSets);
      setTargetReps(item.targetReps);
      setSetNumber(nextSetNum);
      setTechnique('normal');
      setSetNotes('');
      setIsSubSetContinuation(false);
      setContinuationTechnique(null);
      setParentSetIdForContinuation(undefined);
      hydrateMetricsFromUserExercise(
        userEx,
        item.type,
        item.weightUnit,
        item.targetDurationMin,
        item.targetReps
      );

      if (sessionIdRef.current) {
        await persistCursor(sessionIdRef.current, {
          currentTemplateItemIndex: safeIdx,
          currentUserExerciseId: item.userExerciseId,
          currentExerciseName: userEx?.customName || item.exerciseName,
          currentExerciseType: userEx?.type || item.type,
          currentSetNumber: nextSetNum,
          targetSets: item.targetSets,
          targetReps: item.targetReps,
          isGhostState: true,
          retainForContinuation: false,
          continuationTechnique: undefined,
        });
      }
    },
    [hydrateMetricsFromUserExercise, persistCursor]
  );

  // Troca o treino ativo (< Push > <-> < Pull > <-> < Legs >)
  const selectTemplateByIndex = useCallback(
    async (newTemplateIdx: number) => {
      if (templates.length === 0) return;
      const safeIdx = ((newTemplateIdx % templates.length) + templates.length) % templates.length;
      const tpl = templates[safeIdx];
      setIsCardioOnlyMode(false);
      setActiveTemplate(tpl);
      setWorkoutNameState(tpl.name);

      if (sessionIdRef.current) {
        await db.workoutSessions.update(sessionIdRef.current, {
          templateId: tpl.id,
          workoutName: tpl.name,
          isCardioOnly: false,
          isGuestPreset: false,
          guestItems: undefined,
          plannedExerciseIds: tpl.items.map((i) => i.userExerciseId),
        });
      }

      await loadTemplateItem(tpl, 0);
    },
    [templates, loadTemplateItem]
  );

  // Ativa o modo excepcional "Só Cardio" (mantém streak sem avançar o ciclo de musculação)
  const enterCardioOnlyMode = useCallback(async () => {
    setIsCardioOnlyMode(true);
    setActiveTemplate(null);
    setWorkoutNameState('Só Cardio');
    setEditingSetLogId(null);
    setEditingFrontierSetNumber(null);
    setTechnique('normal');
    setSetNotes('');
    setIsSubSetContinuation(false);
    setContinuationTechnique(null);
    setParentSetIdForContinuation(undefined);

    const cardioExs = await db.userExercises.where('type').equals('cardio').toArray();
    const recentCardio =
      cardioExs.sort((a, b) => b.updatedAt - a.updatedAt)[0] ||
      (await getOrCreateUserExercise('Esteira', { type: 'cardio', weightUnit: 'kg' }));

    let nextSetNum = 1;
    if (sessionIdRef.current) {
      const existingCardioLogs = await db.setLogs
        .where('[sessionId+userExerciseId]')
        .equals([sessionIdRef.current, recentCardio.id])
        .toArray();
      nextSetNum = existingCardioLogs.length + 1;

      await db.workoutSessions.update(sessionIdRef.current, {
        templateId: undefined,
        workoutName: 'Só Cardio',
        isCardioOnly: true,
        isGuestPreset: false,
        guestItems: undefined,
        plannedExerciseIds: [],
      });
    }

    setActiveTemplateItemIndex(0);
    setActiveUserExerciseId(recentCardio.id);
    setExerciseNameState(recentCardio.customName);
    setExerciseType('cardio');
    setTargetSets(1);
    setTargetReps(undefined);
    setSetNumber(nextSetNum);
    hydrateMetricsFromUserExercise(recentCardio, 'cardio', 'kg', recentCardio.lastDurationMin || 25);
  }, [hydrateMetricsFromUserExercise]);

  // Edita nome do treino livremente
  const setWorkoutName = useCallback(
    async (name: string) => {
      setWorkoutNameState(name);
      const norm = normalizeText(name);
      const matchedTpl = templates.find((t) => t.normalizedName === norm) || null;
      if (matchedTpl) {
        setActiveTemplate(matchedTpl);
      }
      if (sessionIdRef.current) {
        await db.workoutSessions.update(sessionIdRef.current, {
          workoutName: name.trim() || 'Treino Livre',
          templateId: matchedTpl?.id,
        });
      }
    },
    [templates]
  );

  // Seleciona exercício do Autocomplete PT-BR (+895) ou cria/busca livre
  const selectExerciseFromSuggestion = useCallback(
    async (sug: ExerciseSearchResult) => {
      let userEx: UserExercise;
      if (sug.userExerciseId) {
        userEx = (await db.userExercises.get(sug.userExerciseId))!;
      } else {
        userEx = await getOrCreateUserExercise(sug.name, {
          catalogExerciseId: sug.catalogExerciseId,
          type: sug.type,
          weightUnit: sug.weightUnit,
        });
      }

      setEditingSetLogId(null);
      setEditingFrontierSetNumber(null);
      setActiveUserExerciseId(userEx.id);
      setExerciseNameState(userEx.customName);
      setSetNumber(1);
      setTargetSets(undefined);
      setTargetReps(undefined);
      setTechnique('normal');
      setIsSubSetContinuation(false);
      setContinuationTechnique(null);
      setParentSetIdForContinuation(undefined);
      hydrateMetricsFromUserExercise(userEx, userEx.type);
    },
    [hydrateMetricsFromUserExercise]
  );

  const commitFreeExerciseName = useCallback(
    async (rawName: string) => {
      const clean = rawName.trim();
      setExerciseNameState(clean);
      if (!clean) {
        setActiveUserExerciseId('');
        return;
      }

      if (activeUserExerciseId) {
        const cur = await db.userExercises.get(activeUserExerciseId);
        if (cur && cur.normalizedName === normalizeText(clean)) return;
      }

      const norm = normalizeText(clean);
      const isCardioText =
        norm.includes('esteira') ||
        norm.includes('bicicleta') ||
        norm.includes('bike') ||
        norm.includes('escada') ||
        norm.includes('eliptico') ||
        norm.includes('cardio') ||
        norm.includes('corrida');

      const userEx = await getOrCreateUserExercise(clean, {
        type: isCardioText ? 'cardio' : 'strength',
      });

      setEditingSetLogId(null);
      setEditingFrontierSetNumber(null);
      setActiveUserExerciseId(userEx.id);
      setSetNumber(1);
      setTargetSets(undefined);
      setTargetReps(undefined);
      setTechnique('normal');
      setIsSubSetContinuation(false);
      setContinuationTechnique(null);
      setParentSetIdForContinuation(undefined);
      hydrateMetricsFromUserExercise(userEx, userEx.type);
    },
    [activeUserExerciseId, hydrateMetricsFromUserExercise]
  );

  // Alterna unidade Kg <-> Placas e memoriza no UserExercise
  const toggleWeightUnit = useCallback(async () => {
    const nextUnit: WeightUnit = weightUnit === 'kg' ? 'plates' : 'kg';
    setWeightUnitState(nextUnit);
    let nextWeight = weight;
    if (nextUnit === 'plates') {
      if (weight > 20) nextWeight = Math.max(1, Math.round(weight / 5));
      setWeightState(nextWeight);
    } else {
      setExtraKgState(0);
    }
    setIsWeightInherited(false);

    if (activeUserExerciseId) {
      await db.userExercises.update(activeUserExerciseId, {
        weightUnit: nextUnit,
        lastWeightKg: nextWeight,
        lastExtraWeightKg: nextUnit === 'plates' ? extraKg : 0,
        updatedAt: Date.now(),
      });
    }
  }, [weightUnit, weight, extraKg, activeUserExerciseId]);

  const setReps = useCallback((v: number) => {
    setRepsState(v);
    setIsRepsInherited(false);
  }, []);

  const setWeight = useCallback((v: number) => {
    setWeightState(v);
    setIsWeightInherited(false);
  }, []);

  const setExtraKg = useCallback((v: number) => {
    setExtraKgState(v);
    setIsWeightInherited(false);
  }, []);

  const setDurationMin = useCallback((v: number) => {
    setDurationMinState(v);
    setIsWeightInherited(false);
  }, []);

  const setDistanceKm = useCallback((v: number | undefined) => {
    setDistanceKmState(v);
    setIsWeightInherited(false);
  }, []);

  const setIntensity = useCallback((v: 'Leve' | 'Moderada' | 'Alta') => {
    setIntensityState(v);
    setIsWeightInherited(false);
  }, []);

  // Cancela edição retroativa e retorna para a série atual (fronteira)
  const cancelEditSet = useCallback(async () => {
    if (!editingSetLogId) return;
    const frontier = editingFrontierSetNumber ?? setNumber + 1;
    setEditingSetLogId(null);
    setEditingFrontierSetNumber(null);
    setSetNumber(frontier);
    setTechnique('normal');
    setSetNotes('');

    if (activeUserExerciseId) {
      const userEx = (await db.userExercises.get(activeUserExerciseId)) || null;
      hydrateMetricsFromUserExercise(userEx, exerciseType);
    }
  }, [
    editingSetLogId,
    editingFrontierSetNumber,
    setNumber,
    activeUserExerciseId,
    exerciseType,
    hydrateMetricsFromUserExercise,
  ]);

  // Volta 1 série por clique na pílula "Série X" para edição direta in-place
  const stepBackToPreviousSet = useCallback(async (): Promise<boolean> => {
    const sid = sessionIdRef.current;
    if (!sid || !activeUserExerciseId || isSubSetContinuation) return false;

    const existingLogs = await db.setLogs
      .where('[sessionId+userExerciseId]')
      .equals([sid, activeUserExerciseId])
      .sortBy('createdAt');

    const mainSets = existingLogs.filter((l) => !l.isSubSet);
    if (mainSets.length === 0) return false;

    const currentFrontier = editingFrontierSetNumber ?? setNumber;

    // Encontra a série anterior ao número atualmente exibido
    const previousCandidates = mainSets.filter((l) => l.setNumber < setNumber);

    if (previousCandidates.length === 0) {
      // Já estava na Série 1 -> volta à série atual (fronteira)
      if (editingSetLogId) {
        await cancelEditSet();
        return true;
      }
      return false;
    }

    const targetLog = previousCandidates[previousCandidates.length - 1];

    if (!editingSetLogId) {
      setEditingFrontierSetNumber(currentFrontier);
    }

    setEditingSetLogId(targetLog.id);
    setSetNumber(targetLog.setNumber);
    setTechnique(targetLog.technique || 'normal');
    setSetNotes(targetLog.notes || '');

    if (targetLog.type === 'cardio') {
      setDurationMinState(targetLog.durationMin ?? 20);
      setDistanceKmState(targetLog.distanceKm);
      setIntensityState(
        targetLog.intensity === 'Leve' || targetLog.intensity === 'Alta'
          ? targetLog.intensity
          : 'Moderada'
      );
    } else {
      setRepsState(targetLog.reps ?? 0);
      setWeightState(targetLog.weightKg ?? 0);
      setWeightUnitState(targetLog.weightUnit || 'kg');
      setExtraKgState(targetLog.extraWeightKg ?? 0);
    }

    setIsRepsInherited(false);
    setIsWeightInherited(false);
    return true;
  }, [
    activeUserExerciseId,
    isSubSetContinuation,
    editingFrontierSetNumber,
    setNumber,
    editingSetLogId,
    cancelEditSet,
  ]);

  // AÇÃO ATÔMICA PRINCIPAL (< 2ms): Registrar Série (ou Atualizar Série em edição / Criar Série Extra)
  const registerSet = useCallback(
    async (options?: RegisterSetOptions): Promise<RegisterSetOutcome | null> => {
      const cleanExName = exerciseName.trim() || 'Exercício Livre';
      const cleanWorkoutName = workoutName.trim() || activeTemplate?.name || 'Treino Livre';
      const todayISO = formatLocalDateISO();
      const now = Date.now();
      const isCardio = exerciseType === 'cardio';

      const summary = isCardio
        ? `${durationMin} min${distanceKm ? ` · ${distanceKm}km` : ''}`
        : weightUnit === 'plates'
        ? `${reps} × ${Number.isInteger(weight) ? weight : weight.toFixed(1).replace('.', ',')} pl${
            extraKg > 0 ? ` +${extraKg}kg` : ''
          }`
        : `${reps} × ${weight.toFixed(1).replace('.', ',')} kg`;

      // MODO EDIÇÃO IN-PLACE (Usuário clicou na pílula "Série X" para corrigir uma série anterior)
      if (editingSetLogId && sessionIdRef.current) {
        const sid = sessionIdRef.current;
        const existingLog = await db.setLogs.get(editingSetLogId);
        if (existingLog) {
          const effKg = isCardio
            ? 0
            : computeEffectiveWeightKg(weight, weightUnit, extraKg, kgPerPlate);
          const setVol = isCardio ? 0 : +(effKg * reps).toFixed(1);
          const e1rm = isCardio || existingLog.isSubSet ? undefined : computeEpley1RM(effKg, reps);

          const updatedFields: Partial<SetLog> = {
            reps: isCardio ? undefined : reps,
            weightUnit: isCardio ? undefined : weightUnit,
            weightKg: isCardio ? undefined : weight,
            extraWeightKg: isCardio || weightUnit !== 'plates' ? undefined : extraKg,
            technique: isCardio ? undefined : technique,
            notes: setNotes.trim() || undefined,
            volumeKg: isCardio ? undefined : setVol,
            estimated1RM: e1rm,
            durationMin: isCardio ? durationMin : undefined,
            distanceKm: isCardio ? distanceKm : undefined,
            intensity: isCardio ? intensity : undefined,
          };

          await db.setLogs.update(editingSetLogId, updatedFields);

          // Recalcula agregados da sessão
          const allSessionLogs = await db.setLogs.where('sessionId').equals(sid).toArray();
          const totalVol = +allSessionLogs.reduce((acc, l) => acc + (l.volumeKg || 0), 0).toFixed(1);
          const totalCardio = allSessionLogs.reduce((acc, l) => acc + (l.durationMin || 0), 0);
          await db.workoutSessions.update(sid, {
            lastActivityAt: now,
            totalVolumeKg: totalVol,
            totalCardioMin: totalCardio,
          });

          // Se era a série mais recente do exercício, sincroniza o cache de Ghost State
          const exMainSets = allSessionLogs
            .filter((l) => l.userExerciseId === existingLog.userExerciseId && !l.isSubSet)
            .sort((a, b) => a.setNumber - b.setNumber);
          const latestMain = exMainSets[exMainSets.length - 1];
          if (latestMain && latestMain.id === existingLog.id && activeUserExerciseId) {
            await db.userExercises.update(activeUserExerciseId, {
              weightUnit,
              lastReps: isCardio ? undefined : reps,
              lastWeightKg: isCardio ? undefined : weight,
              lastExtraWeightKg: isCardio ? undefined : weightUnit === 'plates' ? extraKg : 0,
              lastDurationMin: isCardio ? durationMin : undefined,
              lastDistanceKm: isCardio ? distanceKm : undefined,
              lastIntensity: isCardio ? intensity : undefined,
              updatedAt: now,
            });
          }

          const editedSetNum = existingLog.setNumber;
          const frontier = editingFrontierSetNumber ?? exMainSets.length + 1;

          setEditingSetLogId(null);
          setEditingFrontierSetNumber(null);
          setSetNumber(frontier);
          setTechnique('normal');
          setSetNotes('');

          if (activeUserExerciseId) {
            const refreshedEx = (await db.userExercises.get(activeUserExerciseId)) || null;
            hydrateMetricsFromUserExercise(refreshedEx, exerciseType);
          }

          return {
            loggedSet: { ...existingLog, ...updatedFields },
            summary,
            fromSetNumber: editedSetNum,
            toSetNumber: frontier,
            retainedForContinuation: false,
            wasEdit: true,
          };
        }
      }

      // 1. Garante UserExercise no banco
      let userEx: UserExercise;
      if (activeUserExerciseId) {
        const found = await db.userExercises.get(activeUserExerciseId);
        userEx =
          found ||
          (await getOrCreateUserExercise(cleanExName, {
            type: exerciseType,
            weightUnit,
          }));
      } else {
        userEx = await getOrCreateUserExercise(cleanExName, {
          type: exerciseType,
          weightUnit,
        });
        setActiveUserExerciseId(userEx.id);
      }

      // 2. Garante WorkoutSession do dia
      let sid = sessionIdRef.current;
      if (!sid) {
        const newSession: WorkoutSession = {
          id: generateId(),
          date: todayISO,
          startedAt: now,
          lastActivityAt: now,
          templateId: isCardioOnlyMode ? undefined : activeTemplate?.id,
          workoutName: isCardioOnlyMode ? 'Só Cardio' : cleanWorkoutName,
          isCardioOnly: isCardioOnlyMode || undefined,
          status: 'in_progress',
          plannedExerciseIds:
            !isCardioOnlyMode && activeTemplate
              ? activeTemplate.items.map((it) => it.userExerciseId)
              : [],
          completedExerciseIds: [userEx.id],
          skippedExerciseIds: [],
          totalVolumeKg: 0,
          totalCardioMin: 0,
        };
        await db.workoutSessions.put(newSession);
        sid = newSession.id;
        setSessionId(sid);
        sessionIdRef.current = sid;

        const curSettings = await db.userSettings.get('default');
        if (curSettings) {
          await db.userSettings.update('default', {
            activeSessionId: sid,
            hasCompletedOnboarding: true,
          });
        }
      }

      // 3. Calcula métricas da série e grava SetLog
      const effKg = isCardio ? 0 : computeEffectiveWeightKg(weight, weightUnit, extraKg, kgPerPlate);
      const setVol = isCardio ? 0 : +(effKg * reps).toFixed(1);
      const e1rm = isCardio || isSubSetContinuation ? undefined : computeEpley1RM(effKg, reps);

      // Técnica efetiva gravada: em sub-série preserva a técnica exata que originou a continuação!
      const effectiveLoggedTechnique: SetTechnique | undefined = isCardio
        ? undefined
        : isSubSetContinuation
        ? technique !== 'normal'
          ? technique
          : continuationTechnique || 'drop'
        : technique;

      const cleanNotes = setNotes.trim() || undefined;

      const newSetLog: SetLog = {
        id: generateId(),
        sessionId: sid,
        date: todayISO,
        userExerciseId: userEx.id,
        exerciseNameSnapshot: cleanExName,
        setNumber,
        isSubSet: isSubSetContinuation || undefined,
        parentSetId: parentSetIdForContinuation,
        type: exerciseType,
        reps: isCardio ? undefined : reps,
        weightUnit: isCardio ? undefined : weightUnit,
        weightKg: isCardio ? undefined : weight,
        extraWeightKg: isCardio || weightUnit !== 'plates' ? undefined : extraKg,
        technique: effectiveLoggedTechnique,
        notes: cleanNotes,
        volumeKg: isCardio ? undefined : setVol,
        estimated1RM: e1rm,
        durationMin: isCardio ? durationMin : undefined,
        distanceKm: isCardio ? distanceKm : undefined,
        intensity: isCardio ? intensity : undefined,
        createdAt: now,
      };

      await db.setLogs.put(newSetLog);
      setSetNotes('');

      // 4. Atualiza cache de Ghost State no UserExercise (não sobrescreve carga principal com drop reduzido)
      if (!isSubSetContinuation) {
        await db.userExercises.update(userEx.id, {
          customName: cleanExName,
          type: exerciseType,
          weightUnit,
          lastReps: isCardio ? userEx.lastReps : reps,
          lastWeightKg: isCardio ? userEx.lastWeightKg : weight,
          lastExtraWeightKg: isCardio
            ? userEx.lastExtraWeightKg
            : weightUnit === 'plates'
            ? extraKg
            : 0,
          lastDurationMin: isCardio ? durationMin : userEx.lastDurationMin,
          lastDistanceKm: isCardio ? distanceKm : userEx.lastDistanceKm,
          lastIntensity: isCardio ? intensity : userEx.lastIntensity,
          updatedAt: now,
        });
      }

      // 5. Atualiza agregados da sessão
      const currentSess = await db.workoutSessions.get(sid);
      let updatedSkippedIds: string[] = [];
      if (currentSess) {
        const doneIds = new Set(currentSess.completedExerciseIds || []);
        doneIds.add(userEx.id);
        updatedSkippedIds = (currentSess.plannedExerciseIds || []).filter((id) => !doneIds.has(id));
        await db.workoutSessions.update(sid, {
          workoutName: cleanWorkoutName,
          lastActivityAt: now,
          completedExerciseIds: Array.from(doneIds),
          skippedExerciseIds: updatedSkippedIds,
          totalVolumeKg: +((currentSess.totalVolumeKg || 0) + setVol).toFixed(1),
          totalCardioMin: (currentSess.totalCardioMin || 0) + (isCardio ? durationMin : 0),
        });
      }

      setLoggedCountToday((c) => c + 1);
      await refreshStreak(true);

      setLastUndo({
        setLogId: newSetLog.id,
        sessionId: sid,
        exerciseName: cleanExName,
        exerciseType,
        userExerciseId: userEx.id,
        templateItemIndex: activeTemplateItemIndex,
        setNumber,
        summary,
        reps,
        weight,
        weightUnit,
        extraKg,
        durationMin,
        distanceKm,
        intensity,
        wasSubSet: isSubSetContinuation,
        continuationTechnique,
        notes: cleanNotes,
      });

      // 6. Regra de Retenção de Técnica Avançada (Drop-set / Rest-Pause / Cluster)
      const retainsQueue =
        !isCardio && (technique === 'drop' || technique === 'rest-pause' || technique === 'cluster');

      if (retainsQueue) {
        const retainedTech = technique;
        setIsSubSetContinuation(true);
        setContinuationTechnique(retainedTech);
        setParentSetIdForContinuation(newSetLog.id);

        // Apenas Drop-set reduz carga automaticamente; Rest-Pause e Cluster mantêm a carga
        if (retainedTech === 'drop' && weight > 0) {
          const dropWeight =
            weightUnit === 'plates'
              ? Math.max(1, weight - 1)
              : Math.max(0, +(weight * 0.75).toFixed(1));
          setWeightState(dropWeight);
        }
        setTechnique('normal');
        setIsRepsInherited(true);
        setIsWeightInherited(true);

        await persistCursor(sid, {
          currentTemplateItemIndex: activeTemplateItemIndex,
          currentUserExerciseId: userEx.id,
          currentExerciseName: cleanExName,
          currentExerciseType: exerciseType,
          currentSetNumber: setNumber,
          targetSets,
          targetReps,
          isGhostState: true,
          retainForContinuation: true,
          continuationTechnique: retainedTech,
          parentSetIdForContinuation: newSetLog.id,
        });

        return {
          loggedSet: newSetLog,
          summary,
          fromSetNumber: setNumber,
          toSetNumber: setNumber,
          retainedForContinuation: true,
        };
      }

      // Limpa estado de continuação após registrar sub-série
      setIsSubSetContinuation(false);
      setContinuationTechnique(null);
      setParentSetIdForContinuation(undefined);

      // 7. Regra Especial: Pressionar e segurar por 2s na última série cria Série Extra (ex: 4/3) só hoje!
      if (options?.forceExtraSet && !isCardio) {
        const extraSetNum = setNumber + 1;
        setSetNumber(extraSetNum);
        setTechnique('normal');
        setIsRepsInherited(true);
        setIsWeightInherited(true);

        await persistCursor(sid, {
          currentTemplateItemIndex: activeTemplateItemIndex,
          currentUserExerciseId: userEx.id,
          currentExerciseName: cleanExName,
          currentExerciseType: exerciseType,
          currentSetNumber: extraSetNum,
          targetSets,
          targetReps,
          isGhostState: true,
          retainForContinuation: false,
          continuationTechnique: undefined,
        });

        return {
          loggedSet: newSetLog,
          summary,
          fromSetNumber: setNumber,
          toSetNumber: extraSetNum,
          retainedForContinuation: false,
          createdExtraSet: true,
        };
      }

      // 7b. Modo Excepcional "Só Cardio" -> Conclui mantendo streak e abre comparativo/compartilhamento (sem avançar ciclo)
      if (isCardioOnlyMode) {
        await db.workoutSessions.update(sid, {
          status: 'full',
          isCardioOnly: true,
          completedAt: now,
          lastActivityAt: now,
        });
        const nextSet = setNumber + 1;
        setSetNumber(nextSet);
        setIsRepsInherited(true);
        setIsWeightInherited(true);

        return {
          loggedSet: newSetLog,
          summary,
          fromSetNumber: setNumber,
          toSetNumber: nextSet,
          retainedForContinuation: false,
          completedSessionId: sid,
        };
      }

      // 8. Verifica se atingiu o alvo de séries deste exercício
      const effectiveTarget = targetSets ?? (isCardio ? 1 : undefined);
      const reachedExerciseTarget =
        Boolean(activeTemplate) &&
        activeTemplate!.items.length > 0 &&
        effectiveTarget !== undefined &&
        setNumber >= effectiveTarget;

      // 8a. Há próximo exercício na fila -> Box Slide automático!
      if (reachedExerciseTarget && activeTemplateItemIndex + 1 < activeTemplate!.items.length) {
        setTechnique('normal');
        setIsRepsInherited(true);
        setIsWeightInherited(true);

        return {
          loggedSet: newSetLog,
          summary,
          fromSetNumber: setNumber,
          toSetNumber: setNumber,
          retainedForContinuation: false,
          nextTemplateItemIndex: activeTemplateItemIndex + 1,
        };
      }

      // 8b. Era a ÚLTIMA SÉRIE DO ÚLTIMO EXERCÍCIO DO TREINO -> Dispara Quadro Comparativo!
      const isFinalSetOfWorkout =
        reachedExerciseTarget && activeTemplateItemIndex === activeTemplate!.items.length - 1;

      if (isFinalSetOfWorkout) {
        await db.workoutSessions.update(sid, {
          status: updatedSkippedIds.length === 0 ? 'full' : 'partial',
          completedAt: now,
        });
        // Atualiza ponteiro do último treino concluído para amanhã já abrir direto no próximo treino!
        if (activeTemplate) {
          const curSettings = await db.userSettings.get('default');
          if (curSettings) {
            await db.userSettings.update('default', {
              lastCompletedTemplateId: activeTemplate.id,
              lastCompletedSessionDate: todayISO,
            });
          }
        }
      }

      // 9. Avança para próxima série do mesmo exercício em Ghost State (60% opacidade)
      const nextSet = setNumber + 1;
      setSetNumber(nextSet);
      setTechnique('normal');
      setIsRepsInherited(true);
      setIsWeightInherited(true);

      await persistCursor(sid, {
        currentTemplateItemIndex: activeTemplateItemIndex,
        currentUserExerciseId: userEx.id,
        currentExerciseName: cleanExName,
        currentExerciseType: exerciseType,
        currentSetNumber: nextSet,
        targetSets,
        targetReps,
        isGhostState: true,
        retainForContinuation: false,
        continuationTechnique: undefined,
      });

      return {
        loggedSet: newSetLog,
        summary,
        fromSetNumber: setNumber,
        toSetNumber: nextSet,
        retainedForContinuation: false,
        completedSessionId: isFinalSetOfWorkout ? sid : undefined,
      };
    },
    [
      exerciseName,
      workoutName,
      activeTemplate,
      activeUserExerciseId,
      exerciseType,
      weightUnit,
      weight,
      extraKg,
      kgPerPlate,
      reps,
      isSubSetContinuation,
      continuationTechnique,
      parentSetIdForContinuation,
      setNumber,
      technique,
      setNotes,
      durationMin,
      distanceKm,
      intensity,
      activeTemplateItemIndex,
      targetSets,
      targetReps,
      editingSetLogId,
      editingFrontierSetNumber,
      isCardioOnlyMode,
      hydrateMetricsFromUserExercise,
      persistCursor,
      refreshStreak,
    ]
  );

  // Pula o exercício atual (ex: pular cardio sem precisar lançar 1 min!)
  // Se for o último exercício do treino e já houver séries hoje, conclui o treino e abre o comparativo!
  const skipCurrentExercise = useCallback(async (): Promise<SkipExerciseOutcome | null> => {
    const sid = sessionIdRef.current;
    const now = Date.now();
    const todayISO = formatLocalDateISO();

    // Se há sessão ativa hoje, registra o exercício atual como pulado (se ainda não tiver séries hoje)
    if (sid && activeUserExerciseId) {
      const sess = await db.workoutSessions.get(sid);
      if (sess) {
        const doneSet = new Set(sess.completedExerciseIds || []);
        const skippedSet = new Set(sess.skippedExerciseIds || []);
        if (!doneSet.has(activeUserExerciseId)) {
          skippedSet.add(activeUserExerciseId);
        }
        await db.workoutSessions.update(sid, {
          skippedExerciseIds: Array.from(skippedSet),
          lastActivityAt: now,
        });
      }
    }

    setSetNotes('');
    setTechnique('normal');
    setIsSubSetContinuation(false);
    setContinuationTechnique(null);
    setParentSetIdForContinuation(undefined);

    if (activeTemplate && activeTemplate.items.length > 0) {
      const isLastItem = activeTemplateItemIndex >= activeTemplate.items.length - 1;
      if (!isLastItem) {
        return { nextTemplateItemIndex: activeTemplateItemIndex + 1 };
      }

      // Era o último item do treino -> conclui a sessão atual (sem registrar série falsa!)
      if (sid) {
        const sess = await db.workoutSessions.get(sid);
        const doneCount = sess?.completedExerciseIds?.length || 0;
        if (doneCount > 0) {
          await db.workoutSessions.update(sid, {
            status: 'partial',
            completedAt: now,
            lastActivityAt: now,
          });
          const curSettings = await db.userSettings.get('default');
          if (curSettings) {
            await db.userSettings.update('default', {
              lastCompletedTemplateId: activeTemplate.id,
              lastCompletedSessionDate: todayISO,
            });
          }
          return { completedSessionId: sid };
        }
      }

      await refreshStreak(false);
      if (activeTemplate.items.length > 1) {
        return { nextTemplateItemIndex: 0 };
      }
    }

    return null;
  }, [activeTemplate, activeTemplateItemIndex, activeUserExerciseId, refreshStreak]);

  // Desfaz a última série diretamente no IndexedDB
  const undoLastSet = useCallback(async () => {
    if (!lastUndo) return;
    await db.setLogs.delete(lastUndo.setLogId);

    const remaining = await db.setLogs.where('sessionId').equals(lastUndo.sessionId).toArray();
    setLoggedCountToday(remaining.length);

    const sess = await db.workoutSessions.get(lastUndo.sessionId);
    if (sess) {
      const doneIds = Array.from(new Set(remaining.map((r) => r.userExerciseId)));
      const totalVol = +remaining.reduce((acc, r) => acc + (r.volumeKg || 0), 0).toFixed(1);
      const totalCardio = remaining.reduce((acc, r) => acc + (r.durationMin || 0), 0);
      await db.workoutSessions.update(sess.id, {
        completedExerciseIds: doneIds,
        skippedExerciseIds: (sess.plannedExerciseIds || []).filter((id) => !doneIds.includes(id)),
        totalVolumeKg: totalVol,
        totalCardioMin: totalCardio,
      });
    }

    setEditingSetLogId(null);
    setEditingFrontierSetNumber(null);
    setActiveTemplateItemIndex(lastUndo.templateItemIndex);
    setActiveUserExerciseId(lastUndo.userExerciseId);
    setExerciseNameState(lastUndo.exerciseName);
    setExerciseType(lastUndo.exerciseType);
    setSetNumber(lastUndo.setNumber);
    setRepsState(lastUndo.reps);
    setWeightState(lastUndo.weight);
    setWeightUnitState(lastUndo.weightUnit);
    setExtraKgState(lastUndo.extraKg);
    setDurationMinState(lastUndo.durationMin);
    setDistanceKmState(lastUndo.distanceKm);
    setIntensityState(
      lastUndo.intensity === 'Leve' || lastUndo.intensity === 'Alta'
        ? lastUndo.intensity
        : 'Moderada'
    );
    setIsSubSetContinuation(lastUndo.wasSubSet);
    setContinuationTechnique(lastUndo.continuationTechnique);
    setSetNotes(lastUndo.notes || '');
    setIsRepsInherited(false);
    setIsWeightInherited(false);
    setLastUndo(null);
    await refreshStreak(false);
  }, [lastUndo, refreshStreak]);

  const canStepBackSet =
    Boolean(sessionId) && !isSubSetContinuation && (setNumber > 1 || Boolean(editingSetLogId));

  return {
    isReady,
    templates,
    activeTemplate,
    activeTemplateItemIndex,
    isCardioOnlyMode,
    streakSummary,
    streakJustIgnited,
    workoutName,
    exerciseName,
    exerciseType,
    targetSets,
    targetReps,
    reps,
    weight,
    weightUnit,
    extraKg,
    durationMin,
    distanceKm,
    intensity,
    isRepsInherited,
    isWeightInherited,
    setNumber,
    loggedCountToday,
    technique,
    setNotes,
    isSubSetContinuation,
    continuationTechnique,
    editingSetLogId,
    canStepBackSet,
    lastUndo,
    setWorkoutName,
    setExerciseNameDraft: setExerciseNameState,
    commitFreeExerciseName,
    selectExerciseFromSuggestion,
    selectTemplateByIndex,
    enterCardioOnlyMode,
    loadTemplateItem,
    toggleWeightUnit,
    setReps,
    setWeight,
    setExtraKg,
    setDurationMin,
    setDistanceKm,
    setIntensity,
    setTechnique,
    setSetNotes,
    stepBackToPreviousSet,
    cancelEditSet,
    skipCurrentExercise,
    registerSet,
    undoLastSet,
    reloadFromDatabase,
  };
}
