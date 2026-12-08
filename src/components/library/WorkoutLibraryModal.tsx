import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  Flame,
  Play,
  Plus,
  X,
} from 'lucide-react';
import type {
  PresetCategory,
  PresetPriorityTag,
  WorkoutPreset,
} from '../../data/workoutPresets';
import {
  adoptPresetAsRoutine,
  startPresetForTodayOnly,
} from '../../services/presetActivator';

interface WorkoutLibraryModalProps {
  isOpen: boolean;
  hasExistingRoutine: boolean;
  onClose: () => void;
  onApplied: () => Promise<void>;
}

const CATEGORY_TABS: { id: 'all' | PresetCategory; label: string }[] = [
  { id: 'all', label: 'Todos' },
  { id: 'essentials', label: 'Essenciais' },
  { id: 'glutes', label: 'Glúteos' },
  { id: 'legends', label: 'Lendas' },
  { id: 'rehab', label: 'Prehab' },
];

const PRIORITY_FILTERS: ('Todas' | PresetPriorityTag)[] = [
  'Todas',
  'Iniciante',
  'Hipertrofia',
  'Glúteos',
  'Alta Intensidade',
  'Só Hoje',
  'Prehab',
];

const WEEKDAY_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

export const WorkoutLibraryModal: React.FC<WorkoutLibraryModalProps> = ({
  isOpen,
  hasExistingRoutine,
  onClose,
  onApplied,
}) => {
  const [presets, setPresets] = useState<WorkoutPreset[]>([]);
  const [category, setCategory] = useState<'all' | PresetCategory>('all');
  const [priority, setPriority] = useState<'Todas' | PresetPriorityTag>('Todas');
  const [selectedPreset, setSelectedPreset] = useState<WorkoutPreset | null>(null);
  const [selectedDayIdx, setSelectedDayIdx] = useState<number>(0);
  const [showReplaceChoice, setShowReplaceChoice] = useState<boolean>(false);
  const [isApplying, setIsApplying] = useState<boolean>(false);

  // Carrega o catálogo de treinos sob demanda (0 KB no carregamento inicial do app)
  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    import('../../data/workoutPresets').then((mod) => {
      if (active) setPresets(mod.WORKOUT_PRESETS);
    });
    return () => {
      active = false;
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      setSelectedPreset(null);
      setSelectedDayIdx(0);
      setShowReplaceChoice(false);
    }
  }, [isOpen]);

  const filteredPresets = useMemo(() => {
    return presets.filter((p) => {
      if (category !== 'all' && p.category !== category) return false;
      if (priority !== 'Todas' && !p.priorities.includes(priority)) return false;
      return true;
    });
  }, [presets, category, priority]);

  if (!isOpen) return null;

  const handleSelectPreset = (preset: WorkoutPreset) => {
    setSelectedPreset(preset);
    setSelectedDayIdx(0);
    setShowReplaceChoice(false);
  };

  const handleAdopt = async (mode: 'replace' | 'append') => {
    if (!selectedPreset || isApplying) return;
    setIsApplying(true);
    try {
      await adoptPresetAsRoutine(selectedPreset, { mode });
      await onApplied();
      onClose();
    } finally {
      setIsApplying(false);
    }
  };

  const handleStartTodayOnly = async () => {
    if (!selectedPreset || isApplying) return;
    setIsApplying(true);
    try {
      await startPresetForTodayOnly(selectedPreset, selectedDayIdx);
      await onApplied();
      onClose();
    } finally {
      setIsApplying(false);
    }
  };

  const previewDay = selectedPreset
    ? selectedPreset.workouts[selectedDayIdx] || selectedPreset.workouts[0]
    : null;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[var(--nf-overlay)] backdrop-blur-[2px]">
      <div className="anim-popover w-full sm:max-w-[410px] h-[94dvh] sm:h-[750px] sm:rounded-[38px] rounded-t-[32px] bg-[var(--nf-canvas)] text-[var(--nf-ink)] shadow-2xl flex flex-col overflow-hidden ring-1 ring-[var(--nf-ring)]">
        {/* Header Editorial */}
        <div className="flex items-center justify-between px-6 pt-5 pb-3 border-b border-[var(--nf-hairline)]">
          {selectedPreset ? (
            <button
              type="button"
              onClick={() => {
                setSelectedPreset(null);
                setShowReplaceChoice(false);
              }}
              className="inline-flex items-center gap-1.5 text-[13px] font-bold text-[var(--nf-muted)] hover:text-[var(--nf-ink)] transition-colors cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4 stroke-[2.3]" />
              <span>Biblioteca</span>
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <Dumbbell className="w-4 h-4 text-[#F24E1E] stroke-[2.2]" />
              <h2 className="font-display text-[17px] font-bold tracking-[-0.02em] text-[var(--nf-ink)]">
                Biblioteca de Treinos
              </h2>
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar biblioteca"
            className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--nf-muted)] hover:text-[var(--nf-ink)] hover:bg-[var(--nf-pill)] active:scale-95 transition-all cursor-pointer"
          >
            <X className="w-4 h-4 stroke-[2.4]" />
          </button>
        </div>

        {/* ================================================================
            VIEW 1: LISTA CURADA COM FILTROS & BANNERS
        ================================================================ */}
        {!selectedPreset && (
          <>
            {/* Abas de Categoria */}
            <div className="px-6 flex items-center gap-5 border-b border-[var(--nf-hairline)] overflow-x-auto no-scrollbar">
              {CATEGORY_TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setCategory(tab.id)}
                  className={`relative py-2.5 font-display text-[13px] font-bold whitespace-nowrap transition-colors cursor-pointer ${
                    category === tab.id
                      ? 'text-[var(--nf-ink)]'
                      : 'text-[var(--nf-muted)] hover:text-[var(--nf-ink)]'
                  }`}
                >
                  {tab.label}
                  {category === tab.id && (
                    <span className="absolute bottom-0 inset-x-0 h-[2px] rounded-full bg-[#F24E1E]" />
                  )}
                </button>
              ))}
            </div>

            {/* Chips de Prioridade / Foco */}
            <div className="px-6 py-2.5 flex items-center gap-1.5 overflow-x-auto no-scrollbar border-b border-[var(--nf-hairline)]">
              {PRIORITY_FILTERS.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setPriority(tag)}
                  className={`px-2.5 py-1 rounded-full text-[11px] font-bold whitespace-nowrap transition-colors cursor-pointer ${
                    priority === tag
                      ? 'bg-[var(--nf-ink)] text-[var(--nf-canvas)]'
                      : 'bg-[var(--nf-pill)] text-[var(--nf-muted)] hover:text-[var(--nf-ink)]'
                  }`}
                >
                  {tag}
                </button>
              ))}
            </div>

            {/* Lista Editorial */}
            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
              {presets.length === 0 ? (
                <div className="py-12 text-center text-xs text-[var(--nf-muted)]">
                  Carregando biblioteca...
                </div>
              ) : filteredPresets.length === 0 ? (
                <div className="py-12 text-center text-xs text-[var(--nf-muted)]">
                  Nenhum treino encontrado para este filtro.
                </div>
              ) : (
                filteredPresets.map((preset) =>
                  preset.bannerUrl ? (
                    /* Card com Banner Editorial Comprimido */
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleSelectPreset(preset)}
                      className="w-full text-left rounded-2xl overflow-hidden ring-1 ring-[var(--nf-ring)] bg-[var(--nf-surface)] group active:scale-[0.99] transition-transform cursor-pointer"
                    >
                      <div className="relative h-32 w-full bg-[#111622] overflow-hidden">
                        <img
                          src={preset.bannerUrl}
                          alt={preset.title}
                          loading="lazy"
                          decoding="async"
                          className="w-full h-full object-cover opacity-90 group-hover:scale-[1.03] transition-transform duration-300"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#0D111A]/95 via-[#0D111A]/40 to-transparent" />

                        <div className="absolute top-2.5 left-3 flex items-center gap-1.5">
                          <span className="px-2 py-0.5 rounded-full bg-[#F24E1E] text-white text-[10px] font-bold tracking-wide">
                            {preset.frequencyLabel}
                          </span>
                          <span className="px-2 py-0.5 rounded-full bg-black/50 text-white/90 text-[10px] font-semibold backdrop-blur-xs">
                            {preset.difficulty}
                          </span>
                        </div>

                        <div className="absolute bottom-2.5 left-3.5 right-3 flex items-end justify-between gap-2">
                          <div className="min-w-0">
                            <div className="font-display text-[15.5px] font-bold text-white leading-tight truncate">
                              {preset.title}
                            </div>
                            <div className="text-[11px] text-white/75 truncate mt-0.5">
                              {preset.subtitle}
                            </div>
                          </div>
                          <ChevronRight className="w-4 h-4 text-white/80 shrink-0" />
                        </div>
                      </div>
                    </button>
                  ) : (
                    /* Linha Editorial Minimalista (sem banner fotográfico) */
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleSelectPreset(preset)}
                      className="w-full text-left py-3.5 pl-3.5 pr-1 border-l-2 border-[#F24E1E]/80 border-b border-b-[var(--nf-hairline)] flex items-center justify-between gap-3 group hover:border-l-[#F24E1E] transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-display text-[15px] font-bold text-[var(--nf-ink)] group-hover:text-[#F24E1E] transition-colors truncate">
                            {preset.title}
                          </span>
                        </div>
                        <div className="text-[11.5px] text-[var(--nf-muted)] truncate mt-0.5">
                          {preset.subtitle}
                        </div>
                        <div className="flex items-center gap-2 mt-1.5 text-[10.5px] font-bold text-[var(--nf-subtle)]">
                          <span className="text-[#F24E1E]">{preset.frequencyLabel}</span>
                          <span>·</span>
                          <span>{preset.difficulty}</span>
                          <span>·</span>
                          <span>
                            {preset.workouts.length}{' '}
                            {preset.workouts.length === 1 ? 'treino' : 'treinos'}
                          </span>
                        </div>
                      </div>
                      <ChevronRight className="w-4 h-4 text-[var(--nf-muted)] group-hover:translate-x-0.5 transition-transform shrink-0" />
                    </button>
                  )
                )
              )}
            </div>
          </>
        )}

        {/* ================================================================
            VIEW 2: DETALHE DO TREINO + ADOTAR OU FAZER SÓ HOJE
        ================================================================ */}
        {selectedPreset && previewDay && (
          <>
            <div className="flex-1 overflow-y-auto">
              {/* Hero Banner ou Cabeçalho Tipográfico */}
              {selectedPreset.bannerUrl ? (
                <div className="relative h-40 w-full bg-[#111622] overflow-hidden">
                  <img
                    src={selectedPreset.bannerUrl}
                    alt={selectedPreset.title}
                    className="w-full h-full object-cover opacity-90"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0D111A] via-[#0D111A]/40 to-transparent" />
                  <div className="absolute bottom-3.5 left-6 right-6">
                    <div className="flex items-center gap-1.5 mb-1">
                      <span className="px-2 py-0.5 rounded-full bg-[#F24E1E] text-white text-[10px] font-bold">
                        {selectedPreset.frequencyLabel}
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-white/15 text-white text-[10px] font-semibold backdrop-blur-xs">
                        {selectedPreset.difficulty}
                      </span>
                    </div>
                    <h3 className="font-display text-[20px] font-bold text-white leading-tight">
                      {selectedPreset.title}
                    </h3>
                    <p className="text-[11.5px] text-white/75 mt-0.5">
                      {selectedPreset.subtitle}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="px-6 pt-5 pb-4 border-b border-[var(--nf-hairline)]">
                  <div className="flex items-center gap-2 mb-1.5">
                    <span className="px-2 py-0.5 rounded-full bg-[#F24E1E]/14 text-[#F24E1E] text-[10.5px] font-bold">
                      {selectedPreset.frequencyLabel}
                    </span>
                    <span className="text-[11px] font-semibold text-[var(--nf-muted)]">
                      {selectedPreset.difficulty}
                    </span>
                  </div>
                  <h3 className="font-display text-[20px] font-bold text-[var(--nf-ink)] leading-tight">
                    {selectedPreset.title}
                  </h3>
                  <p className="text-[12px] text-[var(--nf-muted)] mt-0.5">
                    {selectedPreset.subtitle}
                  </p>
                </div>
              )}

              <div className="px-6 py-4 space-y-4">
                <p className="text-[12.5px] leading-relaxed text-[var(--nf-muted)]">
                  {selectedPreset.philosophy}
                </p>

                {selectedPreset.warning && (
                  <div className="flex items-start gap-2.5 pl-3 py-2 border-l-2 border-[#F24E1E] bg-[#F24E1E]/[0.06] rounded-r-xl pr-3">
                    <AlertTriangle className="w-4 h-4 text-[#F24E1E] shrink-0 mt-0.5" />
                    <p className="text-[11.5px] text-[var(--nf-ink)] leading-snug">
                      {selectedPreset.warning}
                    </p>
                  </div>
                )}

                {/* Seletor de Dias quando há múltiplos treinos no split */}
                {selectedPreset.workouts.length > 1 && (
                  <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-1">
                    {selectedPreset.workouts.map((day, idx) => (
                      <button
                        key={day.name}
                        type="button"
                        onClick={() => setSelectedDayIdx(idx)}
                        className={`px-3 py-1.5 rounded-full text-[11.5px] font-bold whitespace-nowrap transition-colors cursor-pointer ${
                          selectedDayIdx === idx
                            ? 'bg-[var(--nf-ink)] text-[var(--nf-canvas)]'
                            : 'bg-[var(--nf-pill)] text-[var(--nf-muted)] hover:text-[var(--nf-ink)]'
                        }`}
                      >
                        {day.name}
                      </button>
                    ))}
                  </div>
                )}

                {/* Cabeçalho do Dia Selecionado */}
                <div className="flex items-baseline justify-between pt-1">
                  <span className="text-[11px] font-bold uppercase tracking-[0.09em] text-[var(--nf-subtle)]">
                    {previewDay.name}
                  </span>
                  {previewDay.assignedDaysOfWeek.length > 0 && (
                    <span className="text-[11px] font-semibold text-[var(--nf-muted)]">
                      {previewDay.assignedDaysOfWeek.map((d) => WEEKDAY_SHORT[d]).join(' · ')}
                    </span>
                  )}
                </div>

                {/* Lista de Exercícios */}
                <div className="divide-y divide-[var(--nf-hairline)]">
                  {previewDay.exercises.map((ex, i) => (
                    <div
                      key={`${ex.name}-${i}`}
                      className="py-2.5 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-[13.5px] font-semibold text-[var(--nf-ink)] truncate">
                          {ex.name}
                        </div>
                        {ex.weightUnit === 'plates' && (
                          <span className="text-[10.5px] font-semibold text-[var(--nf-muted)]">
                            em placas
                          </span>
                        )}
                      </div>
                      <div className="shrink-0 text-right font-numeric">
                        <span className="text-[13px] font-bold text-[#F24E1E]">
                          {ex.targetSets}×
                        </span>
                        {ex.repHint && (
                          <span className="text-[11.5px] text-[var(--nf-muted)] ml-1.5">
                            {ex.repHint}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Footer de Ações */}
            <div className="px-6 py-4 border-t border-[var(--nf-hairline)] bg-[var(--nf-canvas)] space-y-2">
              {selectedPreset.isSingleSession ? (
                <>
                  <button
                    type="button"
                    disabled={isApplying}
                    onClick={() => void handleStartTodayOnly()}
                    className="w-full py-3.5 rounded-[16px] bg-gradient-to-b from-[#F85A28] to-[#EB4615] text-white font-display font-semibold text-[14px] shadow-[0_10px_22px_-6px_rgba(242,78,30,0.45)] inline-flex items-center justify-center gap-2 active:scale-[0.99] transition-all cursor-pointer disabled:opacity-60"
                  >
                    <Flame className="w-4 h-4 fill-current" />
                    <span>Fazer só hoje (não altera rotina)</span>
                  </button>
                  <button
                    type="button"
                    disabled={isApplying}
                    onClick={() => void handleAdopt('append')}
                    className="w-full py-2.5 rounded-[14px] bg-[var(--nf-pill)] hover:bg-[var(--nf-pill-hover)] text-[var(--nf-ink)] font-display font-bold text-[12.5px] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Adicionar à minha rotina</span>
                  </button>
                </>
              ) : showReplaceChoice ? (
                <div className="space-y-2">
                  <div className="text-[11.5px] font-semibold text-[var(--nf-muted)] text-center">
                    Você já possui treinos configurados. Como deseja aplicar?
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={isApplying}
                      onClick={() => void handleAdopt('replace')}
                      className="py-3 rounded-[14px] bg-gradient-to-b from-[#F85A28] to-[#EB4615] text-white font-display font-bold text-[12.5px] cursor-pointer disabled:opacity-60"
                    >
                      Substituir rotina
                    </button>
                    <button
                      type="button"
                      disabled={isApplying}
                      onClick={() => void handleAdopt('append')}
                      className="py-3 rounded-[14px] bg-[var(--nf-ink)] text-[var(--nf-canvas)] font-display font-bold text-[12.5px] cursor-pointer disabled:opacity-60"
                    >
                      Adicionar aos atuais
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setShowReplaceChoice(false)}
                    className="w-full py-1.5 text-[11.5px] font-semibold text-[var(--nf-muted)] hover:text-[var(--nf-ink)] cursor-pointer"
                  >
                    Cancelar
                  </button>
                </div>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={isApplying}
                    onClick={() => {
                      if (hasExistingRoutine) {
                        setShowReplaceChoice(true);
                      } else {
                        void handleAdopt('replace');
                      }
                    }}
                    className="w-full py-3.5 rounded-[16px] bg-gradient-to-b from-[#F85A28] to-[#EB4615] text-white font-display font-semibold text-[14px] shadow-[0_10px_22px_-6px_rgba(242,78,30,0.45)] inline-flex items-center justify-center gap-2 active:scale-[0.99] transition-all cursor-pointer disabled:opacity-60"
                  >
                    <Dumbbell className="w-4 h-4" />
                    <span>Adotar como minha rotina</span>
                  </button>
                  <button
                    type="button"
                    disabled={isApplying}
                    onClick={() => void handleStartTodayOnly()}
                    className="w-full py-2.5 rounded-[14px] bg-[var(--nf-pill)] hover:bg-[var(--nf-pill-hover)] text-[var(--nf-ink)] font-display font-bold text-[12.5px] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Testar “{previewDay.name}” só hoje</span>
                  </button>
                </>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
