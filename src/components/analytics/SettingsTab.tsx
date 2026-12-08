import React, { useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Dumbbell,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { db } from '../../db/database';
import { useTheme } from '../../hooks/useTheme';
import { useExerciseSearch } from '../../hooks/useExerciseSearch';
import {
  clearAllUserData,
  importBackupFromJson,
  seedRealisticDemoHistory,
  triggerDownloadBackup,
} from '../../services/backupService';
import { getOrCreateUserExercise } from '../../services/workoutScheduler';
import type {
  ScheduleMode,
  ThemePreference,
  UserExercise,
  WeightUnit,
  WorkoutTemplate,
  WorkoutTemplateItem,
} from '../../types/models';
import { generateId, normalizeText } from '../../utils/text';

interface SettingsTabProps {
  scheduleMode: ScheduleMode;
  templates: WorkoutTemplate[];
  plateExercises: UserExercise[];
  onDataMutated: () => Promise<void>;
  onOpenImporter: (tab: 'routine' | 'history') => void;
  onOpenLibrary?: () => void;
  onReplayOnboarding?: () => void;
}

type SettingsSection = 'menu' | 'routine' | 'plates' | 'data';

const WEEKDAY_LETTERS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

const THEME_OPTIONS: { id: ThemePreference; label: string }[] = [
  { id: 'light', label: 'Claro' },
  { id: 'dark', label: 'Escuro' },
  { id: 'system', label: 'Sistema' },
];

interface TemplateEditorProps {
  template: WorkoutTemplate;
  scheduleMode: ScheduleMode;
  onChanged: () => Promise<void>;
  onDeleted: () => Promise<void>;
}

const InlineTemplateEditor: React.FC<TemplateEditorProps> = ({
  template,
  scheduleMode,
  onChanged,
  onDeleted,
}) => {
  const [nameDraft, setNameDraft] = useState(template.name);
  const [newExName, setNewExName] = useState('');
  const [newExSets, setNewExSets] = useState(3);
  const [showSuggestions, setShowSuggestions] = useState(false);

  const searchResults = useExerciseSearch(newExName, showSuggestions);

  const saveWorkoutName = async () => {
    const clean = nameDraft.trim() || template.name;
    setNameDraft(clean);
    if (clean === template.name) return;
    await db.workoutTemplates.update(template.id, {
      name: clean,
      normalizedName: normalizeText(clean),
      updatedAt: Date.now(),
    });
    await onChanged();
  };

  const toggleWeekday = async (dayIdx: number) => {
    const current = new Set(template.assignedDaysOfWeek || []);
    if (current.has(dayIdx)) current.delete(dayIdx);
    else current.add(dayIdx);
    await db.workoutTemplates.update(template.id, {
      assignedDaysOfWeek: Array.from(current).sort((a, b) => a - b),
      updatedAt: Date.now(),
    });
    await onChanged();
  };

  const updateItem = async (idx: number, patch: Partial<WorkoutTemplateItem>) => {
    const nextItems = template.items.map((it, i) => (i === idx ? { ...it, ...patch } : it));
    await db.workoutTemplates.update(template.id, {
      items: nextItems,
      updatedAt: Date.now(),
    });

    const target = nextItems[idx];
    if (target) {
      if (patch.exerciseName) {
        await db.userExercises.update(target.userExerciseId, {
          customName: patch.exerciseName,
          normalizedName: normalizeText(patch.exerciseName),
          updatedAt: Date.now(),
        });
      }
      if (patch.weightUnit) {
        await db.userExercises.update(target.userExerciseId, {
          weightUnit: patch.weightUnit,
          updatedAt: Date.now(),
        });
      }
    }
    await onChanged();
  };

  const removeItem = async (idx: number) => {
    const nextItems = template.items
      .filter((_, i) => i !== idx)
      .map((it, i) => ({ ...it, order: i }));
    await db.workoutTemplates.update(template.id, {
      items: nextItems,
      updatedAt: Date.now(),
    });
    await onChanged();
  };

  const handleAddExercise = async (
    customTitle?: string,
    opts?: { catalogExerciseId?: string; type?: 'strength' | 'cardio'; weightUnit?: WeightUnit }
  ) => {
    const clean = (customTitle ?? newExName).trim();
    if (!clean) return;

    const norm = normalizeText(clean);
    const isCardio =
      opts?.type === 'cardio' ||
      ['esteira', 'bicicleta', 'bike', 'escada', 'eliptico', 'corrida', 'cardio'].some((k) =>
        norm.includes(k)
      );

    const userEx = await getOrCreateUserExercise(clean, {
      catalogExerciseId: opts?.catalogExerciseId,
      type: isCardio ? 'cardio' : 'strength',
      weightUnit: opts?.weightUnit,
    });

    const newItem: WorkoutTemplateItem = {
      userExerciseId: userEx.id,
      exerciseName: userEx.customName,
      targetSets: isCardio ? 1 : Math.max(1, newExSets),
      type: userEx.type,
      weightUnit: userEx.weightUnit,
      targetDurationMin: isCardio ? 20 : undefined,
      order: template.items.length,
    };

    await db.workoutTemplates.update(template.id, {
      items: [...template.items, newItem],
      updatedAt: Date.now(),
    });

    setNewExName('');
    setNewExSets(3);
    setShowSuggestions(false);
    await onChanged();
  };

  return (
    <div className="pb-4 pt-1 space-y-4">
      {/* Nome do Treino + Excluir Treino */}
      <div className="flex items-center justify-between gap-3">
        <input
          type="text"
          value={nameDraft}
          onChange={(e) => setNameDraft(e.target.value)}
          onBlur={() => void saveWorkoutName()}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void saveWorkoutName();
          }}
          aria-label="Nome do treino"
          className="flex-1 bg-transparent font-display text-[14px] font-bold text-[var(--nf-ink)] border-b border-[var(--nf-hairline)] focus:border-[#F24E1E] focus:outline-none pb-1"
        />
        <button
          type="button"
          onClick={async () => {
            await db.workoutTemplates.delete(template.id);
            await onDeleted();
          }}
          title="Remover treino inteiro"
          className="text-[11px] font-semibold text-[var(--nf-muted)] hover:text-red-500 inline-flex items-center gap-1 cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Excluir
        </button>
      </div>

      {/* Dias da Semana (visível em modo Dia da Semana) */}
      {scheduleMode === 'auto-weekly' && (
        <div className="flex items-center justify-between gap-1">
          {WEEKDAY_LETTERS.map((letter, idx) => {
            const active = (template.assignedDaysOfWeek || []).includes(idx);
            return (
              <button
                key={idx}
                type="button"
                onClick={() => void toggleWeekday(idx)}
                className={`w-8 h-7 rounded-lg font-display text-[11px] font-bold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[var(--nf-ink)] text-[var(--nf-canvas)]'
                    : 'bg-[var(--nf-pill)] text-[var(--nf-muted)] hover:text-[var(--nf-ink)]'
                }`}
              >
                {letter}
              </button>
            );
          })}
        </div>
      )}

      {/* Lista Editável de Exercícios */}
      <div className="divide-y divide-[var(--nf-hairline)]">
        {template.items.map((item, idx) => (
          <div key={`${item.userExerciseId}-${idx}`} className="py-2 flex items-center gap-2">
            <input
              type="text"
              defaultValue={item.exerciseName}
              onBlur={(e) => {
                const val = e.target.value.trim();
                if (val && val !== item.exerciseName) {
                  void updateItem(idx, { exerciseName: val });
                } else {
                  e.target.value = item.exerciseName;
                }
              }}
              aria-label={`Nome do exercício ${idx + 1}`}
              className="flex-1 min-w-0 bg-transparent text-[12.5px] font-medium text-[var(--nf-ink)] focus:outline-none focus:border-b focus:border-[#F24E1E]"
            />

            {/* Alternar Unidade (Kg / Pl) */}
            {item.type !== 'cardio' && (
              <button
                type="button"
                onClick={() =>
                  void updateItem(idx, {
                    weightUnit: item.weightUnit === 'plates' ? 'kg' : 'plates',
                  })
                }
                className="text-[10.5px] font-bold uppercase text-[var(--nf-muted)] hover:text-[#F24E1E] px-1 cursor-pointer shrink-0"
                title="Alternar Kg / Placas"
              >
                {item.weightUnit === 'plates' ? 'pl' : 'kg'}
              </button>
            )}

            {/* Stepper de Séries */}
            {item.type === 'cardio' ? (
              <span className="font-numeric text-[11.5px] font-bold text-[var(--nf-muted)] shrink-0">
                {item.targetDurationMin || 20}m
              </span>
            ) : (
              <div className="inline-flex items-center gap-1.5 shrink-0">
                <input
                  type="text"
                  defaultValue={item.targetReps || ''}
                  onBlur={(e) => {
                    const val = e.target.value.trim();
                    if (val !== (item.targetReps || '')) {
                      void updateItem(idx, { targetReps: val || undefined });
                    }
                  }}
                  placeholder="reps"
                  aria-label={`Repetições de referência de ${item.exerciseName}`}
                  className="w-14 text-center font-numeric text-[11px] font-semibold text-[var(--nf-muted)] bg-[var(--nf-pill)]/60 rounded-lg py-1 px-1 placeholder:text-[var(--nf-faint)] focus:outline-none focus:ring-1 focus:ring-[#F24E1E]/40"
                />
                <div className="inline-flex items-center gap-1 font-numeric text-[12px] font-bold text-[var(--nf-ink)]">
                  <button
                    type="button"
                    aria-label="Diminuir séries"
                    onClick={() =>
                      void updateItem(idx, { targetSets: Math.max(1, (item.targetSets || 3) - 1) })
                    }
                    className="w-5 h-5 rounded-full bg-[var(--nf-pill)] flex items-center justify-center hover:bg-[var(--nf-pill-hover)] cursor-pointer"
                  >
                    −
                  </button>
                  <span className="w-5 text-center">{item.targetSets || 3}</span>
                  <button
                    type="button"
                    aria-label="Aumentar séries"
                    onClick={() =>
                      void updateItem(idx, { targetSets: Math.min(20, (item.targetSets || 3) + 1) })
                    }
                    className="w-5 h-5 rounded-full bg-[var(--nf-pill)] flex items-center justify-center hover:bg-[var(--nf-pill-hover)] cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={() => void removeItem(idx)}
              aria-label={`Remover ${item.exerciseName}`}
              className="p-1 text-[var(--nf-faint)] hover:text-red-500 transition-colors cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>

      {/* Adicionar Novo Exercício (com Autocomplete PT-BR) */}
      <div className="relative pt-1">
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={newExName}
            onFocus={() => setShowSuggestions(true)}
            onBlur={() => setTimeout(() => setShowSuggestions(false), 140)}
            onChange={(e) => {
              setNewExName(e.target.value);
              setShowSuggestions(true);
            }}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void handleAddExercise();
              }
            }}
            placeholder="Adicionar exercício..."
            className="flex-1 min-w-0 bg-[var(--nf-input)] rounded-xl px-3 py-2 text-[12.5px] text-[var(--nf-ink)] placeholder:text-[var(--nf-muted)] focus:outline-none focus:ring-2 focus:ring-[#F24E1E]/30"
          />

          <div className="inline-flex items-center gap-1 font-numeric text-[11.5px] font-bold text-[var(--nf-ink)] shrink-0">
            <button
              type="button"
              onClick={() => setNewExSets((s) => Math.max(1, s - 1))}
              className="w-6 h-6 rounded-full bg-[var(--nf-pill)] flex items-center justify-center cursor-pointer"
            >
              −
            </button>
            <span className="w-6 text-center">{newExSets}×</span>
            <button
              type="button"
              onClick={() => setNewExSets((s) => Math.min(20, s + 1))}
              className="w-6 h-6 rounded-full bg-[var(--nf-pill)] flex items-center justify-center cursor-pointer"
            >
              +
            </button>
          </div>

          <button
            type="button"
            disabled={!newExName.trim()}
            onClick={() => void handleAddExercise()}
            aria-label="Confirmar novo exercício"
            className="w-8 h-8 rounded-xl bg-[#F24E1E] disabled:opacity-30 text-white flex items-center justify-center active:scale-95 transition-transform cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>

        {showSuggestions && newExName.trim().length > 0 && searchResults.length > 0 && (
          <div className="absolute left-0 right-0 top-full mt-1 z-30 rounded-2xl bg-[var(--nf-surface)] shadow-lg ring-1 ring-[var(--nf-ring)] py-1 max-h-44 overflow-y-auto">
            {searchResults.slice(0, 5).map((sug) => (
              <button
                key={sug.key}
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  void handleAddExercise(sug.name, {
                    catalogExerciseId: sug.catalogExerciseId,
                    type: sug.type,
                    weightUnit: sug.weightUnit,
                  });
                }}
                className="w-full px-3 py-1.5 text-left text-xs font-semibold text-[var(--nf-ink)] hover:bg-[var(--nf-pill)] flex items-center justify-between cursor-pointer"
              >
                <span className="truncate">{sug.name}</span>
                {sug.muscleLabel && (
                  <span className="text-[10px] text-[var(--nf-muted)] ml-2 shrink-0">
                    {sug.muscleLabel}
                  </span>
                )}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export const SettingsTab: React.FC<SettingsTabProps> = ({
  scheduleMode,
  templates,
  plateExercises,
  onDataMutated,
  onOpenImporter,
  onOpenLibrary,
  onReplayOnboarding,
}) => {
  const { preference: themePreference, setThemePreference } = useTheme();
  const [activeSection, setActiveSection] = useState<SettingsSection>('menu');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [expandedTemplateId, setExpandedTemplateId] = useState<string | null>(null);
  const [showTestEnv, setShowTestEnv] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);
  const importInputRef = useRef<HTMLInputElement>(null);

  const flash = (msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(null), 2600);
  };

  const handleModeChange = async (mode: ScheduleMode) => {
    await db.userSettings.update('default', { scheduleMode: mode });
    await onDataMutated();
    flash(mode === 'cyclic' ? 'Modo Cíclico ativado' : 'Modo Dia da Semana ativado');
  };

  const handleCreateTemplate = async () => {
    const nextLetter = String.fromCharCode(65 + (templates.length % 26));
    const newTpl: WorkoutTemplate = {
      id: generateId(),
      name: `Treino ${nextLetter}`,
      normalizedName: normalizeText(`Treino ${nextLetter}`),
      source: 'imported',
      assignedDaysOfWeek: [],
      cycleOrder: templates.length,
      items: [],
      updatedAt: Date.now(),
    };
    await db.workoutTemplates.put(newTpl);
    await onDataMutated();
    setExpandedTemplateId(newTpl.id);
  };

  const handleUpdateKgPerPlate = async (exId: string, val: number) => {
    await db.userExercises.update(exId, { kgPerPlate: Math.max(1, val), updatedAt: Date.now() });
    await onDataMutated();
  };

  const handleRestoreBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      try {
        if (typeof reader.result === 'string') {
          const res = await importBackupFromJson(reader.result);
          await onDataMutated();
          flash(`Restaurado (${res.sessionsCount} sessões · ${res.setsCount} séries)`);
        }
      } catch {
        flash('Arquivo de backup inválido.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const renderBackHeader = (title: string, rightSlot?: React.ReactNode) => (
    <div className="py-4 flex items-center justify-between gap-2">
      <button
        type="button"
        onClick={() => {
          setConfirmClear(false);
          setActiveSection('menu');
        }}
        className="inline-flex items-center gap-1.5 text-[12.5px] font-bold text-[var(--nf-muted)] hover:text-[var(--nf-ink)] transition-colors cursor-pointer"
      >
        <ChevronLeft className="w-4 h-4 stroke-[2.3]" />
        <span>{title}</span>
      </button>
      {rightSlot}
    </div>
  );

  return (
    <div className="divide-y divide-[var(--nf-hairline)]">
      {statusMsg && (
        <div className="py-3 text-xs font-bold text-[#F24E1E] text-center">{statusMsg}</div>
      )}

      {/* MENU RAIZ EDITORIAL */}
      {activeSection === 'menu' && (
        <>
          {/* 1. Aparência (Claro / Escuro / Sistema) */}
          <section className="py-5 flex items-center justify-between gap-3">
            <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--nf-muted)]">
              Aparência
            </span>
            <div className="inline-flex items-center rounded-full bg-[var(--nf-pill)] p-0.5">
              {THEME_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => void setThemePreference(opt.id)}
                  className={`px-2.5 py-1 rounded-full text-[11.5px] font-bold transition-all cursor-pointer ${
                    themePreference === opt.id
                      ? 'bg-[var(--nf-ink)] text-[var(--nf-canvas)] shadow-xs'
                      : 'text-[var(--nf-muted)] hover:text-[var(--nf-ink)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </section>

          {/* 2. Agenda */}
          <section className="py-5 flex items-center justify-between gap-3">
            <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--nf-muted)]">
              Agenda
            </span>
            <div className="inline-flex items-center gap-4 text-[13px] font-bold">
              <button
                type="button"
                onClick={() => void handleModeChange('auto-weekly')}
                className={`pb-0.5 border-b-2 transition-colors cursor-pointer ${
                  scheduleMode === 'auto-weekly'
                    ? 'border-[#F24E1E] text-[var(--nf-ink)]'
                    : 'border-transparent text-[var(--nf-muted)] hover:text-[var(--nf-ink)]'
                }`}
              >
                Dia da Semana
              </button>
              <button
                type="button"
                onClick={() => void handleModeChange('cyclic')}
                className={`pb-0.5 border-b-2 transition-colors cursor-pointer ${
                  scheduleMode === 'cyclic'
                    ? 'border-[#F24E1E] text-[var(--nf-ink)]'
                    : 'border-transparent text-[var(--nf-muted)] hover:text-[var(--nf-ink)]'
                }`}
              >
                Cíclico
              </button>
            </div>
          </section>

          {/* 3. Linhas de Navegação Limpas */}
          <button
            type="button"
            onClick={() => setActiveSection('routine')}
            className="w-full py-4.5 flex items-center justify-between text-left group cursor-pointer"
          >
            <div>
              <div className="font-display text-[15px] font-bold text-[var(--nf-ink)] group-hover:text-[#F24E1E] transition-colors">
                Rotina e Treinos
              </div>
              <div className="text-[11.5px] text-[var(--nf-muted)] mt-0.5">
                {templates.length > 0
                  ? `${templates.length} treino${templates.length > 1 ? 's' : ''} · editar ou importar`
                  : 'Criar treinos ou importar planilha'}
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[var(--nf-muted)] group-hover:translate-x-0.5 transition-transform" />
          </button>

          <button
            type="button"
            onClick={() => setActiveSection('plates')}
            className="w-full py-4.5 flex items-center justify-between text-left group cursor-pointer"
          >
            <div>
              <div className="font-display text-[15px] font-bold text-[var(--nf-ink)] group-hover:text-[#F24E1E] transition-colors">
                Kg por Placa
              </div>
              <div className="text-[11.5px] text-[var(--nf-muted)] mt-0.5">
                {plateExercises.length > 0
                  ? `${plateExercises.length} máquina${plateExercises.length > 1 ? 's' : ''} em placas`
                  : 'Calibração de aparelhos (padrão 5 kg)'}
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[var(--nf-muted)] group-hover:translate-x-0.5 transition-transform" />
          </button>

          <button
            type="button"
            onClick={() => setActiveSection('data')}
            className="w-full py-4.5 flex items-center justify-between text-left group cursor-pointer"
          >
            <div>
              <div className="font-display text-[15px] font-bold text-[var(--nf-ink)] group-hover:text-[#F24E1E] transition-colors">
                Backup & Dados
              </div>
              <div className="text-[11.5px] text-[var(--nf-muted)] mt-0.5">
                Exportar .json, importar histórico ou limpar dados
              </div>
            </div>
            <ChevronRight className="w-4 h-4 text-[var(--nf-muted)] group-hover:translate-x-0.5 transition-transform" />
          </button>

          {onReplayOnboarding && (
            <button
              type="button"
              onClick={() => onReplayOnboarding()}
              className="w-full py-4.5 flex items-center justify-between text-left group cursor-pointer"
            >
              <div>
                <div className="font-display text-[15px] font-bold text-[var(--nf-ink)] group-hover:text-[#F24E1E] transition-colors">
                  Tutorial guiado
                </div>
                <div className="text-[11.5px] text-[var(--nf-muted)] mt-0.5">
                  Rever o passo a passo da tela principal
                </div>
              </div>
              <ChevronRight className="w-4 h-4 text-[var(--nf-muted)] group-hover:translate-x-0.5 transition-transform" />
            </button>
          )}
        </>
      )}

      {/* SUB-VIEW: ROTINA E TREINOS */}
      {activeSection === 'routine' && (
        <>
          {renderBackHeader(
            'Rotina e Treinos',
            <button
              type="button"
              onClick={() => void handleCreateTemplate()}
              className="inline-flex items-center gap-1 text-[12px] font-bold text-[#F24E1E] hover:opacity-80 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
              Novo treino
            </button>
          )}

          <section className="py-4 space-y-2">
            {templates.length === 0 ? (
              <div className="py-4 text-xs text-[var(--nf-muted)]">
                Nenhum treino salvo ainda. Crie um novo treino acima ou importe uma planilha.
              </div>
            ) : (
              <div className="divide-y divide-[var(--nf-hairline)]">
                {templates.map((t) => {
                  const isExpanded = expandedTemplateId === t.id;
                  return (
                    <div key={t.id}>
                      <button
                        type="button"
                        onClick={() => setExpandedTemplateId(isExpanded ? null : t.id)}
                        className="w-full py-3.5 flex items-center justify-between text-left cursor-pointer"
                      >
                        <div className="min-w-0 pr-2">
                          <span className="font-display text-[14.5px] font-bold text-[var(--nf-ink)]">
                            {t.name}
                          </span>
                          <span className="font-numeric text-[11.5px] text-[var(--nf-muted)] ml-2">
                            {t.items.length} ex.
                          </span>
                        </div>
                        <ChevronDown
                          className={`w-4 h-4 text-[var(--nf-muted)] transition-transform ${
                            isExpanded ? 'rotate-180 text-[#F24E1E]' : ''
                          }`}
                        />
                      </button>

                      {isExpanded && (
                        <InlineTemplateEditor
                          template={t}
                          scheduleMode={scheduleMode}
                          onChanged={onDataMutated}
                          onDeleted={async () => {
                            setExpandedTemplateId(null);
                            await onDataMutated();
                          }}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <section className="py-5 space-y-2.5">
            {onOpenLibrary && (
              <button
                type="button"
                onClick={() => onOpenLibrary()}
                className="w-full py-3 rounded-2xl bg-[#F24E1E]/10 hover:bg-[#F24E1E]/15 text-[#F24E1E] text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Dumbbell className="w-3.5 h-3.5" />
                Explorar biblioteca de treinos
              </button>
            )}
            <button
              type="button"
              onClick={() => onOpenImporter('routine')}
              className="w-full py-3 rounded-2xl bg-[var(--nf-pill)] hover:bg-[var(--nf-pill-hover)] text-[var(--nf-ink)] text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-[#F24E1E]" />
              Importar planilha / JSON / Prompt IA
            </button>
          </section>
        </>
      )}

      {/* SUB-VIEW: KG POR PLACA */}
      {activeSection === 'plates' && (
        <>
          {renderBackHeader(
            'Kg por Placa',
            <span className="text-[11px] font-semibold text-[var(--nf-muted)]">padrão 5 kg</span>
          )}

          <section className="py-4">
            {plateExercises.length === 0 ? (
              <div className="py-4 text-xs text-[var(--nf-muted)] leading-relaxed">
                Nenhum exercício configurado em <span className="font-bold">Placas</span> ainda. Na
                tela do treino, toque em <span className="font-bold">Kg</span> ao lado do peso para
                alternar para <span className="font-bold">Placas</span>.
              </div>
            ) : (
              <div className="divide-y divide-[var(--nf-hairline)]">
                {plateExercises.map((ex) => (
                  <div key={ex.id} className="py-3 flex items-center justify-between text-[13px]">
                    <span className="font-medium text-[var(--nf-ink)] truncate pr-3">
                      {ex.customName}
                    </span>
                    <div className="inline-flex items-center gap-1.5 shrink-0 font-numeric font-bold text-[var(--nf-ink)]">
                      <button
                        type="button"
                        onClick={() => void handleUpdateKgPerPlate(ex.id, (ex.kgPerPlate || 5) - 1)}
                        className="w-7 h-7 rounded-full bg-[var(--nf-pill)] hover:bg-[var(--nf-pill-hover)] flex items-center justify-center cursor-pointer"
                      >
                        −
                      </button>
                      <span className="w-12 text-center text-xs">{ex.kgPerPlate || 5} kg</span>
                      <button
                        type="button"
                        onClick={() => void handleUpdateKgPerPlate(ex.id, (ex.kgPerPlate || 5) + 1)}
                        className="w-7 h-7 rounded-full bg-[var(--nf-pill)] hover:bg-[var(--nf-pill-hover)] flex items-center justify-center cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      {/* SUB-VIEW: BACKUP & DADOS */}
      {activeSection === 'data' && (
        <>
          {renderBackHeader('Backup & Dados')}

          <section className="py-5 space-y-3">
            <span className="block text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--nf-muted)]">
              Backup Local (.json)
            </span>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={async () => {
                  await triggerDownloadBackup();
                  flash('Backup JSON exportado');
                }}
                className="flex-1 py-2.5 px-3 rounded-xl bg-[var(--nf-ink)] text-[var(--nf-canvas)] text-xs font-bold inline-flex items-center justify-center gap-1.5 active:scale-95 transition-transform cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Exportar .json
              </button>

              <button
                type="button"
                onClick={() => importInputRef.current?.click()}
                className="flex-1 py-2.5 px-3 rounded-xl bg-[var(--nf-pill)] hover:bg-[var(--nf-pill-hover)] text-[var(--nf-ink)] text-xs font-bold inline-flex items-center justify-center gap-1.5 active:scale-95 transition-all cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                Restaurar
              </button>
              <input
                ref={importInputRef}
                type="file"
                accept=".json"
                onChange={handleRestoreBackup}
                className="hidden"
              />
            </div>

            <button
              type="button"
              onClick={() => onOpenImporter('history')}
              className="w-full py-2.5 px-3 rounded-xl bg-[var(--nf-pill)] hover:bg-[var(--nf-pill-hover)] text-[var(--nf-ink)] text-xs font-bold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-[#F24E1E]" />
              Importar histórico externo (.xlsx / .json / IA)
            </button>
          </section>

          {/* Ambiente de teste recolhível */}
          <section className="py-4 space-y-2.5">
            <button
              type="button"
              onClick={() => setShowTestEnv((prev) => !prev)}
              className="w-full flex items-center justify-between text-left cursor-pointer"
            >
              <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--nf-muted)]">
                Ambiente de teste
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 text-[var(--nf-muted)] transition-transform ${
                  showTestEnv ? 'rotate-180 text-[#F24E1E]' : ''
                }`}
              />
            </button>

            {showTestEnv && (
              <div className="pt-1">
                <button
                  type="button"
                  onClick={async () => {
                    await seedRealisticDemoHistory();
                    await onDataMutated();
                    flash('Histórico de 4 semanas carregado');
                  }}
                  className="inline-flex items-center gap-2 text-[13px] font-bold text-[#F24E1E] hover:opacity-80 cursor-pointer"
                >
                  <Dumbbell className="w-4 h-4" />
                  Carregar histórico de exemplo (4 semanas)
                </button>
              </div>
            )}
          </section>

          {/* Limpar dados em 2 passos */}
          <section className="py-5">
            {!confirmClear ? (
              <button
                type="button"
                onClick={() => setConfirmClear(true)}
                className="inline-flex items-center gap-2 text-[13px] font-semibold text-red-500/85 hover:text-red-500 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                Limpar todos os dados locais
              </button>
            ) : (
              <div className="space-y-2.5">
                <p className="text-xs font-semibold text-red-500">
                  Isso apaga treinos, rotina e histórico salvos neste dispositivo. Deseja continuar?
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setConfirmClear(false)}
                    className="flex-1 py-2 rounded-xl bg-[var(--nf-pill)] text-[var(--nf-ink)] text-xs font-bold cursor-pointer"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await clearAllUserData();
                      await onDataMutated();
                      setConfirmClear(false);
                      flash('Dados locais removidos');
                    }}
                    className="flex-1 py-2 rounded-xl bg-red-600 text-white text-xs font-bold cursor-pointer"
                  >
                    Confirmar exclusão
                  </button>
                </div>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
};
