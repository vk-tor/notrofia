import React, { useState, useEffect, useRef } from 'react';
import { StickyNote, SkipForward, X } from 'lucide-react';
import {
  DocumentImportIcon,
  AdvancedPlatesIcon,
  NavChevron,
  MultiplyMark,
} from './NotrofiaIcons';
import { MinimalNumberColumn } from './MinimalNumberColumn';
import { MinimalCardioStage } from './MinimalCardioStage';
import { ExerciseAutocompletePopover } from './ExerciseAutocompletePopover';
import { useActiveWorkout, type RegisterSetOptions } from '../hooks/useActiveWorkout';
import { useExerciseSearch } from '../hooks/useExerciseSearch';
import { PlanImporterModal } from './importer/PlanImporterModal';
import { LogsDashboardModal } from './analytics/LogsDashboardModal';
import { WorkoutComparisonSheet } from './WorkoutComparisonSheet';
import {
  computeSessionComparison,
  type SessionComparisonReport,
} from '../services/analyticsEngine';
import type { ExerciseType, SetTechnique, WeightUnit } from '../types/models';
import { formatHeaderDatePT } from '../utils/text';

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

export const WorkoutLoggerScreen: React.FC = () => {
  const workout = useActiveWorkout();

  // Modais (Canto Superior Esquerdo e Direito + Quadro Comparativo ao finalizar treino)
  const [isImporterOpen, setIsImporterOpen] = useState(false);
  const [isDashboardOpen, setIsDashboardOpen] = useState(false);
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

  // Animações Coreografadas (Design System Seção 7)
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

  const swipeStartX = useRef<number | null>(null);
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

  // Troca de Treino em Arco Orbital Anti-horário (Relógio)
  const handleCycleWorkout = async (step: -1 | 1) => {
    if (workout.templates.length <= 1) return;
    const dir: 'next' | 'prev' = step > 0 ? 'next' : 'prev';
    const key = Date.now();
    const currentIdx = workout.activeTemplate
      ? workout.templates.findIndex((t) => t.id === workout.activeTemplate!.id)
      : 0;
    const nextIdx = (currentIdx + step + workout.templates.length) % workout.templates.length;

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

    await workout.selectTemplateByIndex(nextIdx);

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

  const handleSwipeStart = (e: React.PointerEvent) => {
    swipeStartX.current = e.clientX;
  };

  const handleSwipeEnd = (e: React.PointerEvent, onCycle: (step: -1 | 1) => void) => {
    if (swipeStartX.current === null) return;
    const dx = e.clientX - swipeStartX.current;
    swipeStartX.current = null;
    if (Math.abs(dx) > 36) {
      onCycle(dx < 0 ? 1 : -1);
    }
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

    // 7. Se era a ÚLTIMA SÉRIE DO TREINO -> Abre Quadro Comparativo com a sessão anterior!
    if (outcome.completedSessionId) {
      const completedSid = outcome.completedSessionId;
      if (comparisonTimerRef.current) clearTimeout(comparisonTimerRef.current);
      comparisonTimerRef.current = setTimeout(async () => {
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
  const canCycleWorkouts = workout.templates.length > 1;
  const templateItems = workout.activeTemplate?.items || [];
  const canCycleExercises = templateItems.length > 1;
  const isLastItemInWorkout =
    templateItems.length > 0 && workout.activeTemplateItemIndex >= templateItems.length - 1;
  const hasArmedNote = workout.setNotes.trim().length > 0;
  const currentTechObj = TECHNIQUE_OPTIONS.find((t) => t.id === workout.technique);
  const isExtraSetActive =
    workout.exerciseType !== 'cardio' &&
    !workout.editingSetLogId &&
    workout.targetSets !== undefined &&
    workout.setNumber > workout.targetSets;

  return (
    <>
      <div className="relative grid grid-rows-[auto_1fr_auto] w-full h-full bg-[#FAF9F5] text-[#161B26] px-5 pt-5 pb-6 select-none overflow-hidden">
        {/* 1. CABEÇALHO SUPERIOR + 2. SELETOR DE TREINO */}
        <div>
          <header className="grid grid-cols-[48px_1fr_48px] items-center">
            {/* Esquerda: Logo Oficial Finalista A -> Abre Dashboard de Logs, Gráficos e Heatmap */}
            <button
              type="button"
              onClick={() => setIsDashboardOpen(true)}
              aria-label="Abrir Logs, Gráficos e Configurações"
              className="relative w-12 h-12 rounded-full bg-gradient-to-b from-white to-[#F3F1EB] shadow-[0_6px_16px_-4px_rgba(20,24,33,0.12),0_2px_4px_rgba(20,24,33,0.04)] ring-1 ring-black/[0.06] flex items-center justify-center p-1.5 active:scale-95 transition-transform cursor-pointer"
            >
              <img
                key={logbookBounceKey}
                src="/logo.svg"
                alt="Notrofia"
                className={`w-full h-full object-contain ${
                  logbookBounceKey > 0 ? 'anim-logbook-bounce' : ''
                }`}
              />
              {workout.loggedCountToday > 0 && (
                <span
                  key={`cnt-${workout.loggedCountToday}`}
                  className="anim-badge-pop absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-[#F24E1E] ring-2 ring-[#FAF9F5] text-white font-numeric text-[10.5px] font-bold flex items-center justify-center shadow-xs"
                >
                  {workout.loggedCountToday}
                </span>
              )}
            </button>

            {/* Centro: Data atual discreta */}
            <span className="justify-self-center font-display text-[14.5px] font-medium tracking-[-0.01em] text-[#2B303B]">
              {dateLabel}
            </span>

            {/* Direita: Prancheta Editorial -> Abre Importador de Planilha DSL */}
            <button
              type="button"
              onClick={() => setIsImporterOpen(true)}
              aria-label="Importar Planilha de Treino"
              className="w-12 h-12 rounded-full bg-gradient-to-b from-white to-[#F3F1EB] shadow-[0_6px_16px_-4px_rgba(20,24,33,0.12),0_2px_4px_rgba(20,24,33,0.04)] ring-1 ring-black/[0.06] flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
            >
              <DocumentImportIcon className="w-8 h-8" />
            </button>
          </header>

          {/* 2. SELETOR DE TREINO (Arco Orbital Anti-horário + Edição ao Toque) */}
          <div
            onPointerDown={canCycleWorkouts && !isEditingWorkout ? handleSwipeStart : undefined}
            onPointerUp={
              canCycleWorkouts && !isEditingWorkout
                ? (e) => handleSwipeEnd(e, (s) => void handleCycleWorkout(s))
                : undefined
            }
            className="mt-6 flex items-center justify-center min-h-[38px] touch-pan-y"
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
                className="w-60 text-center bg-transparent font-display text-[17px] font-semibold tracking-[-0.02em] text-[#161B26] placeholder:italic placeholder:font-normal placeholder:text-[#161B26]/35 focus:outline-none border-b border-[#F24E1E]/50 pb-0.5"
              />
            ) : !hasWorkoutDefined ? (
              <button
                type="button"
                onClick={() => {
                  setWorkoutDraft('');
                  setIsEditingWorkout(true);
                }}
                className="font-display italic text-[16.5px] font-medium tracking-[-0.01em] text-[#161B26] opacity-35 hover:opacity-55 transition-opacity cursor-text"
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
                      ? 'text-[#161B26]/55 hover:text-[#F24E1E] hover:bg-black/[0.03] active:scale-85 cursor-pointer'
                      : 'opacity-0 pointer-events-none'
                  }`}
                >
                  <NavChevron direction="left" className="w-3.5 h-3.5" />
                </button>

                <div className="relative min-w-[110px] h-[32px] flex items-center justify-center overflow-visible">
                  {exitingWorkout && (
                    <span
                      key={`w-out-${exitingWorkout.key}`}
                      className={`orbit-pivot pointer-events-none absolute inset-0 flex items-center justify-center font-display text-[18px] font-bold tracking-[-0.025em] text-[#161B26] whitespace-nowrap ${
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
                      setWorkoutDraft(workout.workoutName);
                      setIsEditingWorkout(true);
                    }}
                    className={`orbit-pivot font-display text-[18px] font-bold tracking-[-0.025em] text-[#161B26] cursor-text hover:opacity-75 transition-opacity px-2 whitespace-nowrap ${
                      enteringWorkout.key > 0
                        ? enteringWorkout.dir === 'next'
                          ? 'anim-workout-in-right'
                          : 'anim-workout-in-left'
                        : ''
                    }`}
                  >
                    {workout.workoutName}
                  </button>
                </div>

                <button
                  type="button"
                  disabled={!canCycleWorkouts}
                  onClick={() => void handleCycleWorkout(1)}
                  aria-label="Próximo treino"
                  className={`w-7 h-7 rounded-full flex items-center justify-center transition-all z-10 ${
                    canCycleWorkouts
                      ? 'text-[#161B26]/55 hover:text-[#F24E1E] hover:bg-black/[0.03] active:scale-85 cursor-pointer'
                      : 'opacity-0 pointer-events-none'
                  }`}
                >
                  <NavChevron direction="right" className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* 3. PALCO CENTRAL — BOX SLIDE 3D ENTRE EXERCÍCIOS + REPS × CARGA / CARDIO + SÉRIE */}
        <main className="box-stage relative flex flex-col items-center justify-center w-full -translate-y-2 overflow-visible">
          {/* Box Fantasma saindo durante o Box Slide */}
          {exitingBox && (
            <div
              key={`box-out-${exitingBox.key}`}
              className={`pointer-events-none absolute inset-x-1 py-5 px-2 rounded-3xl bg-white/75 shadow-[0_12px_32px_-8px_rgba(22,31,48,0.10)] ring-1 ring-black/[0.04] flex flex-col items-center justify-center ${
                exitingBox.dir === 'next' ? 'anim-box-out-left' : 'anim-box-out-right'
              }`}
            >
              <div className="mb-7 font-display text-[25px] font-bold tracking-[-0.035em] text-[#141822]">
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
              <span className="mt-9 inline-flex items-center px-4 py-1 rounded-full bg-[#ECEAE4] text-[#282D37] font-display text-[12.5px] font-semibold">
                Série {exitingBox.setNumber}
              </span>
            </div>
          )}

          {/* Box Ativo */}
          <div
            key={`box-in-${enteringBox.key}`}
            className={`relative w-full flex flex-col items-center justify-center py-4 px-1 rounded-3xl transition-colors duration-300 ${
              exitingBox
                ? 'bg-white/75 shadow-[0_12px_32px_-8px_rgba(22,31,48,0.10)] ring-1 ring-black/[0.04]'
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
            <div
              onPointerDown={canCycleExercises && !isEditingExercise ? handleSwipeStart : undefined}
              onPointerUp={
                canCycleExercises && !isEditingExercise
                  ? (e) => handleSwipeEnd(e, (s) => void handleCycleExercise(s))
                  : undefined
              }
              className="relative mb-6 flex flex-col items-center justify-center w-full touch-pan-y z-30"
            >
              <div className="min-h-[40px] flex items-center justify-center w-full">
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
                      className="w-full max-w-[280px] text-center bg-transparent font-display text-[25px] font-bold tracking-[-0.03em] text-[#161B26] placeholder:font-semibold placeholder:text-[#161B26]/35 focus:outline-none border-b border-[#F24E1E]/50 pb-0.5"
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
                    className="font-display text-[27px] font-semibold tracking-[-0.03em] text-[#161B26] opacity-35 hover:opacity-55 transition-opacity cursor-text"
                  >
                    Digite o exercício
                  </button>
                ) : (
                  <div className="inline-grid grid-cols-[32px_auto_32px] items-center justify-items-center gap-1 max-w-full">
                    <button
                      type="button"
                      disabled={!canCycleExercises}
                      onClick={() => void handleCycleExercise(-1)}
                      aria-label="Exercício anterior da fila"
                      className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${
                        canCycleExercises
                          ? 'text-[#161B26]/50 hover:text-[#F24E1E] hover:bg-black/[0.03] active:scale-85 cursor-pointer'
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
                      className={`font-display font-bold tracking-[-0.035em] text-[#141822] leading-[1.15] text-center cursor-text hover:opacity-80 transition-opacity max-w-[258px] line-clamp-2 ${
                        workout.exerciseName.length > 20 ? 'text-[20.5px]' : 'text-[25px]'
                      }`}
                    >
                      {workout.exerciseName}
                    </button>
                    <button
                      type="button"
                      disabled={!canCycleExercises}
                      onClick={() => void handleCycleExercise(1)}
                      aria-label="Próximo exercício da fila"
                      className={`w-8 h-8 rounded-full flex items-center justify-center transition-all ${
                        canCycleExercises
                          ? 'text-[#161B26]/50 hover:text-[#F24E1E] hover:bg-black/[0.03] active:scale-85 cursor-pointer'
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
                <div className="mt-2 flex items-center justify-center gap-1.5">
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
                          : 'w-[4px] bg-[#161B26]/15 hover:bg-[#161B26]/35'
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
                className="anim-echo-float pointer-events-none absolute top-[44%] left-1/2 z-20 px-3 py-1 rounded-full bg-[#F24E1E]/14 text-[#F24E1E] font-numeric text-xs font-bold tracking-tight whitespace-nowrap"
              >
                ✓ {floatingEcho.text}
              </div>
            )}

            {/* Seletor Central: Musculação (Reps × Kg/Placas) OU Cardio (Minutos + Barra) */}
            <div
              key={`mc-${metricsConfirmKey}`}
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
                    className={`mt-[58px] flex items-center justify-center text-[#1D2129] transition-opacity duration-200 ${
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
                key={heroSetAnim ? `pill-hero-${heroSetAnim.key}` : 'pill-idle'}
                onClick={() => {
                  if (workout.canStepBackSet) {
                    setHeroSetAnim(null);
                    void workout.stepBackToPreviousSet();
                  }
                }}
                title={
                  workout.canStepBackSet
                    ? 'Toque para voltar 1 série e editar'
                    : undefined
                }
                className={`relative inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full font-display text-[13px] font-semibold tracking-[0.01em] transition-all ${
                  workout.editingSetLogId
                    ? 'bg-[#F24E1E]/12 text-[#F24E1E] ring-1 ring-[#F24E1E]/35 active:scale-95 cursor-pointer'
                    : isExtraSetActive
                    ? 'bg-[#161F30] text-white active:scale-95 cursor-pointer'
                    : workout.canStepBackSet
                    ? 'bg-[#ECEAE4] text-[#282D37] hover:bg-[#E4E1D9] active:scale-95 cursor-pointer'
                    : 'bg-[#ECEAE4] text-[#282D37] cursor-default'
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
                      isExtraSetActive ? 'text-[#FF855E]' : 'opacity-45'
                    }`}
                  >
                    /{workout.targetSets}
                  </span>
                )}
                {isExtraSetActive && (
                  <>
                    <span className="opacity-40">·</span>
                    <span className="text-[#FF855E] text-[11.5px] font-bold">Extra</span>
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
                  onClick={() => {
                    setNotesDraft(workout.setNotes);
                    setIsNotesEditorOpen(true);
                  }}
                  className="mt-2 inline-flex items-center gap-1.5 max-w-[260px] text-[11.5px] font-medium text-[#5A5E66] hover:text-[#161F30] transition-colors cursor-pointer"
                >
                  <StickyNote className="w-3 h-3 text-[#F24E1E] shrink-0" />
                  <span className="truncate italic">&ldquo;{workout.setNotes.trim()}&rdquo;</span>
                </button>
              )}

              {workout.editingSetLogId ? (
                <button
                  type="button"
                  onClick={() => void workout.cancelEditSet()}
                  className="mt-1.5 text-[11px] font-semibold text-[#8A8E96] hover:text-[#161F30] transition-colors cursor-pointer"
                >
                  Cancelar edição
                </button>
              ) : workout.exerciseType === 'cardio' && templateItems.length > 0 ? (
                <button
                  type="button"
                  onClick={() => void handleSkipCurrentExercise()}
                  className="mt-2.5 inline-flex items-center gap-1.5 text-[12px] font-semibold text-[#8A8E96] hover:text-[#F24E1E] active:scale-95 transition-all cursor-pointer"
                >
                  <SkipForward className="w-3.5 h-3.5" />
                  <span>
                    {isLastItemInWorkout && workout.loggedCountToday > 0
                      ? 'Pular cardio e concluir'
                      : 'Pular cardio'}
                  </span>
                </button>
              ) : isLastItemInWorkout &&
                workout.setNumber === 1 &&
                workout.loggedCountToday > 0 ? (
                <button
                  type="button"
                  onClick={() => void handleSkipCurrentExercise()}
                  className="mt-2 inline-flex items-center gap-1 text-[11.5px] font-semibold text-[#9A9DA6] hover:text-[#F24E1E] active:scale-95 transition-all cursor-pointer"
                >
                  <SkipForward className="w-3 h-3" />
                  <span>Pular e concluir</span>
                </button>
              ) : null}
            </div>
          </div>
        </main>

        {/* Pílula ultra-discreta de Desfazer após registrar série (Sem cronômetro!) */}
        {showUndoPill && workout.lastUndo && (
          <div className="anim-undo-in absolute bottom-[86px] left-1/2 z-20 flex items-center gap-2.5 px-3.5 py-1.5 rounded-full bg-[#161F30]/92 text-white text-xs shadow-lg whitespace-nowrap">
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
              <div className="anim-popover absolute bottom-17 left-0 w-56 rounded-2xl bg-white shadow-[0_12px_30px_-6px_rgba(16,20,30,0.16)] ring-1 ring-black/[0.06] p-1.5 z-30">
                {workout.exerciseType !== 'cardio' && (
                  <>
                    <div className="px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-neutral-400">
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
                            ? 'bg-[#F24E1E]/10 text-[#F24E1E]'
                            : 'text-[#1E222A] hover:bg-neutral-100'
                        }`}
                      >
                        <span>{opt.label}</span>
                        {opt.retains && (
                          <span className="text-[10px] font-medium opacity-55">retém fila</span>
                        )}
                      </button>
                    ))}
                    <div className="my-1 border-t border-black/[0.06]" />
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
                      ? 'bg-[#F24E1E]/10 text-[#F24E1E]'
                      : 'text-[#161F30] hover:bg-neutral-100'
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
              onClick={() => setShowTechMenu((prev) => !prev)}
              aria-label="Técnicas de Intensidade"
              className="relative w-[54px] h-[54px] rounded-[18px] bg-gradient-to-b from-white to-[#F2EFE8] shadow-[0_6px_16px_-4px_rgba(20,24,33,0.12),0_2px_4px_rgba(20,24,33,0.04)] ring-1 ring-black/[0.06] flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
            >
              <AdvancedPlatesIcon className="w-10 h-10" />
              {(workout.technique !== 'normal' || workout.isSubSetContinuation || hasArmedNote) && (
                <span
                  key={`tech-${workout.technique}-${workout.isSubSetContinuation}-${hasArmedNote}`}
                  className="anim-badge-pop absolute -top-1.5 -right-1.5 w-[18px] h-[18px] rounded-full bg-[#F24E1E] ring-2 ring-[#FAF9F5] text-white flex items-center justify-center shadow-xs"
                >
                  <svg viewBox="0 0 12 12" className="w-2.5 h-2.5" fill="currentColor">
                    <path d="M7.2 1L2.8 6.5H6L4.8 11L9.2 5.5H6L7.2 1Z" />
                  </svg>
                </span>
              )}
            </button>
          </div>

          {/* Centro: Assinatura Notrofia */}
          <span className="justify-self-center font-display text-[15px] font-bold tracking-[-0.03em] text-[#B3B0A8] select-none">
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
                  ? 'bg-[#161F30] shadow-[0_8px_18px_-4px_rgba(22,31,48,0.35)]'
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
      </div>

      {/* Mini-sheet Editorial de Observação da Série (posicionado acima do teclado no iPhone) */}
      {isNotesEditorOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start pt-20 sm:items-center sm:pt-0 justify-center px-5 bg-[#161F30]/35 backdrop-blur-[2px]"
          onClick={() => setIsNotesEditorOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="anim-popover w-full max-w-[360px] rounded-[28px] bg-[#FAF9F5] text-[#161B26] shadow-2xl ring-1 ring-black/[0.06] p-5 space-y-4"
          >
            <div className="flex items-center justify-between">
              <div>
                <div className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-[#F24E1E]">
                  {workout.exerciseType === 'cardio'
                    ? 'Cardio'
                    : `Série ${workout.setNumber}`}
                </div>
                <h3 className="font-display text-[15.5px] font-bold text-[#161F30]">
                  Observação da série
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setIsNotesEditorOpen(false)}
                aria-label="Fechar observação"
                className="w-8 h-8 rounded-full flex items-center justify-center text-[#161F30]/60 hover:text-[#161F30] cursor-pointer"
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
              className="w-full resize-none bg-[#F1EFE9] rounded-2xl p-3.5 text-[13.5px] leading-relaxed text-[#161F30] placeholder:text-[#161F30]/35 focus:outline-none focus:ring-2 focus:ring-[#F24E1E]/35"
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
                  className="px-3 py-2.5 text-xs font-semibold text-[#8A8E96] hover:text-red-600 cursor-pointer"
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
      <WorkoutComparisonSheet
        report={comparisonReport}
        onClose={() => setComparisonReport(null)}
        onOpenProgress={() => {
          setComparisonReport(null);
          setIsDashboardOpen(true);
        }}
      />

      {/* Modal Importador de Planilha & Histórico (DSL / XLSX / JSON / Prompt IA) */}
      <PlanImporterModal
        isOpen={isImporterOpen}
        onClose={() => setIsImporterOpen(false)}
        onImported={workout.reloadFromDatabase}
      />

      {/* Dashboard Completo: Progresso + Histórico + Ajustes/Editor de Rotina */}
      <LogsDashboardModal
        isOpen={isDashboardOpen}
        onClose={() => setIsDashboardOpen(false)}
        onDataMutated={workout.reloadFromDatabase}
      />
    </>
  );
};
