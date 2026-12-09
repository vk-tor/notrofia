import React, { Suspense, useState, useEffect, useRef } from 'react';
import { StickyNote, SkipForward, X, Flame, Dumbbell } from 'lucide-react';
import {
  DocumentImportIcon,
  AdvancedPlatesIcon,
  NavChevron,
  MultiplyMark,
  NotrofiaEmblemIcon,
} from './NotrofiaIcons';
import { MinimalNumberColumn } from './MinimalNumberColumn';
import { MinimalCardioStage } from './MinimalCardioStage';
import { ExerciseAutocompletePopover } from './ExerciseAutocompletePopover';
import { StreakPopover } from './StreakPopover';
import { useActiveWorkout, type RegisterSetOptions } from '../hooks/useActiveWorkout';
import { useExerciseSearch } from '../hooks/useExerciseSearch';
import { useTheme } from '../hooks/useTheme';
import { db } from '../db/database';
import type { SessionComparisonReport } from '../services/analyticsEngine';
import type { ExerciseType, SetTechnique, WeightUnit } from '../types/models';
import { formatHeaderDatePT } from '../utils/text';

const PlanImporterModal = React.lazy(() =>
  import('./importer/PlanImporterModal').then((m) => ({ default: m.PlanImporterModal }))
);
const LogsDashboardModal = React.lazy(() =>
  import('./analytics/LogsDashboardModal').then((m) => ({ default: m.LogsDashboardModal }))
);
const WorkoutComparisonSheet = React.lazy(() =>
  import('./WorkoutComparisonSheet').then((m) => ({ default: m.WorkoutComparisonSheet }))
);
const WorkoutLibraryModal = React.lazy(() =>
  import('./library/WorkoutLibraryModal').then((m) => ({ default: m.WorkoutLibraryModal }))
);
const OnboardingTour = React.lazy(() =>
  import('./OnboardingTour').then((m) => ({ default: m.OnboardingTour }))
);

const TECHNIQUE_OPTIONS: { id: SetTechnique; label: string; retains?: boolean }[] = [
  { id: 'normal', label: 'Normal' },
  { id: 'drop', label: 'Drop-set', retains: true },
  { id: 'rest-pause', label: 'Rest-Pause', retains: true },
  { id: 'cluster', label: 'Cluster', retains: true },
  { id: 'partials', label: 'Parciais' },
  { id: 'failure', label: 'Até a Falha' },
];

const TECHNIQUE_CTA_LABELS: Record<SetTechnique, string> = {
  normal: 'Registrar Série',
  drop: 'Registrar Drop',
  'rest-pause': 'Registrar Rest-Pause',
  cluster: 'Registrar Cluster',
  partials: 'Registrar Série',
  failure: 'Registrar Série',
};

const TECHNIQUE_PILL_LABELS: Record<SetTechnique, string> = {
  normal: 'Normal',
  drop: 'Drop-set',
  'rest-pause': 'Rest-Pause',
  cluster: 'Cluster',
  partials: 'Parciais',
  failure: 'Até a Falha',
};

const HOLD_EXTRA_SET_MS = 2000;

interface ExitingBoxSnapshot {
  name: string;
  type: ExerciseType;
  reps: number;
  weight: number;
  unit: WeightUnit;
  durationMin: number;
  setNumber: number;
  dir: 'next' | 'prev';
  key: number;
}

interface WorkoutLoggerScreenProps {
  isSplashVisible?: boolean;
}

export const WorkoutLoggerScreen: React.FC<WorkoutLoggerScreenProps> = ({
  isSplashVisible = false,
}) => {
  const workout = useActiveWorkout();
  const { resolvedTheme } = useTheme();
  const stageContainerRef = useRef<HTMLDivElement>(null);

  // Tutorial guiado para novos usuários (lazy)
  const [showOnboarding, setShowOnboarding] = useState(false);
  const onboardingCheckedRef = useRef(false);

  // Modais e Popovers
  const [isImporterOpen, setIsImporterOpen] = useState(false);
  const [importerInitialTab, setImporterInitialTab] = useState<'routine' | 'history'>('routine');
  const [isLibraryOpen, setIsLibraryOpen] = useState(false);
  const [isDashboardOpen, setIsDashboardOpen] = useState(false);
  const [dashboardInitialTab, setDashboardInitialTab] = useState<'progress' | 'history' | 'settings'>('progress');
  const [showStreakPopover, setShowStreakPopover] = useState(false);
  const [comparisonReport, setComparisonReport] = useState<SessionComparisonReport | null>(null);

  // Estados locais de edição inline
  const [isEditingWorkout, setIsEditingWorkout] = useState(false);
  const [workoutDraft, setWorkoutDraft] = useState('');
  const [isEditingExercise, setIsEditingExercise] = useState(false);
  const [exerciseDraft, setExerciseDraft] = useState('');
  const [showTechMenu, setShowTechMenu] = useState(false);
  const [isNotesEditorOpen, setIsNotesEditorOpen] = useState(false);
  const [notesDraft, setNotesDraft] = useState('');

  // Autocomplete PT-BR (+895 exercícios)
  const searchResults = useExerciseSearch(exerciseDraft, isEditingExercise);

  // Animações Coreografadas
  const [exitingWorkout, setExitingWorkout] = useState<{
    text: string;
    dir: 'next' | 'prev';
    key: number;
  } | null>(null);
  const [enteringWorkout, setEnteringWorkout] = useState<{
    dir: 'next' | 'prev';
    key: number;
  }>({ dir: 'next', key: 0 });

  const [exitingBox, setExitingBox] = useState<ExitingBoxSnapshot | null>(null);
  const [enteringBox, setEnteringBox] = useState<{
    dir: 'next' | 'prev';
    key: number;
  }>({ dir: 'next', key: 0 });

  const [heroSetAnim, setHeroSetAnim] = useState<{
    from: number;
    to: number;
    key: number;
  } | null>(null);
  const [metricsConfirmKey, setMetricsConfirmKey] = useState(0);
  const [logbookBounceKey, setLogbookBounceKey] = useState(0);
  const [ctaConfirmedLabel, setCtaConfirmedLabel] = useState<string | null>(null);
  const [rippleKey, setRippleKey] = useState(0);
  const [floatingEcho, setFloatingEcho] = useState<{ text: string; key: number } | null>(null);
  const [showUndoPill, setShowUndoPill] = useState(false);

  // Hold de 2s na última série para criar série extra excepcional (ex: 4/3)
  const [holdProgress, setHoldProgress] = useState(0);
  const holdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const holdIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const holdTriggeredRef = useRef(false);

  // Swipe horizontal no header de treino e no palco central (com trava anti-toque acidental)
  const headerSwipeStartX = useRef<number | null>(null);
  const stageSwipeRef = useRef<{
    startX: number;
    startY: number;
    lockedHorizontal: boolean;
  } | null>(null);
  const [stageDragX, setStageDragX] = useState(0);

  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const boxTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const workoutTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const autoAdvanceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const comparisonTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearHoldTimers = () => {
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (holdIntervalRef.current) {
      clearInterval(holdIntervalRef.current);
      holdIntervalRef.current = null;
    }
    setHoldProgress(0);
  };

  useEffect(() => {
    return () => {
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
      if (boxTimerRef.current) clearTimeout(boxTimerRef.current);
      if (workoutTimerRef.current) clearTimeout(workoutTimerRef.current);
      if (autoAdvanceTimerRef.current) clearTimeout(autoAdvanceTimerRef.current);
      if (comparisonTimerRef.current) clearTimeout(comparisonTimerRef.current);
      if (holdTimerRef.current) clearTimeout(holdTimerRef.current);
      if (holdIntervalRef.current) clearInterval(holdIntervalRef.current);
    };
  }, []);

  const hasAnyOverlayOpenRef = useRef(false);
  hasAnyOverlayOpenRef.current =
    isDashboardOpen || isImporterOpen || isLibraryOpen || Boolean(comparisonReport);

  useEffect(() => {
    if (!workout.isReady || isSplashVisible || onboardingCheckedRef.current) return;

    try {
      if (window.localStorage.getItem('notrofia-onboarding-done') === '1') {
        onboardingCheckedRef.current = true;
        return;
      }
    } catch {
      // ignora erro de leitura do localStorage
    }

    let cancelled = false;
    let openTimer: ReturnType<typeof setTimeout> | null = null;

    void Promise.all([
      db.userSettings.get('default'),
      db.workoutSessions.count(),
      db.workoutTemplates.count(),
    ]).then(([settings, sessionsCount, templatesCount]) => {
      if (cancelled) return;
      onboardingCheckedRef.current = true;

      if (!settings?.hasCompletedOnboarding && sessionsCount === 0 && templatesCount === 0) {
        openTimer = setTimeout(() => {
          if (!cancelled && !hasAnyOverlayOpenRef.current) {
            setShowOnboarding(true);
          }
        }, 260);
      } else {
        try {
          window.localStorage.setItem('notrofia-onboarding-done', '1');
        } catch {
          // ignore
        }
      }
    });

    return () => {
      cancelled = true;
      if (openTimer) clearTimeout(openTimer);
    };
  }, [workout.isReady, isSplashVisible]);

  const completeOnboarding = () => {
    setShowOnboarding(false);
    try {
      window.localStorage.setItem('notrofia-onboarding-done', '1');
    } catch {
      // ignore
    }
    void db.userSettings.update('default', { hasCompletedOnboarding: true });
  };

  // Slots de treino no seletor superior: Rotinas do usuário + opção excepcional "Só Cardio"
  const workoutSlots =
    workout.templates.length > 0
      ? [
          ...workout.templates.map((t, idx) => ({
            kind: 'template' as const,
            index: idx,
            id: t.id,
            name: t.name,
          })),
          {
            kind: 'cardio' as const,
            index: workout.templates.length,
            id: '__cardio_only__',
            name: 'Só Cardio',
          },
        ]
      : [];

  // Dispara Box Slide 3D ao trocar de exercício
  const runExerciseBoxSlide = async (targetIndex: number, dir: 'next' | 'prev') => {
    if (!workout.activeTemplate || workout.activeTemplate.items.length === 0) return;

    const key = Date.now();
    setExitingBox({
      name: workout.exerciseName,
      type: workout.exerciseType,
      reps: workout.reps,
      weight: workout.weight,
      unit: workout.weightUnit,
      durationMin: workout.durationMin,
      setNumber: workout.setNumber,
      dir,
      key,
    });
    setEnteringBox({ dir, key });
    setHeroSetAnim(null);

    await workout.loadTemplateItem(workout.activeTemplate, targetIndex);

    if (boxTimerRef.current) clearTimeout(boxTimerRef.current);
    boxTimerRef.current = setTimeout(() => {
      setExitingBox(null);
    }, 440);
  };

  // Troca de Treino em Arco Orbital Anti-horário (Relógio) — inclui opção "Só Cardio"
  const handleCycleWorkout = async (step: -1 | 1) => {
    if (workoutSlots.length <= 1) return;
    const dir: 'next' | 'prev' = step > 0 ? 'next' : 'prev';
    const key = Date.now();

    const currentIdx = workout.isCardioOnlyMode
      ? workout.templates.length
      : workout.activeTemplate
      ? Math.max(
          0,
          workout.templates.findIndex((t) => t.id === workout.activeTemplate!.id)
        )
      : 0;
    const nextIdx = (currentIdx + step + workoutSlots.length) % workoutSlots.length;
    const nextSlot = workoutSlots[nextIdx];

    setExitingWorkout({ text: workout.workoutName, dir, key });
    setEnteringWorkout({ dir, key });

    setExitingBox({
      name: workout.exerciseName,
      type: workout.exerciseType,
      reps: workout.reps,
      weight: workout.weight,
      unit: workout.weightUnit,
      durationMin: workout.durationMin,
      setNumber: workout.setNumber,
      dir,
      key,
    });
    setEnteringBox({ dir, key });
    setHeroSetAnim(null);

    if (nextSlot.kind === 'cardio') {
      await workout.enterCardioOnlyMode();
    } else {
      await workout.selectTemplateByIndex(nextSlot.index);
    }

    if (workoutTimerRef.current) clearTimeout(workoutTimerRef.current);
    workoutTimerRef.current = setTimeout(() => setExitingWorkout(null), 410);

    if (boxTimerRef.current) clearTimeout(boxTimerRef.current);
    boxTimerRef.current = setTimeout(() => setExitingBox(null), 440);
  };

  const handleCycleExercise = async (step: -1 | 1) => {
    if (!workout.activeTemplate || workout.activeTemplate.items.length <= 1) return;
    const dir: 'next' | 'prev' = step > 0 ? 'next' : 'prev';
    const len = workout.activeTemplate.items.length;
    const nextIdx = (workout.activeTemplateItemIndex + step + len) % len;
    await runExerciseBoxSlide(nextIdx, dir);
  };

  // Gestos de swipe do seletor superior de treino
  const handleHeaderSwipeStart = (e: React.PointerEvent) => {
    headerSwipeStartX.current = e.clientX;
  };

  const handleHeaderSwipeEnd = (e: React.PointerEvent) => {
    if (headerSwipeStartX.current === null) return;
    const dx = e.clientX - headerSwipeStartX.current;
    headerSwipeStartX.current = null;
    if (Math.abs(dx) > 36) {
      void handleCycleWorkout(dx < 0 ? 1 : -1);
    }
  };

  // Gestos de swipe lateral na tela inteira para passar de exercício (com trava anti-toques)
  const templateItems = workout.activeTemplate?.items || [];
  const canCycleExercises = !workout.isCardioOnlyMode && templateItems.length > 1;

  const handleStagePointerDown = (e: React.PointerEvent) => {
    if (!canCycleExercises || isEditingExercise || isEditingWorkout) return;
    const target = e.target as HTMLElement | null;
    if (target?.closest('input, textarea, select, [data-no-swipe="true"]')) {
      stageSwipeRef.current = null;
      return;
    }
    stageSwipeRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      lockedHorizontal: false,
    };
  };

  const handleStagePointerMove = (e: React.PointerEvent) => {
    const cur = stageSwipeRef.current;
    if (!cur) return;
    const dx = e.clientX - cur.startX;
    const dy = e.clientY - cur.startY;

    if (!cur.lockedHorizontal) {
      // Aborta silenciosamente se o gesto começou vertical (rolagem / arraste numérico)
      if (Math.abs(dy) > 14 && Math.abs(dy) >= Math.abs(dx)) {
        stageSwipeRef.current = null;
        if (stageDragX !== 0) setStageDragX(0);
        return;
      }
      if (Math.abs(dx) > 18 && Math.abs(dx) > Math.abs(dy) * 1.6) {
        cur.lockedHorizontal = true;
      }
    }

    if (cur.lockedHorizontal) {
      setStageDragX(Math.max(-44, Math.min(44, dx * 0.25)));
    }
  };

  const handleStagePointerUp = (e: React.PointerEvent) => {
    const cur = stageSwipeRef.current;
    stageSwipeRef.current = null;
    setStageDragX(0);
    if (!cur || !cur.lockedHorizontal) return;

    const dx = e.clientX - cur.startX;
    const dy = e.clientY - cur.startY;
    if (Math.abs(dx) > 54 && Math.abs(dx) > Math.abs(dy) * 1.8) {
      void handleCycleExercise(dx < 0 ? 1 : -1);
    }
  };

  const handleStagePointerCancel = () => {
    stageSwipeRef.current = null;
    setStageDragX(0);
  };

  // Ação Principal: Registrar Série (< 2ms no Dexie.js + Coreografia Completa)
  const handleRegisterSet = async (options?: RegisterSetOptions) => {
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(options?.forceExtraSet ? [22, 30, 22] : [12, 24, 10]);
    }

    const outcome = await workout.registerSet(options);
    if (!outcome) return;

    // 1. Eco flutuante + pulso de confirmação nos números
    setFloatingEcho({
      text: outcome.wasEdit
        ? `Editada · ${outcome.summary}`
        : outcome.createdExtraSet
        ? `Extra · ${outcome.summary}`
        : outcome.summary,
      key: Date.now(),
    });
    setMetricsConfirmKey((k) => k + 1);
    setTimeout(() => setFloatingEcho(null), 650);

    // 2. CTA morph + onda coral
    setCtaConfirmedLabel(
      outcome.wasEdit ? 'Atualizada' : outcome.createdExtraSet ? 'Série Extra' : 'Registrada'
    );
    setRippleKey((k) => k + 1);
    setTimeout(() => setCtaConfirmedLabel(null), 480);

    // 3. Pulso elástico na logo do caderno (topo esquerdo)
    setLogbookBounceKey((k) => k + 1);

    // 4. Destaque Hero na Pílula Série X -> X+1
    setHeroSetAnim({
      from: outcome.fromSetNumber,
      to: outcome.toSetNumber,
      key: Date.now(),
    });

    // 5. Pílula discreta Desfazer por 3.8s (apenas para novas séries)
    if (!outcome.wasEdit) {
      setShowUndoPill(true);
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
      undoTimerRef.current = setTimeout(() => setShowUndoPill(false), 3800);
    }

    // 6. Se concluiu todas as séries previstas/aprendidas do exercício -> Box Slide automático!
    if (outcome.nextTemplateItemIndex !== undefined) {
      const targetIdx = outcome.nextTemplateItemIndex;
      if (autoAdvanceTimerRef.current) clearTimeout(autoAdvanceTimerRef.current);
      autoAdvanceTimerRef.current = setTimeout(() => {
        void runExerciseBoxSlide(targetIdx, 'next');
      }, 430);
    }

    // 7. Se era a ÚLTIMA SÉRIE DO TREINO (ou Só Cardio concluído) -> Abre Quadro Comparativo!
    if (outcome.completedSessionId) {
      const completedSid = outcome.completedSessionId;
      if (comparisonTimerRef.current) clearTimeout(comparisonTimerRef.current);
      comparisonTimerRef.current = setTimeout(async () => {
        const { computeSessionComparison } = await import('../services/analyticsEngine');
        const report = await computeSessionComparison(completedSid);
        if (report) setComparisonReport(report);
      }, 460);
    }
  };

  const canHoldForExtraSet =
    workout.exerciseType !== 'cardio' &&
    !workout.editingSetLogId &&
    !workout.isSubSetContinuation &&
    workout.targetSets !== undefined &&
    workout.setNumber >= workout.targetSets;

  const handleCtaPointerDown = (e: React.PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    holdTriggeredRef.current = false;
    if (!canHoldForExtraSet) return;

    clearHoldTimers();
    const startTime = Date.now();

    holdIntervalRef.current = setInterval(() => {
      const elapsed = Date.now() - startTime;
      if (elapsed > 150) {
        setHoldProgress(Math.min(1, elapsed / HOLD_EXTRA_SET_MS));
      }
    }, 30);

    holdTimerRef.current = setTimeout(() => {
      holdTriggeredRef.current = true;
      clearHoldTimers();
      void handleRegisterSet({ forceExtraSet: true });
    }, HOLD_EXTRA_SET_MS);
  };

  const handleCtaPointerRelease = () => {
    clearHoldTimers();
  };

  const handleCtaClick = () => {
    if (holdTriggeredRef.current) {
      holdTriggeredRef.current = false;
      return;
    }
    void handleRegisterSet();
  };

  const handleSkipCurrentExercise = async () => {
    const outcome = await workout.skipCurrentExercise();
    if (!outcome) return;

    if (outcome.nextTemplateItemIndex !== undefined) {
      await runExerciseBoxSlide(outcome.nextTemplateItemIndex, 'next');
      return;
    }

    if (outcome.completedSessionId) {
      const { computeSessionComparison } = await import('../services/analyticsEngine');
      const report = await computeSessionComparison(outcome.completedSessionId);
      if (report) setComparisonReport(report);
    }
  };

  const handleUndo = async () => {
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    if (autoAdvanceTimerRef.current) clearTimeout(autoAdvanceTimerRef.current);
    if (comparisonTimerRef.current) clearTimeout(comparisonTimerRef.current);
    setShowUndoPill(false);
    setHeroSetAnim(null);
    await workout.undoLastSet();
  };

  const dateLabel = formatHeaderDatePT();
  const hasWorkoutDefined = workout.workoutName.trim().length > 0;
  const hasExerciseDefined = workout.exerciseName.trim().length > 0;
  const hasRoutineDefined = workout.templates.length > 0;
  const canCycleWorkouts = workoutSlots.length > 1;
  const isLastItemInWorkout =
    templateItems.length > 0 && workout.activeTemplateItemIndex >= templateItems.length - 1;
  const hasArmedNote = workout.setNotes.trim().length > 0;
  const currentTechObj = TECHNIQUE_OPTIONS.find((t) => t.id === workout.technique);
  const isExtraSetActive =
    workout.exerciseType !== 'cardio' &&
    !workout.editingSetLogId &&
    workout.targetSets !== undefined &&
    workout.setNumber > workout.targetSets;

  const streakCount = workout.streakSummary?.currentStreak ?? 0;
  const streakLit = Boolean(workout.streakSummary?.trainedToday);

  return (
    <>
      <div
        ref={stageContainerRef}
        className="relative grid grid-rows-[auto_1fr_auto] w-full h-full bg-[var(--nf-canvas)] text-[var(--nf-ink-strong)] px-5 pt-5 pb-6 select-none overflow-hidden transition-colors duration-200"
      >
        {/* 1. CABEÇALHO SUPERIOR + 2. SELETOR DE TREINO */}
        <div>
          <header className="grid grid-cols-[1fr_auto_1fr] items-center">
            {/* Esquerda: Logo Oficial -> Abre Dashboard de Relatórios, Histórico e Ajustes */}
            <div className="justify-self-start">
              <button
                type="button"
                onClick={() => {
                  setDashboardInitialTab('progress');
                  setIsDashboardOpen(true);
                }}
                aria-label="Abrir Relatórios, Histórico e Ajustes"
                className="relative w-12 h-12 rounded-[16px] bg-gradient-to-b from-[var(--nf-elev-from)] to-[var(--nf-elev-to)] shadow-[0_6px_16px_-4px_rgba(20,24,33,0.14),0_2px_4px_rgba(20,24,33,0.06)] ring-1 ring-[var(--nf-ring)] flex items-center justify-center p-1.5 active:scale-95 transition-transform cursor-pointer"
              >
                <span
                  key={logbookBounceKey}
                  className={`w-full h-full flex items-center justify-center ${
                    logbookBounceKey > 0 ? 'anim-logbook-bounce' : ''
                  }`}
                >
                  <NotrofiaEmblemIcon variant={resolvedTheme} className="w-full h-full" />
                </span>
                {workout.loggedCountToday > 0 && (
                  <span
                    key={`cnt-${workout.loggedCountToday}`}
                    className="anim-badge-pop absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#F24E1E] ring-2 ring-[var(--nf-canvas)] text-white font-numeric text-[10.5px] font-bold flex items-center justify-center shadow-xs"
                  >
                    {workout.loggedCountToday}
                  </span>
                )}
              </button>
            </div>

            {/* Centro: Data atual discreta */}
            <span className="justify-self-center font-display text-[14.5px] font-medium tracking-[-0.01em] text-[var(--nf-muted)]">
              {dateLabel}
            </span>

            {/* Direita: Importador no 1º uso -> Streak animada quando já existe rotina definida */}
            <div className="justify-self-end relative" data-tour="top-right-action">
              {!hasRoutineDefined ? (
                <button
                  type="button"
                  onClick={() => {
                    setImporterInitialTab('routine');
                    setIsImporterOpen(true);
                  }}
                  aria-label="Importar Planilha de Treino"
                  className="w-12 h-12 rounded-[16px] bg-gradient-to-b from-[var(--nf-elev-from)] to-[var(--nf-elev-to)] shadow-[0_6px_16px_-4px_rgba(20,24,33,0.14),0_2px_4px_rgba(20,24,33,0.06)] ring-1 ring-[var(--nf-ring)] flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
                >
                  <DocumentImportIcon variant={resolvedTheme} className="w-8 h-8" />
                </button>
              ) : (
                <div className="relative">
                  {workout.streakJustIgnited && (
                    <>
                      {[
                        { tx: '-18px', ty: '-14px' },
                        { tx: '18px', ty: '-14px' },
                        { tx: '-20px', ty: '12px' },
                        { tx: '20px', ty: '12px' },
                      ].map((sp, i) => (
                        <span
                          key={`streak-sp-${i}`}
                          style={
                            {
                              '--tx': sp.tx,
                              '--ty': sp.ty,
                            } as React.CSSProperties
                          }
                          className="anim-spark pointer-events-none absolute top-1/2 left-1/2 w-1.5 h-1.5 rounded-full bg-[#F24E1E]"
                        />
                      ))}
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowStreakPopover((prev) => !prev)}
                    aria-label="Sequência de treinos"
                    className={`relative h-12 min-w-[48px] px-3 rounded-[16px] bg-gradient-to-b from-[var(--nf-elev-from)] to-[var(--nf-elev-to)] shadow-[0_6px_16px_-4px_rgba(20,24,33,0.14),0_2px_4px_rgba(20,24,33,0.06)] ring-1 ring-[var(--nf-ring)] inline-flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer ${
                      workout.streakJustIgnited ? 'anim-streak-ignite' : ''
                    }`}
                  >
                    <Flame
                      className={`w-[18px] h-[18px] transition-colors ${
                        streakLit ? 'text-[#F24E1E]' : 'text-[var(--nf-muted)]'
                      }`}
                      fill={streakLit ? 'currentColor' : 'none'}
                      strokeWidth={2.2}
                    />
                    <span
                      className={`font-numeric text-[14.5px] font-bold leading-none ${
                        streakLit ? 'text-[#F24E1E]' : 'text-[var(--nf-ink)]'
                      }`}
                    >
                      {streakCount}
                    </span>
                  </button>
                </div>
              )}
            </div>
          </header>

          {/* Popover da Streak */}
          <StreakPopover
            isOpen={showStreakPopover}
            summary={workout.streakSummary}
            onClose={() => setShowStreakPopover(false)}
            onOpenCalendar={() => {
              setShowStreakPopover(false);
              setDashboardInitialTab('progress');
              setIsDashboardOpen(true);
            }}
            onOpenImporter={() => {
              setImporterInitialTab('routine');
              setIsImporterOpen(true);
            }}
            onOpenLibrary={() => {
              setShowStreakPopover(false);
              setIsLibraryOpen(true);
            }}
          />

          {/* 2. SELETOR DE TREINO (Arco Orbital Anti-horário + Opção Excepcional Só Cardio) */}
          <div
            onPointerDown={canCycleWorkouts && !isEditingWorkout ? handleHeaderSwipeStart : undefined}
            onPointerUp={
              canCycleWorkouts && !isEditingWorkout ? handleHeaderSwipeEnd : undefined
            }
            className="mt-6 flex items-center justify-center min-h-[38px] touch-pan-y"
          >
            <div
              data-tour="workout-selector"
              className="inline-flex items-center justify-center px-3 py-1"
            >
              {isEditingWorkout ? (
                <input
                  type="text"
                  value={workoutDraft}
                  onChange={(e) => setWorkoutDraft(e.target.value)}
                  onBlur={() => {
                    setIsEditingWorkout(false);
                    void workout.setWorkoutName(workoutDraft);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      setIsEditingWorkout(false);
                      void workout.setWorkoutName(workoutDraft);
                    }
                  }}
                  autoFocus
                  placeholder="Qual é o treino de hoje?"
                  className="w-60 text-center bg-transparent font-display text-[17px] font-semibold tracking-[-0.02em] text-[var(--nf-ink)] placeholder:italic placeholder:font-normal placeholder:text-[var(--nf-ink)]/35 focus:outline-none border-b border-[#F24E1E]/50 pb-0.5"
                />
              ) : !hasWorkoutDefined ? (
                <button
                  type="button"
                  onClick={() => {
                    setWorkoutDraft('');
                    setIsEditingWorkout(true);
                  }}
                  className="font-display italic text-[16.5px] font-medium tracking-[-0.01em] text-[var(--nf-ink)] opacity-35 hover:opacity-55 transition-opacity cursor-text"
                >
                  Qual é o treino de hoje?
                </button>
              ) : (
                <div className="inline-grid grid-cols-[28px_auto_28px] items-center justify-items-center gap-1">
                  <button
                    type="button"
                    disabled={!canCycleWorkouts}
                    onClick={() => void handleCycleWorkout(-1)}
                    aria-label="Treino anterior"
                    className={`w-7 h-7 rounded-full flex items-center justify-center transition-all z-10 ${
                      canCycleWorkouts
                        ? 'text-[var(--nf-muted)] hover:text-[#F24E1E] hover:bg-[var(--nf-ink)]/[0.04] active:scale-85 cursor-pointer'
                        : 'opacity-0 pointer-events-none'
                    }`}
                  >
                    <NavChevron direction="left" className="w-3.5 h-3.5" />
                  </button>

                  <div className="relative min-w-[116px] h-[32px] flex items-center justify-center overflow-visible">
                    {exitingWorkout && (
                      <span
                        key={`w-out-${exitingWorkout.key}`}
                        className={`orbit-pivot pointer-events-none absolute inset-0 flex items-center justify-center font-display text-[18px] font-bold tracking-[-0.025em] text-[var(--nf-ink)] whitespace-nowrap ${
                          exitingWorkout.dir === 'next'
                            ? 'anim-workout-out-ccw'
                            : 'anim-workout-out-cw'
                        }`}
                      >
                        {exitingWorkout.text}
                      </span>
                    )}
                    <button
                      key={`w-in-${enteringWorkout.key}`}
                      type="button"
                      onClick={() => {
                        if (workout.isCardioOnlyMode) return;
                        setWorkoutDraft(workout.workoutName);
                        setIsEditingWorkout(true);
                      }}
                      className={`orbit-pivot inline-flex items-center gap-1.5 font-display text-[18px] font-bold tracking-[-0.025em] px-2 whitespace-nowrap transition-opacity ${
                        workout.isCardioOnlyMode
                          ? 'text-[#F24E1E] cursor-default'
                          : 'text-[var(--nf-ink)] cursor-text hover:opacity-75'
                      } ${
                        enteringWorkout.key > 0
                          ? enteringWorkout.dir === 'next'
                            ? 'anim-workout-in-right'
                            : 'anim-workout-in-left'
                          : ''
                      }`}
                    >
                      {workout.isCardioOnlyMode && <Flame className="w-4 h-4 shrink-0" />}
                      <span>{workout.workoutName}</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={!canCycleWorkouts}
                    onClick={() => void handleCycleWorkout(1)}
                    aria-label="Próximo treino"
                    className={`w-7 h-7 rounded-full flex items-center justify-center transition-all z-10 ${
                      canCycleWorkouts
                        ? 'text-[var(--nf-muted)] hover:text-[#F24E1E] hover:bg-[var(--nf-ink)]/[0.04] active:scale-85 cursor-pointer'
                        : 'opacity-0 pointer-events-none'
                    }`}
                  >
                    <NavChevron direction="right" className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 3. PALCO CENTRAL — BOX SLIDE 3D + SWIPE LATERAL INTELIGENTE EM TODA A ÁREA */}
        <main
          onPointerDown={handleStagePointerDown}
          onPointerMove={handleStagePointerMove}
          onPointerUp={handleStagePointerUp}
          onPointerCancel={handleStagePointerCancel}
          className="box-stage relative flex flex-col items-center justify-center w-full -translate-y-2 overflow-visible touch-pan-y"
        >
          {/* Box Fantasma saindo durante o Box Slide */}
          {exitingBox && (
            <div
              key={`box-out-${exitingBox.key}`}
              className={`pointer-events-none absolute inset-x-1 py-5 px-2 rounded-3xl bg-[var(--nf-surface-glass)] shadow-[0_12px_32px_-8px_rgba(22,31,48,0.16)] ring-1 ring-[var(--nf-ring)] flex flex-col items-center justify-center ${
                exitingBox.dir === 'next' ? 'anim-box-out-left' : 'anim-box-out-right'
              }`}
            >
              <div className="mb-7 font-display text-[25px] font-bold tracking-[-0.035em] text-[var(--nf-ink)]">
                {exitingBox.name}
              </div>
              {exitingBox.type === 'cardio' ? (
                <div className="flex flex-col items-center opacity-60">
                  <span className="font-numeric text-[52px] leading-none font-semibold tracking-[-0.04em]">
                    {exitingBox.durationMin}
                  </span>
                  <span className="mt-4 font-display text-[17px] font-semibold">Minutos</span>
                </div>
              ) : (
                <div className="grid grid-cols-[1fr_28px_1fr] items-center w-full max-w-[290px] opacity-60">
                  <div className="flex flex-col items-center">
                    <span className="font-numeric text-[52px] leading-none font-semibold tracking-[-0.04em]">
                      {exitingBox.reps}
                    </span>
                    <span className="mt-4 font-display text-[17px] font-semibold">Reps</span>
                  </div>
                  <div className="flex items-center justify-center">
                    <MultiplyMark className="w-4 h-4" />
                  </div>
                  <div className="flex flex-col items-center">
                    <span className="font-numeric text-[52px] leading-none font-semibold tracking-[-0.04em]">
                      {exitingBox.unit === 'kg'
                        ? exitingBox.weight.toFixed(1).replace('.', ',')
                        : exitingBox.weight}
                    </span>
                    <span className="mt-4 font-display text-[17px] font-semibold">
                      {exitingBox.unit === 'kg' ? 'Kg' : 'Placas'}
                    </span>
                  </div>
                </div>
              )}
              <span className="mt-9 inline-flex items-center px-4 py-1 rounded-full bg-[var(--nf-pill)] text-[var(--nf-pill-text)] font-display text-[12.5px] font-semibold">
                Série {exitingBox.setNumber}
              </span>
            </div>
          )}

          {/* Box Ativo */}
          <div
            key={`box-in-${enteringBox.key}`}
            style={
              stageDragX !== 0
                ? { transform: `translateX(${stageDragX}px)`, transition: 'none' }
                : undefined
            }
            className={`relative w-full flex flex-col items-center justify-center py-4 px-1 rounded-3xl transition-colors duration-300 ${
              exitingBox
                ? 'bg-[var(--nf-surface-glass)] shadow-[0_12px_32px_-8px_rgba(22,31,48,0.16)] ring-1 ring-[var(--nf-ring)]'
                : 'bg-transparent'
            } ${
              enteringBox.key > 0
                ? enteringBox.dir === 'next'
                  ? 'anim-box-in-right'
                  : 'anim-box-in-left'
                : ''
            }`}
          >
            {/* Nome do Exercício + Autocomplete PT-BR + Micro-dots */}
            <div className="relative mb-6 flex flex-col items-center justify-center w-full z-30">
              <div
                data-tour="exercise-area"
                className="min-h-[40px] flex items-center justify-center w-full"
              >
                {isEditingExercise ? (
                  <div className="relative w-full flex justify-center">
                    <input
                      type="text"
                      value={exerciseDraft}
                      onChange={(e) => setExerciseDraft(e.target.value)}
                      onBlur={() => {
                        setTimeout(() => {
                          setIsEditingExercise(false);
                          void workout.commitFreeExerciseName(exerciseDraft);
                        }, 120);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          setIsEditingExercise(false);
                          void workout.commitFreeExerciseName(exerciseDraft);
                        }
                        if (e.key === 'Escape') {
                          setIsEditingExercise(false);
                        }
                      }}
                      autoFocus
                      placeholder="Digite o exercício"
                      className="w-full max-w-[280px] text-center bg-transparent font-display text-[25px] font-bold tracking-[-0.03em] text-[var(--nf-ink)] placeholder:font-semibold placeholder:text-[var(--nf-ink)]/35 focus:outline-none border-b border-[#F24E1E]/50 pb-0.5"
                    />
                    <ExerciseAutocompletePopover
                      results={searchResults}
                      query={exerciseDraft}
                      onSelect={(sug) => {
                        setIsEditingExercise(false);
                        setExerciseDraft(sug.name);
                        void workout.selectExerciseFromSuggestion(sug);
                      }}
                    />
                  </div>
                ) : !hasExerciseDefined ? (
                  <button
                    type="button"
                    onClick={() => {
                      setExerciseDraft('');
                      setIsEditingExercise(true);
                    }}
                    className="font-display text-[27px] font-semibold tracking-[-0.03em] text-[var(--nf-ink)] opacity-35 hover:opacity-55 transition-opacity cursor-text"
                  >
                    Digite o exercício
                  </button>
                ) : (
                  <div className="inline-grid grid-cols-[32px_auto_32px] items-center justify-items-center gap-1 max-w-full">
                    <button
                      type="button"
                      data-no-swipe="true"
                      disabled={!canCycleExercises}
                      onClick={() => void handleCycleExercise(-1)}
                      aria-label="Exercício anterior da fila"
                      className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${
                        canCycleExercises
                          ? 'text-[var(--nf-muted)] hover:text-[#F24E1E] hover:bg-[var(--nf-ink)]/[0.04] active:scale-85 cursor-pointer'
                          : 'opacity-0 pointer-events-none'
                      }`}
                    >
                      <NavChevron direction="left" className="w-[18px] h-[18px]" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setExerciseDraft(workout.exerciseName);
                        setIsEditingExercise(true);
                      }}
                      className={`font-display font-bold tracking-[-0.035em] text-[var(--nf-ink)] leading-[1.15] text-center cursor-text hover:opacity-80 transition-opacity max-w-[258px] line-clamp-2 ${
                        workout.exerciseName.length > 20 ? 'text-[20.5px]' : 'text-[25px]'
                      }`}
                    >
                      {workout.exerciseName}
                    </button>
                    <button
                      type="button"
                      data-no-swipe="true"
                      disabled={!canCycleExercises}
                      onClick={() => void handleCycleExercise(1)}
                      aria-label="Próximo exercício da fila"
                      className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${
                        canCycleExercises
                          ? 'text-[var(--nf-muted)] hover:text-[#F24E1E] hover:bg-[var(--nf-ink)]/[0.04] active:scale-85 cursor-pointer'
                          : 'opacity-0 pointer-events-none'
                      }`}
                    >
                      <NavChevron direction="right" className="w-[18px] h-[18px]" />
                    </button>
                  </div>
                )}
              </div>

              {/* Micro-dots discretos da fila de exercícios */}
              {canCycleExercises && (
                <div className="mt-2 flex items-center justify-center gap-1.5" data-no-swipe="true">
                  {templateItems.map((item, idx) => (
                    <button
                      key={`${item.userExerciseId}-${idx}`}
                      type="button"
                      aria-label={`Ir para ${item.exerciseName}`}
                      onClick={() => {
                        if (idx === workout.activeTemplateItemIndex) return;
                        void runExerciseBoxSlide(
                          idx,
                          idx > workout.activeTemplateItemIndex ? 'next' : 'prev'
                        );
                      }}
                      className={`h-[4px] rounded-full transition-all duration-300 cursor-pointer ${
                        idx === workout.activeTemplateItemIndex
                          ? 'w-4 bg-[#F24E1E]'
                          : 'w-[4px] bg-[var(--nf-ink)]/18 hover:bg-[var(--nf-ink)]/38'
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Eco flutuante da série registrada */}
            {floatingEcho && (
              <div
                key={floatingEcho.key}
                className="anim-echo-float pointer-events-none absolute top-[44%] left-1/2 z-20 px-3 py-1 rounded-full bg-[#F24E1E]/16 text-[#F24E1E] font-numeric text-xs font-bold tracking-tight whitespace-nowrap"
              >
                ✓ {floatingEcho.text}
              </div>
            )}

            {/* Seletor Central: Musculação (Reps × Kg/Placas) OU Cardio (Minutos + Barra) */}
            <div
              key={`mc-${metricsConfirmKey}`}
              data-tour="metrics-area"
              className={`w-full flex justify-center ${
                metricsConfirmKey > 0 ? 'anim-metrics-confirm' : ''
              }`}
            >
              {workout.exerciseType === 'cardio' ? (
                <MinimalCardioStage
                  durationMin={workout.durationMin}
                  distanceKm={workout.distanceKm}
                  intensity={workout.intensity}
                  isInheritedOpacity={workout.isWeightInherited}
                  onChangeDuration={workout.setDurationMin}
                  onChangeDistance={workout.setDistanceKm}
                  onChangeIntensity={workout.setIntensity}
                />
              ) : (
                <div className="grid grid-cols-[1fr_28px_1fr] items-start w-full max-w-[300px]">
                  <MinimalNumberColumn
                    label="Reps"
                    value={workout.reps}
                    isDecimal={false}
                    step={1}
                    isZeroPlaceholder={!workout.isRepsInherited && workout.reps === 0}
                    isInheritedOpacity={workout.isRepsInherited}
                    onChange={workout.setReps}
                  />

                  <div
                    className={`mt-[58px] flex items-center justify-center text-[var(--nf-ink)] transition-opacity duration-200 ${
                      workout.isRepsInherited && workout.isWeightInherited
                        ? 'opacity-50'
                        : 'opacity-85'
                    }`}
                  >
                    <MultiplyMark className="w-4 h-4" />
                  </div>

                  <MinimalNumberColumn
                    label={workout.weightUnit === 'kg' ? 'Kg' : 'Placas'}
                    value={workout.weight}
                    isDecimal={workout.weightUnit === 'kg'}
                    step={1}
                    isZeroPlaceholder={!workout.isWeightInherited && workout.weight === 0}
                    isInheritedOpacity={workout.isWeightInherited}
                    onChange={workout.setWeight}
                    onToggleUnit={() => void workout.toggleWeightUnit()}
                    extraKg={workout.extraKg}
                    onChangeExtraKg={workout.setExtraKg}
                  />
                </div>
              )}
            </div>

            {/* Pílula de Série Clicável (Volta 1 série por clique p/ edição + Destaque Hero X -> X+1) */}
            <div className="mt-9 relative flex flex-col items-center justify-center">
              {heroSetAnim && (
                <>
                  <span
                    key={`burst-${heroSetAnim.key}`}
                    className="anim-pill-burst pointer-events-none absolute inset-0 rounded-full border-2 border-[#F24E1E]"
                  />
                  {[
                    { tx: '-32px', ty: '-18px' },
                    { tx: '32px', ty: '-18px' },
                    { tx: '-34px', ty: '16px' },
                    { tx: '34px', ty: '16px' },
                  ].map((sp, i) => (
                    <span
                      key={`sp-${heroSetAnim.key}-${i}`}
                      style={
                        {
                          '--tx': sp.tx,
                          '--ty': sp.ty,
                        } as React.CSSProperties
                      }
                      className="anim-spark pointer-events-none absolute w-1.5 h-1.5 rounded-full bg-[#F24E1E]"
                    />
                  ))}
                </>
              )}

              <button
                type="button"
                data-tour="series-pill"
                data-no-swipe="true"
                key={heroSetAnim ? `pill-hero-${heroSetAnim.key}` : 'pill-idle'}
                onClick={() => {
                  if (workout.canStepBackSet) {
                    setHeroSetAnim(null);
                    void workout.stepBackToPreviousSet();
                  }
                }}
                title={
                  workout.canStepBackSet ? 'Toque para voltar 1 série e editar' : undefined
                }
                className={`relative inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full font-display text-[13px] font-semibold tracking-[0.01em] transition-all ${
                  workout.editingSetLogId
                    ? 'bg-[#F24E1E]/14 text-[#F24E1E] ring-1 ring-[#F24E1E]/40 active:scale-95 cursor-pointer'
                    : isExtraSetActive
                    ? 'bg-[var(--nf-ink)] text-[var(--nf-canvas)] active:scale-95 cursor-pointer'
                    : workout.canStepBackSet
                    ? 'bg-[var(--nf-pill)] text-[var(--nf-pill-text)] hover:bg-[var(--nf-pill-hover)] active:scale-95 cursor-pointer'
                    : 'bg-[var(--nf-pill)] text-[var(--nf-pill-text)] cursor-default'
                } ${heroSetAnim ? 'anim-pill-hero' : ''}`}
              >
                <span>
                  {workout.editingSetLogId
                    ? 'Editar Série'
                    : workout.exerciseType === 'cardio'
                    ? 'Cardio'
                    : 'Série'}
                </span>
                {workout.exerciseType !== 'cardio' && (
                  <span className="relative inline-flex items-center justify-center min-w-[12px] h-[18px] overflow-hidden font-numeric font-bold">
                    {heroSetAnim && heroSetAnim.from !== heroSetAnim.to && (
                      <span
                        key={`out-${heroSetAnim.key}`}
                        className="anim-digit-out absolute inset-0 flex items-center justify-center"
                      >
                        {heroSetAnim.from}
                      </span>
                    )}
                    <span
                      key={`in-${heroSetAnim?.key ?? 'idle'}`}
                      className={`flex items-center justify-center ${
                        heroSetAnim && heroSetAnim.from !== heroSetAnim.to ? 'anim-digit-in' : ''
                      }`}
                    >
                      {workout.setNumber}
                    </span>
                  </span>
                )}
                {workout.exerciseType !== 'cardio' && workout.targetSets && (
                  <span
                    className={`font-numeric text-[11.5px] ${
                      isExtraSetActive ? 'text-[#F24E1E]' : 'opacity-45'
                    }`}
                  >
                    /{workout.targetSets}
                  </span>
                )}
                {workout.exerciseType !== 'cardio' &&
                  workout.targetReps &&
                  !isExtraSetActive &&
                  !workout.isSubSetContinuation &&
                  workout.technique === 'normal' && (
                    <>
                      <span className="opacity-35">·</span>
                      <span className="font-numeric text-[11.5px] font-semibold opacity-75">
                        {/[a-zA-Z]/.test(workout.targetReps)
                          ? workout.targetReps
                          : `${workout.targetReps} reps`}
                      </span>
                    </>
                  )}
                {isExtraSetActive && (
                  <>
                    <span className="opacity-40">·</span>
                    <span className="text-[#F24E1E] text-[11.5px] font-bold">Extra</span>
                  </>
                )}
                {workout.isSubSetContinuation && (
                  <>
                    <span className="opacity-35">·</span>
                    <span className="text-[#F24E1E]">
                      {TECHNIQUE_PILL_LABELS[workout.continuationTechnique || 'drop']}
                    </span>
                  </>
                )}
                {!workout.isSubSetContinuation &&
                  workout.technique !== 'normal' &&
                  currentTechObj && (
                    <>
                      <span className="opacity-35">·</span>
                      <span className={heroSetAnim ? 'text-white' : 'text-[#F24E1E]'}>
                        {currentTechObj.label}
                      </span>
                    </>
                  )}
              </button>

              {hasArmedNote && (
                <button
                  type="button"
                  data-no-swipe="true"
                  onClick={() => {
                    setNotesDraft(workout.setNotes);
                    setIsNotesEditorOpen(true);
                  }}
                  className="mt-2 inline-flex items-center gap-1.5 max-w-[260px] text-[11.5px] font-medium text-[var(--nf-muted)] hover:text-[var(--nf-ink)] transition-colors cursor-pointer"
                >
                  <StickyNote className="w-3 h-3 text-[#F24E1E] shrink-0" />
                  <span className="truncate italic">&ldquo;{workout.setNotes.trim()}&rdquo;</span>
                </button>
              )}

              {workout.editingSetLogId ? (
                <button
                  type="button"
                  data-no-swipe="true"
                  onClick={() => void workout.cancelEditSet()}
                  className="mt-1.5 text-[11px] font-semibold text-[var(--nf-subtle)] hover:text-[var(--nf-ink)] transition-colors cursor-pointer"
                >
                  Cancelar edição
                </button>
              ) : workout.exerciseType === 'cardio' &&
                !workout.isCardioOnlyMode &&
                templateItems.length > 0 ? (
                <button
                  type="button"
                  data-no-swipe="true"
                  onClick={() => void handleSkipCurrentExercise()}
                  className="mt-2.5 inline-flex items-center gap-1.5 text-[12px] font-semibold text-[var(--nf-subtle)] hover:text-[#F24E1E] active:scale-95 transition-all cursor-pointer"
                >
                  <SkipForward className="w-3.5 h-3.5" />
                  <span>
                    {isLastItemInWorkout && workout.loggedCountToday > 0
                      ? 'Pular cardio e concluir'
                      : 'Pular cardio'}
                  </span>
                </button>
              ) : !workout.isCardioOnlyMode &&
                isLastItemInWorkout &&
                workout.setNumber === 1 &&
                workout.loggedCountToday > 0 ? (
                <button
                  type="button"
                  data-no-swipe="true"
                  onClick={() => void handleSkipCurrentExercise()}
                  className="mt-2 inline-flex items-center gap-1 text-[11.5px] font-semibold text-[var(--nf-subtle)] hover:text-[#F24E1E] active:scale-95 transition-all cursor-pointer"
                >
                  <SkipForward className="w-3 h-3" />
                  <span>Pular e concluir</span>
                </button>
              ) : null}

              {workout.templates.length === 0 && !workout.workoutName.trim() && (
                <button
                  type="button"
                  onClick={() => setIsLibraryOpen(true)}
                  className="mt-1 inline-flex items-center gap-1.5 text-[12px] font-bold text-[#F24E1E] hover:opacity-80 active:scale-95 transition-all cursor-pointer"
                >
                  <Dumbbell className="w-3.5 h-3.5" />
                  <span>Explorar biblioteca de treinos</span>
                </button>
              )}
            </div>
          </div>
        </main>

        {/* Pílula ultra-discreta de Desfazer após registrar série */}
        {showUndoPill && workout.lastUndo && (
          <div className="anim-undo-in absolute bottom-[86px] left-1/2 z-20 flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-[#161F30]/95 dark:bg-[#1E273B]/95 text-white text-xs shadow-lg ring-1 ring-white/10 whitespace-nowrap">
            <span className="opacity-85">
              Série {workout.lastUndo.setNumber} ({workout.lastUndo.summary})
            </span>
            <button
              type="button"
              onClick={() => void handleUndo()}
              className="font-bold text-[#FF7B50] hover:underline cursor-pointer"
            >
              Desfazer
            </button>
          </div>
        )}

        {/* 4. RODAPÉ (ZONA DO POLEGAR) */}
        <footer className="relative grid grid-cols-[1fr_auto_1fr] items-center pt-2">
          {showTechMenu && (
            <>
              <div className="fixed inset-0 z-20" onClick={() => setShowTechMenu(false)} />
              <div className="anim-popover absolute bottom-17 left-0 w-56 rounded-2xl bg-[var(--nf-surface)] shadow-[0_12px_30px_-6px_rgba(16,20,30,0.24)] ring-1 ring-[var(--nf-ring)] p-1.5 z-30">
                {workout.exerciseType !== 'cardio' && (
                  <>
                    <div className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[var(--nf-subtle)]">
                      Técnica da Série
                    </div>
                    {TECHNIQUE_OPTIONS.map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          workout.setTechnique(opt.id);
                          setShowTechMenu(false);
                        }}
                        className={`w-full text-left px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center justify-between cursor-pointer transition-colors ${
                          workout.technique === opt.id
                            ? 'bg-[#F24E1E]/12 text-[#F24E1E]'
                            : 'text-[var(--nf-ink)] hover:bg-[var(--nf-pill)]/60'
                        }`}
                      >
                        <span>{opt.label}</span>
                        {opt.retains && (
                          <span className="text-[10px] font-medium opacity-55">retém fila</span>
                        )}
                      </button>
                    ))}
                    <div className="my-1 border-t border-[var(--nf-hairline)]" />
                  </>
                )}

                <button
                  type="button"
                  onClick={() => {
                    setShowTechMenu(false);
                    setNotesDraft(workout.setNotes);
                    setIsNotesEditorOpen(true);
                  }}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-between cursor-pointer transition-colors ${
                    hasArmedNote
                      ? 'bg-[#F24E1E]/12 text-[#F24E1E]'
                      : 'text-[var(--nf-ink)] hover:bg-[var(--nf-pill)]/60'
                  }`}
                >
                  <span className="inline-flex items-center gap-2">
                    <StickyNote className="w-3.5 h-3.5" />
                    {hasArmedNote ? 'Editar observação' : 'Adicionar observação'}
                  </span>
                </button>
              </div>
            </>
          )}

          {/* Esquerda: Botão de Técnicas Avançadas & Observações */}
          <div className="justify-self-start flex items-center gap-2">
            <button
              type="button"
              data-tour="techniques-btn"
              onClick={() => setShowTechMenu((prev) => !prev)}
              aria-label="Técnicas de Intensidade"
              className="relative w-[54px] h-[54px] rounded-[18px] bg-gradient-to-b from-[var(--nf-elev-from)] to-[var(--nf-elev-to)] shadow-[0_6px_16px_-4px_rgba(20,24,33,0.14),0_2px_4px_rgba(20,24,33,0.06)] ring-1 ring-[var(--nf-ring)] flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
            >
              <AdvancedPlatesIcon variant={resolvedTheme} className="w-10 h-10" />
              {(workout.technique !== 'normal' || workout.isSubSetContinuation || hasArmedNote) && (
                <span
                  key={`tech-${workout.technique}-${workout.isSubSetContinuation}-${hasArmedNote}`}
                  className="anim-badge-pop absolute -top-1.5 -right-1.5 w-[18px] h-[18px] rounded-full bg-[#F24E1E] ring-2 ring-[var(--nf-canvas)] text-white flex items-center justify-center shadow-xs"
                >
                  <svg viewBox="0 0 12 12" className="w-2.5 h-2.5" fill="currentColor">
                    <path d="M7.2 1L2.8 6.5H6L4.8 11L9.2 5.5H6L7.2 1Z" />
                  </svg>
                </span>
              )}
            </button>
          </div>

          {/* Centro: Assinatura Notrofia */}
          <span className="justify-self-center font-display text-[15px] font-bold tracking-[-0.03em] text-[var(--nf-faint)] select-none">
            Notrofia
          </span>

          {/* Direita: Botão Primário Registrar Série (+ Segurar 2s na última série cria série extra) */}
          <div className="justify-self-end relative">
            {rippleKey > 0 && (
              <span
                key={`rip-${rippleKey}`}
                className="anim-cta-ripple pointer-events-none absolute inset-0 rounded-[13px] border-2 border-[#F24E1E]"
              />
            )}
            <button
              type="button"
              data-tour="register-cta"
              onPointerDown={handleCtaPointerDown}
              onPointerUp={handleCtaPointerRelease}
              onPointerLeave={handleCtaPointerRelease}
              onPointerCancel={handleCtaPointerRelease}
              onContextMenu={(e) => {
                if (canHoldForExtraSet) e.preventDefault();
              }}
              onClick={handleCtaClick}
              className={`relative overflow-hidden whitespace-nowrap min-w-[120px] px-3.5 py-2.5 rounded-[13px] text-white font-display font-semibold text-[13px] tracking-[-0.01em] active:scale-[0.94] transition-all duration-200 cursor-pointer flex items-center justify-center gap-1.5 select-none ${
                ctaConfirmedLabel
                  ? 'bg-[#161F30] dark:bg-[#232F4A] shadow-[0_8px_18px_-4px_rgba(22,31,48,0.35)]'
                  : 'bg-gradient-to-b from-[#F85A28] to-[#EB4615] hover:brightness-105 shadow-[0_8px_18px_-4px_rgba(242,78,30,0.42),inset_0_1px_0_rgba(255,255,255,0.22)]'
              }`}
            >
              {/* Barra de preenchimento orgânica ao segurar por 2s na última série */}
              {holdProgress > 0 && (
                <span
                  style={{ width: `${Math.round(holdProgress * 100)}%` }}
                  className="pointer-events-none absolute inset-y-0 left-0 bg-[#161F30]/65 transition-[width] duration-75"
                />
              )}

              <span className="relative z-10 inline-flex items-center gap-1.5">
                {ctaConfirmedLabel ? (
                  <>
                    <svg viewBox="0 0 16 16" fill="none" className="w-3.5 h-3.5 text-[#FF6B38]">
                      <path
                        d="M3.2 8.4L6.5 11.6L12.8 4.8"
                        stroke="currentColor"
                        strokeWidth="2.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                    <span>{ctaConfirmedLabel}</span>
                  </>
                ) : holdProgress > 0.08 && workout.targetSets ? (
                  <span>
                    + Série {workout.setNumber + 1}/{workout.targetSets}
                  </span>
                ) : workout.editingSetLogId ? (
                  <span>Atualizar Série</span>
                ) : workout.isSubSetContinuation ? (
                  <span>
                    {TECHNIQUE_CTA_LABELS[workout.continuationTechnique || 'drop']}
                  </span>
                ) : workout.exerciseType === 'cardio' ? (
                  <span>Registrar Cardio</span>
                ) : (
                  <span>Registrar Série</span>
                )}
              </span>
            </button>
          </div>
        </footer>

        {showOnboarding && (
          <Suspense fallback={null}>
            <OnboardingTour
              containerRef={stageContainerRef}
              hasRoutineDefined={hasRoutineDefined}
              onFinish={completeOnboarding}
              onOpenLibrary={() => {
                completeOnboarding();
                setIsLibraryOpen(true);
              }}
              onOpenImporter={() => {
                completeOnboarding();
                setImporterInitialTab('routine');
                setIsImporterOpen(true);
              }}
            />
          </Suspense>
        )}
      </div>

      {/* Mini-sheet Editorial de Observação da Série */}
      {isNotesEditorOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start pt-20 sm:items-center sm:pt-0 justify-center px-5 bg-[var(--nf-overlay)] backdrop-blur-[2px]"
          onClick={() => setIsNotesEditorOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="anim-popover w-full max-w-[360px] rounded-[28px] bg-[var(--nf-canvas)] text-[var(--nf-ink-strong)] shadow-2xl ring-1 ring-[var(--nf-ring)] p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-[#F24E1E]">
                  {workout.exerciseType === 'cardio' ? 'Cardio' : `Série ${workout.setNumber}`}
                </div>
                <h3 className="font-display text-[15.5px] font-bold text-[var(--nf-ink)]">
                  Observação da série
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsNotesEditorOpen(false)}
                aria-label="Fechar observação"
                className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--nf-muted)] hover:text-[var(--nf-ink)] cursor-pointer"
              >
                <X className="w-4 h-4 stroke-[2.4]" />
              </button>
            </div>

            <textarea
              value={notesDraft}
              onChange={(e) => setNotesDraft(e.target.value)}
              rows={3}
              autoFocus
              placeholder="Ex: isometria 2s no pico, myo-reps, pegada neutra, unilateral..."
              className="w-full resize-none bg-[var(--nf-input)] rounded-2xl p-3.5 text-[13.5px] leading-relaxed text-[var(--nf-ink)] placeholder:text-[var(--nf-ink)]/35 focus:outline-none focus:ring-2 focus:ring-[#F24E1E]/35"
            />

            <div className="flex items-center justify-between gap-2">
              {notesDraft.trim() || hasArmedNote ? (
                <button
                  type="button"
                  onClick={() => {
                    setNotesDraft('');
                    workout.setSetNotes('');
                    setIsNotesEditorOpen(false);
                  }}
                  className="px-3 py-2.5 text-xs font-semibold text-[var(--nf-subtle)] hover:text-red-500 cursor-pointer"
                >
                  Limpar
                </button>
              ) : (
                <div />
              )}

              <button
                type="button"
                onClick={() => {
                  workout.setSetNotes(notesDraft.trim());
                  setIsNotesEditorOpen(false);
                }}
                className="px-5 py-2.5 rounded-[13px] bg-gradient-to-b from-[#F85A28] to-[#EB4615] text-white font-display font-semibold text-[13px] shadow-[0_6px_14px_-4px_rgba(242,78,30,0.4)] active:scale-95 transition-all cursor-pointer"
              >
                Salvar observação
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Quadro Comparativo ao Concluir Última Série do Treino */}
      {comparisonReport && (
        <Suspense fallback={null}>
          <WorkoutComparisonSheet
            report={comparisonReport}
            onClose={() => setComparisonReport(null)}
            onOpenProgress={() => {
              setComparisonReport(null);
              setDashboardInitialTab('progress');
              setIsDashboardOpen(true);
            }}
          />
        </Suspense>
      )}

      {/* Modal Importador de Planilha & Histórico (DSL / XLSX / JSON / Prompt IA) */}
      {isImporterOpen && (
        <Suspense fallback={null}>
          <PlanImporterModal
            isOpen={isImporterOpen}
            initialTab={importerInitialTab}
            onClose={() => setIsImporterOpen(false)}
            onImported={workout.reloadFromDatabase}
            onOpenLibrary={() => {
              setIsImporterOpen(false);
              setIsLibraryOpen(true);
            }}
          />
        </Suspense>
      )}

      {/* Biblioteca de Treinos & Treinos Famosos */}
      {isLibraryOpen && (
        <Suspense fallback={null}>
          <WorkoutLibraryModal
            isOpen={isLibraryOpen}
            hasExistingRoutine={workout.templates.length > 0}
            onClose={() => setIsLibraryOpen(false)}
            onApplied={workout.reloadFromDatabase}
          />
        </Suspense>
      )}

      {/* Dashboard Completo: Relatórios + Histórico + Ajustes/Editor de Rotina */}
      {isDashboardOpen && (
        <Suspense fallback={null}>
          <LogsDashboardModal
            isOpen={isDashboardOpen}
            initialTab={dashboardInitialTab}
            onClose={() => setIsDashboardOpen(false)}
            onDataMutated={workout.reloadFromDatabase}
            onOpenImporter={(tab) => {
              setIsDashboardOpen(false);
              setImporterInitialTab(tab);
              setIsImporterOpen(true);
            }}
            onOpenLibrary={() => {
              setIsDashboardOpen(false);
              setIsLibraryOpen(true);
            }}
            onReplayOnboarding={() => {
              setIsDashboardOpen(false);
              setShowOnboarding(true);
            }}
          />
        </Suspense>
      )}
    </>
  );
};
