import React, { useRef, useState } from 'react';
import { Download, Upload, Trash2, Dumbbell, Plus, ChevronDown, X } from 'lucide-react';
import { db } from '../../db/database';
import {
  clearAllUserData,
  importBackupFromJson,
  seedRealisticDemoHistory,
  triggerDownloadBackup,
} from '../../services/backupService';
import { getOrCreateUserExercise } from '../../services/workoutScheduler';
import { useExerciseSearch } from '../../hooks/useExerciseSearch';
import type {
  ScheduleMode,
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
}

const WEEKDAY_LETTERS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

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
          className="flex-1 bg-transparent font-display text-[14px] font-bold text-[#161F30] border-b border-[#161F30]/15 focus:border-[#F24E1E] focus:outline-none pb-1"
        />
        <button
          type="button"
          onClick={async () => {
            await db.workoutTemplates.delete(template.id);
            await onDeleted();
          }}
          title="Remover treino inteiro"
          className="text-[11px] font-semibold text-[#9A9DA6] hover:text-red-600 inline-flex items-center gap-1 cursor-pointer"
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
                    ? 'bg-[#161F30] text-white'
                    : 'bg-[#ECEAE4]/70 text-[#8A8E96] hover:text-[#161F30]'
                }`}
              >
                {letter}
              </button>
            );
          })}
        </div>
      )}

      {/* Lista Editável de Exercícios */}
      <div className="divide-y divide-[#161F30]/[0.06]">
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
              className="flex-1 min-w-0 bg-transparent text-[12.5px] font-medium text-[#161F30] focus:outline-none focus:border-b focus:border-[#F24E1E]"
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
                className="text-[10.5px] font-bold uppercase text-[#8A8E96] hover:text-[#F24E1E] px-1 cursor-pointer shrink-0"
                title="Alternar Kg / Placas"
              >
                {item.weightUnit === 'plates' ? 'pl' : 'kg'}
              </button>
            )}

            {/* Stepper de Séries */}
            {item.type === 'cardio' ? (
              <span className="font-numeric text-[11.5px] font-bold text-[#8A8E96] shrink-0">
                {item.targetDurationMin || 20}m
              </span>
            ) : (
              <div className="inline-flex items-center gap-1 shrink-0 font-numeric text-[12px] font-bold text-[#161F30]">
                <button
                  type="button"
                  aria-label="Diminuir séries"
                  onClick={() =>
                    void updateItem(idx, { targetSets: Math.max(1, (item.targetSets || 3) - 1) })
                  }
                  className="w-5 h-5 rounded-full bg-[#ECEAE4] flex items-center justify-center hover:bg-[#E1DED6] cursor-pointer"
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
                  className="w-5 h-5 rounded-full bg-[#ECEAE4] flex items-center justify-center hover:bg-[#E1DED6] cursor-pointer"
                >
                  +
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => void removeItem(idx)}
              aria-label={`Remover ${item.exerciseName}`}
              className="p-1 text-[#B3B0A8] hover:text-red-600 transition-colors cursor-pointer shrink-0"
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
            className="flex-1 min-w-0 bg-[#F1EFE9] rounded-xl px-3 py-2 text-[12.5px] text-[#161F30] placeholder:text-[#8A8E96] focus:outline-none focus:ring-2 focus:ring-[#F24E1E]/30"
          />

          <div className="inline-flex items-center gap-1 font-numeric text-[11.5px] font-bold text-[#161F30] shrink-0">
            <button
              type="button"
              onClick={() => setNewExSets((s) => Math.max(1, s - 1))}
              className="w-6 h-6 rounded-full bg-[#ECEAE4] flex items-center justify-center cursor-pointer"
            >
              −
            </button>
            <span className="w-6 text-center">{newExSets}×</span>
            <button
              type="button"
              onClick={() => setNewExSets((s) => Math.min(20, s + 1))}
              className="w-6 h-6 rounded-full bg-[#ECEAE4] flex items-center justify-center cursor-pointer"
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
          <div className="absolute left-0 right-0 top-full mt-1 z-30 rounded-2xl bg-white shadow-lg ring-1 ring-black/[0.08] py-1 max-h-44 overflow-y-auto">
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
                className="w-full px-3 py-1.5 text-left text-xs font-semibold text-[#161F30] hover:bg-[#FAF9F5] flex items-center justify-between cursor-pointer"
              >
                <span className="truncate">{sug.name}</span>
                {sug.muscleLabel && (
                  <span className="text-[10px] text-[#8A8E96] ml-2 shrink-0">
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
}) => {
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [expandedTemplateId, setExpandedTemplateId] = useState<string | null>(null);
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

  return (
    <div className="divide-y divide-[#161F30]/[0.08]">
      {statusMsg && (
        <div className="py-3 text-xs font-bold text-[#F24E1E] text-center">{statusMsg}</div>
      )}

      {/* 1. Agendamento */}
      <section className="py-5 flex items-center justify-between gap-3">
        <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#8A8E96]">
          Agenda
        </span>
        <div className="inline-flex items-center gap-4 text-[13px] font-bold">
          <button
            type="button"
            onClick={() => void handleModeChange('auto-weekly')}
            className={`pb-0.5 border-b-2 transition-colors cursor-pointer ${
              scheduleMode === 'auto-weekly'
                ? 'border-[#F24E1E] text-[#161F30]'
                : 'border-transparent text-[#8A8E96] hover:text-[#161F30]'
            }`}
          >
            Dia da Semana
          </button>
          <button
            type="button"
            onClick={() => void handleModeChange('cyclic')}
            className={`pb-0.5 border-b-2 transition-colors cursor-pointer ${
              scheduleMode === 'cyclic'
                ? 'border-[#F24E1E] text-[#161F30]'
                : 'border-transparent text-[#8A8E96] hover:text-[#161F30]'
            }`}
          >
            Cíclico
          </button>
        </div>
      </section>

      {/* 2. Treinos na Rotina — Editor Inline Completo */}
      <section className="py-5 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#8A8E96]">
            Rotina ({templates.length})
          </span>
          <button
            type="button"
            onClick={() => void handleCreateTemplate()}
            className="inline-flex items-center gap-1 text-[12px] font-bold text-[#F24E1E] hover:opacity-80 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
            Novo treino
          </button>
        </div>

        {templates.length === 0 ? (
          <div className="py-3 text-xs text-[#8A8E96]">
            Nenhum treino salvo. Crie acima ou importe pelo botão no topo direito.
          </div>
        ) : (
          <div className="divide-y divide-[#161F30]/[0.06]">
            {templates.map((t) => {
              const isExpanded = expandedTemplateId === t.id;
              return (
                <div key={t.id}>
                  <button
                    type="button"
                    onClick={() => setExpandedTemplateId(isExpanded ? null : t.id)}
                    className="w-full py-3 flex items-center justify-between text-left cursor-pointer"
                  >
                    <div className="min-w-0 pr-2">
                      <span className="font-display text-[14.5px] font-bold text-[#161F30]">
                        {t.name}
                      </span>
                      <span className="font-numeric text-[11.5px] text-[#8A8E96] ml-2">
                        {t.items.length} ex.
                      </span>
                    </div>
                    <ChevronDown
                      className={`w-4 h-4 text-[#8A8E96] transition-transform ${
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

      {/* 3. Calibração de Peso por Placa (quando houver máquinas em placas) */}
      {plateExercises.length > 0 && (
        <section className="py-5 space-y-2.5">
          <div className="flex items-baseline justify-between">
            <span className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#8A8E96]">
              Kg por Placa
            </span>
            <span className="text-[11px] text-[#8A8E96]">padrão 5 kg</span>
          </div>
          <div className="divide-y divide-[#161F30]/[0.06]">
            {plateExercises.map((ex) => (
              <div key={ex.id} className="py-2 flex items-center justify-between text-[12.5px]">
                <span className="font-medium text-[#161F30] truncate pr-3">{ex.customName}</span>
                <div className="inline-flex items-center gap-1.5 shrink-0 font-numeric font-bold text-[#161F30]">
                  <button
                    type="button"
                    onClick={() => void handleUpdateKgPerPlate(ex.id, (ex.kgPerPlate || 5) - 1)}
                    className="w-6 h-6 rounded-full bg-[#ECEAE4] flex items-center justify-center cursor-pointer"
                  >
                    −
                  </button>
                  <span className="w-11 text-center text-xs">{ex.kgPerPlate || 5} kg</span>
                  <button
                    type="button"
                    onClick={() => void handleUpdateKgPerPlate(ex.id, (ex.kgPerPlate || 5) + 1)}
                    className="w-6 h-6 rounded-full bg-[#ECEAE4] flex items-center justify-center cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 4. Backup Local (.json) */}
      <section className="py-5 space-y-3">
        <span className="block text-[11px] font-bold uppercase tracking-[0.1em] text-[#8A8E96]">
          Backup Local
        </span>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={async () => {
              await triggerDownloadBackup();
              flash('Backup JSON exportado');
            }}
            className="flex-1 py-2.5 px-3 rounded-xl bg-[#161F30] text-white text-xs font-bold inline-flex items-center justify-center gap-1.5 active:scale-95 transition-transform cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Exportar .json
          </button>

          <button
            type="button"
            onClick={() => importInputRef.current?.click()}
            className="flex-1 py-2.5 px-3 rounded-xl bg-[#ECEAE4] text-[#161F30] text-xs font-bold inline-flex items-center justify-center gap-1.5 active:scale-95 transition-transform cursor-pointer"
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
      </section>

      {/* 5. Dados & Exemplo */}
      <section className="py-5 space-y-2.5">
        <span className="block text-[11px] font-bold uppercase tracking-[0.1em] text-[#8A8E96]">
          Dados
        </span>
        <div className="flex flex-col items-start gap-2.5">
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

          <button
            type="button"
            onClick={async () => {
              await clearAllUserData();
              await onDataMutated();
              flash('Dados locais removidos');
            }}
            className="inline-flex items-center gap-2 text-[13px] font-semibold text-red-600/85 hover:text-red-600 cursor-pointer"
          >
            <Trash2 className="w-4 h-4" />
            Limpar dados locais
          </button>
        </div>
      </section>
    </div>
  );
};
