import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  X,
  Upload,
  Dumbbell,
  Check,
  Flame,
  Layers,
  Copy,
  FileSpreadsheet,
  FileJson,
} from 'lucide-react';
import {
  AI_PROMPT_ROUTINE_JSON,
  commitParsedPlan,
  downloadRoutineTemplateJson,
  downloadRoutineTemplateXlsx,
  parseRoutineXlsx,
  parseWorkoutDSL,
  SAMPLE_DSL_CYCLIC,
  SAMPLE_DSL_WEEKLY,
  type ParsedPlanResult,
} from '../../services/workoutParser';
import {
  AI_PROMPT_HISTORY_JSON,
  commitImportedHistory,
  downloadHistoryTemplateJson,
  downloadHistoryTemplateXlsx,
  parseHistoryJson,
  parseHistoryXlsx,
  type ParsedHistoryResult,
} from '../../services/historyImporter';
import type { ScheduleMode } from '../../types/models';

interface PlanImporterModalProps {
  isOpen: boolean;
  initialTab?: 'routine' | 'history';
  onClose: () => void;
  onImported: () => Promise<void>;
  onOpenLibrary?: () => void;
}

type ImporterTab = 'routine' | 'history';

const WEEKDAY_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

function serializePlanToDsl(plan: ParsedPlanResult, mode: ScheduleMode): string {
  const lines: string[] = [`@mode: ${mode === 'auto-weekly' ? 'weekly' : 'cyclic'}`];
  for (const w of plan.workouts) {
    const dayStr =
      w.assignedDaysOfWeek.length > 0
        ? ` (${w.assignedDaysOfWeek.map((d) => WEEKDAY_SHORT[d].toLowerCase()).join(', ')})`
        : '';
    lines.push(`# ${w.name}${dayStr}`);
    for (const it of w.items) {
      if (it.type === 'cardio') {
        lines.push(`${it.name} | cardio | ${it.targetDurationMin || 20}min`);
      } else {
        const unitPart = it.weightUnit === 'plates' ? ' | placas' : '';
        lines.push(`${it.name} | ${it.targetSets}${unitPart}`);
      }
    }
    lines.push('');
  }
  return lines.join('\n').trim();
}

export const PlanImporterModal: React.FC<PlanImporterModalProps> = ({
  isOpen,
  initialTab = 'routine',
  onClose,
  onImported,
  onOpenLibrary,
}) => {
  const [activeTab, setActiveTab] = useState<ImporterTab>(initialTab);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  // Estado — Rotina
  const [rawText, setRawText] = useState('');
  const [modeOverride, setModeOverride] = useState<ScheduleMode>('cyclic');
  const [replaceExisting, setReplaceExisting] = useState(true);
  const [routineFileLabel, setRoutineFileLabel] = useState<string | null>(null);
  const [routineError, setRoutineError] = useState<string | null>(null);

  // Estado — Histórico
  const [rawHistoryText, setRawHistoryText] = useState('');
  const [xlsxHistoryResult, setXlsxHistoryResult] = useState<ParsedHistoryResult | null>(null);
  const [historyFileLabel, setHistoryFileLabel] = useState<string | null>(null);
  const [historyError, setHistoryError] = useState<string | null>(null);

  // UI feedback
  const [copiedPrompt, setCopiedPrompt] = useState<ImporterTab | null>(null);
  const [saving, setSaving] = useState(false);

  const routineFileRef = useRef<HTMLInputElement>(null);
  const historyFileRef = useRef<HTMLInputElement>(null);

  const parsedRoutine = useMemo(() => parseWorkoutDSL(rawText), [rawText]);

  const parsedHistory = useMemo<ParsedHistoryResult>(() => {
    if (xlsxHistoryResult) return xlsxHistoryResult;
    return parseHistoryJson(rawHistoryText);
  }, [xlsxHistoryResult, rawHistoryText]);

  // Mapeia os 7 dias da semana para a visualização semanal quando em "Dia da Semana"
  const weeklyGrid = useMemo(() => {
    const map: string[][] = Array.from({ length: 7 }, () => []);
    for (const w of parsedRoutine.workouts) {
      for (const d of w.assignedDaysOfWeek) {
        if (d >= 0 && d <= 6) map[d].push(w.name);
      }
    }
    return map;
  }, [parsedRoutine.workouts]);

  // Agrupa histórico para pré-visualização enxuta (mantido antes do early-return p/ regra dos Hooks)
  const historySessionPreview = useMemo(() => {
    const map = new Map<string, { date: string; workout: string; sets: number }>();
    for (const entry of parsedHistory.entries) {
      const key = `${entry.date}::${entry.workoutName}`;
      const existing = map.get(key) || {
        date: entry.date,
        workout: entry.workoutName,
        sets: 0,
      };
      existing.sets += 1;
      map.set(key, existing);
    }
    return Array.from(map.values())
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 8);
  }, [parsedHistory.entries]);

  if (!isOpen) return null;

  const handleToggleMode = (nextMode: ScheduleMode) => {
    setModeOverride(nextMode);
    if (!rawText.trim()) return;

    // Se o usuário já clicou em Exemplo, troca automaticamente entre o exemplo semanal e cíclico
    if (rawText.trim() === SAMPLE_DSL_CYCLIC.trim() && nextMode === 'auto-weekly') {
      setRawText(SAMPLE_DSL_WEEKLY);
      return;
    }
    if (rawText.trim() === SAMPLE_DSL_WEEKLY.trim() && nextMode === 'cyclic') {
      setRawText(SAMPLE_DSL_CYCLIC);
      return;
    }

    // Atualiza diretiva @mode no texto se existir, sem jamais reverter a escolha do usuário
    const modeTag = nextMode === 'auto-weekly' ? 'weekly' : 'cyclic';
    if (/^@mode\s*:/im.test(rawText)) {
      setRawText(rawText.replace(/^@mode\s*:.*$/im, `@mode: ${modeTag}`));
    }
  };

  const handleInsertExample = () => {
    setRoutineFileLabel(null);
    setRoutineError(null);
    setRawText(modeOverride === 'auto-weekly' ? SAMPLE_DSL_WEEKLY : SAMPLE_DSL_CYCLIC);
  };

  const handleCopyPrompt = async (kind: ImporterTab) => {
    const text = kind === 'routine' ? AI_PROMPT_ROUTINE_JSON : AI_PROMPT_HISTORY_JSON;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedPrompt(kind);
    setTimeout(() => setCopiedPrompt(null), 2200);
  };

  const handleRoutineFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setRoutineError(null);

    const lower = file.name.toLowerCase();
    const isExcel = lower.endsWith('.xlsx') || lower.endsWith('.xls');

    if (isExcel) {
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          if (reader.result instanceof ArrayBuffer) {
            const res = await parseRoutineXlsx(reader.result);
            if (res.workouts.length === 0) {
              setRoutineError(
                res.warnings[0] || 'Não foi possível ler treinos nesta planilha .xlsx.'
              );
              return;
            }
            const detectedMode: ScheduleMode = res.scheduleMode || modeOverride;
            setModeOverride(detectedMode);
            setRawText(serializePlanToDsl(res, detectedMode));
            setRoutineFileLabel(file.name);
          }
        } catch {
          setRoutineError('Erro ao ler arquivo .xlsx. Verifique o formato ou baixe o modelo.');
        }
      };
      reader.readAsArrayBuffer(file);
    } else {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          const text = reader.result;
          setRawText(text);
          setRoutineFileLabel(file.name);
          const check = parseWorkoutDSL(text);
          if (check.scheduleMode) {
            setModeOverride(check.scheduleMode);
          }
          if (check.workouts.length === 0) {
            setRoutineError(check.warnings[0] || 'Nenhum treino reconhecido no arquivo.');
          }
        }
      };
      reader.readAsText(file);
    }
    e.target.value = '';
  };

  const handleHistoryFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setHistoryError(null);

    const lower = file.name.toLowerCase();
    const isExcel = lower.endsWith('.xlsx') || lower.endsWith('.xls');

    if (isExcel) {
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          if (reader.result instanceof ArrayBuffer) {
            const res = await parseHistoryXlsx(reader.result);
            if (res.entries.length === 0) {
              setHistoryError(res.warnings[0] || 'Nenhuma série encontrada no .xlsx.');
              setXlsxHistoryResult(null);
              return;
            }
            setXlsxHistoryResult(res);
            setRawHistoryText('');
            setHistoryFileLabel(file.name);
          }
        } catch {
          setHistoryError('Erro ao interpretar arquivo .xlsx.');
        }
      };
      reader.readAsArrayBuffer(file);
    } else {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          setXlsxHistoryResult(null);
          setRawHistoryText(reader.result);
          setHistoryFileLabel(file.name);
        }
      };
      reader.readAsText(file);
    }
    e.target.value = '';
  };

  const handleConfirmRoutine = async () => {
    if (parsedRoutine.workouts.length === 0 || saving) return;
    setSaving(true);
    try {
      await commitParsedPlan(parsedRoutine, modeOverride, replaceExisting);
      await onImported();
      setRawText('');
      setRoutineFileLabel(null);
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const canImportHistory =
    parsedHistory.isFullNotrofiaBackup || parsedHistory.entries.length > 0;

  const handleConfirmHistory = async () => {
    if (!canImportHistory || saving) return;
    setSaving(true);
    try {
      await commitImportedHistory(parsedHistory);
      await onImported();
      setRawHistoryText('');
      setXlsxHistoryResult(null);
      setHistoryFileLabel(null);
      onClose();
    } catch {
      setHistoryError('Não foi possível importar este histórico.');
    } finally {
      setSaving(false);
    }
  };

  const totalExercises = parsedRoutine.workouts.reduce((acc, w) => acc + w.items.length, 0);

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[var(--nf-overlay)] backdrop-blur-[2px]">
      <div className="anim-popover w-full sm:max-w-[410px] h-[94dvh] sm:h-[750px] sm:rounded-[38px] rounded-t-[32px] bg-[var(--nf-canvas)] text-[var(--nf-ink-strong)] shadow-2xl flex flex-col overflow-hidden ring-1 ring-[var(--nf-ring)]">
        {/* Header Editorial Limpo */}
        <div className="grid grid-cols-[40px_1fr_40px] items-center px-6 pt-5 pb-2">
          <div />
          <h2 className="justify-self-center font-display text-[16px] font-bold tracking-[-0.02em] text-[var(--nf-ink)]">
            Importar
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="justify-self-end w-9 h-9 rounded-full flex items-center justify-center text-[var(--nf-ink)]/60 hover:text-[var(--nf-ink)] hover:bg-[var(--nf-ink)]/[0.05] active:scale-95 transition-all cursor-pointer"
          >
            <X className="w-4 h-4 stroke-[2.4]" />
          </button>
        </div>

        {/* Abas Underline (Sem caixa pílula pesada) */}
        <div className="px-6 flex items-center gap-6 border-b border-[var(--nf-hairline)]">
          {(
            [
              { id: 'routine', label: 'Rotina' },
              { id: 'history', label: 'Histórico' },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`relative py-2.5 font-display text-[13.5px] font-bold transition-colors cursor-pointer ${
                activeTab === t.id
                  ? 'text-[var(--nf-ink)]'
                  : 'text-[var(--nf-subtle)] hover:text-[var(--nf-ink)]/75'
              }`}
            >
              {t.label}
              {activeTab === t.id && (
                <span className="absolute bottom-0 inset-x-0 h-[2px] rounded-full bg-[#F24E1E]" />
              )}
            </button>
          ))}
        </div>

        {/* CONTEÚDO — ABA ROTINA */}
        {activeTab === 'routine' && (
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
            {onOpenLibrary && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenLibrary();
                }}
                className="w-full py-2 px-3 rounded-xl bg-[#F24E1E]/8 hover:bg-[#F24E1E]/14 text-[#F24E1E] text-[12px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              >
                <Dumbbell className="w-3.5 h-3.5" />
                Prefere começar pronto? Abrir Biblioteca de Treinos
              </button>
            )}

            {/* Modo de Agendamento */}
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold uppercase tracking-[0.09em] text-[var(--nf-subtle)]">
                Agenda
              </span>
              <div className="inline-flex items-center gap-4 text-[13px] font-bold">
                <button
                  type="button"
                  onClick={() => handleToggleMode('cyclic')}
                  className={`pb-0.5 border-b-2 transition-colors cursor-pointer ${
                    modeOverride === 'cyclic'
                      ? 'border-[#F24E1E] text-[var(--nf-ink)]'
                      : 'border-transparent text-[var(--nf-subtle)] hover:text-[var(--nf-ink)]'
                  }`}
                >
                  Cíclico
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleMode('auto-weekly')}
                  className={`pb-0.5 border-b-2 transition-colors cursor-pointer ${
                    modeOverride === 'auto-weekly'
                      ? 'border-[#F24E1E] text-[var(--nf-ink)]'
                      : 'border-transparent text-[var(--nf-subtle)] hover:text-[var(--nf-ink)]'
                  }`}
                >
                  Dia da Semana
                </button>
              </div>
            </div>

            {/* Barra de Ações Rápidas: Exemplo (Halter), Arquivo (.xlsx/.json/.csv), Prompt IA */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleInsertExample}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F24E1E]/12 text-[#F24E1E] text-[12px] font-bold hover:bg-[#F24E1E]/18 active:scale-95 transition-all cursor-pointer"
                >
                  <Dumbbell className="w-3.5 h-3.5" />
                  Exemplo
                </button>

                <button
                  type="button"
                  onClick={() => routineFileRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--nf-ink)] text-[var(--nf-canvas)] text-[12px] font-bold hover:opacity-90 active:scale-95 transition-all cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Arquivo
                </button>
                <input
                  ref={routineFileRef}
                  type="file"
                  accept=".xlsx,.xls,.json,.csv,.txt,.md"
                  onChange={handleRoutineFileUpload}
                  className="hidden"
                />

                <button
                  type="button"
                  onClick={() => void handleCopyPrompt('routine')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--nf-pill)] text-[var(--nf-ink)] text-[12px] font-bold hover:bg-[var(--nf-pill-hover)] active:scale-95 transition-all cursor-pointer"
                >
                  {copiedPrompt === 'routine' ? (
                    <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  {copiedPrompt === 'routine' ? 'Prompt copiado' : 'Prompt IA'}
                </button>
              </div>

              {/* Downloads de Modelos (.xlsx / .json) */}
              <div className="flex items-center gap-4 pt-0.5 text-[11.5px] font-semibold text-[var(--nf-muted)]">
                <span className="text-[var(--nf-subtle)]">Modelos:</span>
                <button
                  type="button"
                  onClick={() => void downloadRoutineTemplateXlsx()}
                  className="inline-flex items-center gap-1 hover:text-[var(--nf-ink)] transition-colors cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-[#16A34A]" />
                  .xlsx
                </button>
                <button
                  type="button"
                  onClick={downloadRoutineTemplateJson}
                  className="inline-flex items-center gap-1 hover:text-[var(--nf-ink)] transition-colors cursor-pointer"
                >
                  <FileJson className="w-3.5 h-3.5 text-[#F24E1E]" />
                  .json
                </button>
                {routineFileLabel && (
                  <span className="ml-auto truncate text-[11px] font-bold text-[var(--nf-ink)]">
                    {routineFileLabel}
                  </span>
                )}
              </div>

              {/* Campo de Colagem (JSON, Texto ou resultado do .xlsx) */}
              <textarea
                value={rawText}
                onChange={(e) => {
                  setRawText(e.target.value);
                  setRoutineError(null);
                }}
                rows={7}
                placeholder={
                  modeOverride === 'auto-weekly'
                    ? `# Push (segunda, quinta)\nSupino Inclinado | 3\nElevação Lateral na Polia | 3 | placas\n\n# Pull (terça, sexta)\nPuxada Frontal | 3 | placas`
                    : `# Push\nSupino Inclinado | 3\nElevação Lateral na Polia | 3 | placas\n\n# Pull\nPuxada Frontal | 3 | placas\n\n(Ou cole JSON / suba .xlsx)`
                }
                className="w-full resize-none bg-[var(--nf-input)] rounded-2xl p-3.5 font-mono text-[12px] leading-relaxed text-[var(--nf-ink)] placeholder:text-[var(--nf-ink)]/30 focus:outline-none focus:ring-2 focus:ring-[#F24E1E]/35"
              />

              <div className="flex items-center justify-between text-[11.5px] text-[var(--nf-muted)]">
                <span className="font-mono text-[10.5px] text-[var(--nf-subtle)]">
                  .xlsx · .json · .csv · texto
                </span>
                <label className="inline-flex items-center gap-1.5 cursor-pointer font-semibold text-[var(--nf-ink)]">
                  <input
                    type="checkbox"
                    checked={replaceExisting}
                    onChange={(e) => setReplaceExisting(e.target.checked)}
                    className="accent-[#F24E1E] rounded"
                  />
                  Substituir rotina atual
                </label>
              </div>

              {routineError && (
                <div className="text-xs font-semibold text-[#F24E1E]">{routineError}</div>
              )}
            </div>

            {/* Visualização Semanal por Dia da Semana (quando modo = Dia da Semana) */}
            {modeOverride === 'auto-weekly' && parsedRoutine.workouts.length > 0 && (
              <div className="pt-4 border-t border-[var(--nf-hairline)] space-y-2.5">
                <div className="text-[11px] font-bold uppercase tracking-[0.09em] text-[var(--nf-subtle)]">
                  Semana
                </div>
                <div className="grid grid-cols-7 gap-1">
                  {WEEKDAY_SHORT.map((label, dayIdx) => {
                    const assigned = weeklyGrid[dayIdx];
                    const hasWorkout = assigned.length > 0;
                    return (
                      <div
                        key={label}
                        className={`py-2 px-1 rounded-xl text-center transition-colors ${
                          hasWorkout
                            ? 'bg-[var(--nf-ink)] text-[var(--nf-canvas)]'
                            : 'bg-[var(--nf-input)] text-[var(--nf-subtle)]'
                        }`}
                      >
                        <div className="text-[10px] font-bold uppercase tracking-wide opacity-75">
                          {label}
                        </div>
                        <div className="text-[10.5px] font-bold mt-1 truncate">
                          {hasWorkout ? assigned[0] : '—'}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Pré-visualização Editorial da Rotina */}
            {parsedRoutine.workouts.length > 0 && (
              <div className="pt-4 border-t border-[var(--nf-hairline)] space-y-5">
                <div className="flex items-baseline justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-[0.09em] text-[var(--nf-subtle)]">
                    Prévia
                  </span>
                  <span className="font-numeric text-[12px] font-semibold text-[var(--nf-muted)]">
                    {parsedRoutine.workouts.length} treinos · {totalExercises} exercícios
                  </span>
                </div>

                {parsedRoutine.workouts.map((w, idx) => (
                  <div key={`${w.name}-${idx}`} className="space-y-1.5">
                    <div className="flex items-baseline justify-between pb-1 border-b border-[var(--nf-hairline)]">
                      <span className="font-display text-[15px] font-bold text-[var(--nf-ink)]">
                        {w.name}
                      </span>
                      <div className="flex items-center gap-1.5">
                        {modeOverride === 'auto-weekly' && w.assignedDaysOfWeek.length > 0 ? (
                          <span className="text-[11px] font-bold text-[#F24E1E]">
                            {w.assignedDaysOfWeek.map((d) => WEEKDAY_SHORT[d]).join(' · ')}
                          </span>
                        ) : (
                          <span className="font-numeric text-[11px] font-semibold text-[var(--nf-subtle)]">
                            Dia #{idx + 1}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="divide-y divide-[var(--nf-hairline)]">
                      {w.items.map((it, iIdx) => (
                        <div
                          key={`${it.name}-${iIdx}`}
                          className="py-1.5 flex items-center justify-between text-[12.5px]"
                        >
                          <span className="font-medium text-[var(--nf-ink)]/85 truncate pr-3">
                            {it.name}
                          </span>
                          <div className="flex items-center gap-2 shrink-0">
                            {it.type === 'cardio' ? (
                              <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-numeric font-bold text-[11.5px]">
                                <Flame className="w-3 h-3" />
                                {it.targetDurationMin || 20}m
                              </span>
                            ) : (
                              <>
                                {it.weightUnit === 'plates' && (
                                  <span className="inline-flex items-center gap-0.5 text-[#F24E1E] font-bold text-[10.5px]">
                                    <Layers className="w-2.5 h-2.5" />
                                    pl
                                  </span>
                                )}
                                <span className="font-numeric font-bold text-[var(--nf-ink)] text-[12px]">
                                  {it.targetSets}×
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* CONTEÚDO — ABA HISTÓRICO */}
        {activeTab === 'history' && (
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => historyFileRef.current?.click()}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--nf-ink)] text-[var(--nf-canvas)] text-[12px] font-bold hover:opacity-90 active:scale-95 transition-all cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Arquivo
                </button>
                <input
                  ref={historyFileRef}
                  type="file"
                  accept=".xlsx,.xls,.json"
                  onChange={handleHistoryFileUpload}
                  className="hidden"
                />

                <button
                  type="button"
                  onClick={() => void handleCopyPrompt('history')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[var(--nf-pill)] text-[var(--nf-ink)] text-[12px] font-bold hover:bg-[var(--nf-pill-hover)] active:scale-95 transition-all cursor-pointer"
                >
                  {copiedPrompt === 'history' ? (
                    <Check className="w-3.5 h-3.5 text-[#16A34A]" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  {copiedPrompt === 'history' ? 'Prompt copiado' : 'Prompt IA'}
                </button>
              </div>

              <div className="flex items-center gap-4 pt-0.5 text-[11.5px] font-semibold text-[var(--nf-muted)]">
                <span className="text-[var(--nf-subtle)]">Modelos:</span>
                <button
                  type="button"
                  onClick={() => void downloadHistoryTemplateXlsx()}
                  className="inline-flex items-center gap-1 hover:text-[var(--nf-ink)] transition-colors cursor-pointer"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5 text-[#16A34A]" />
                  .xlsx
                </button>
                <button
                  type="button"
                  onClick={downloadHistoryTemplateJson}
                  className="inline-flex items-center gap-1 hover:text-[var(--nf-ink)] transition-colors cursor-pointer"
                >
                  <FileJson className="w-3.5 h-3.5 text-[#F24E1E]" />
                  .json
                </button>
                {historyFileLabel && (
                  <span className="ml-auto truncate text-[11px] font-bold text-[var(--nf-ink)]">
                    {historyFileLabel}
                  </span>
                )}
              </div>

              <textarea
                value={rawHistoryText}
                onChange={(e) => {
                  setXlsxHistoryResult(null);
                  setHistoryFileLabel(null);
                  setHistoryError(null);
                  setRawHistoryText(e.target.value);
                }}
                rows={7}
                placeholder={`{\n  "history": [\n    { "date": "2026-11-13", "workout": "Push", "exercise": "Supino Inclinado", "set": 1, "reps": 8, "weight": 30, "unit": "kg" }\n  ]\n}\n\n(Ou suba .xlsx / backup .json do Notrofia)`}
                className="w-full resize-none bg-[var(--nf-input)] rounded-2xl p-3.5 font-mono text-[12px] leading-relaxed text-[var(--nf-ink)] placeholder:text-[var(--nf-ink)]/30 focus:outline-none focus:ring-2 focus:ring-[#F24E1E]/35"
              />

              {(historyError || parsedHistory.warnings.length > 0) && (
                <div className="text-xs font-semibold text-[#F24E1E]">
                  {historyError || parsedHistory.warnings[0]}
                </div>
              )}
            </div>

            {/* Prévia do Histórico Detectado */}
            {canImportHistory && (
              <div className="pt-4 border-t border-[var(--nf-hairline)] space-y-3">
                <div className="flex items-baseline justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-[0.09em] text-[var(--nf-subtle)]">
                    Detectado
                  </span>
                  <span className="font-numeric text-[12px] font-bold text-[var(--nf-ink)]">
                    {parsedHistory.isFullNotrofiaBackup
                      ? `Backup Notrofia · ${parsedHistory.sessionCount} sessões`
                      : `${parsedHistory.sessionCount} sessões · ${parsedHistory.entries.length} séries`}
                  </span>
                </div>

                {!parsedHistory.isFullNotrofiaBackup && historySessionPreview.length > 0 && (
                  <div className="divide-y divide-[var(--nf-hairline)]">
                    {historySessionPreview.map((s) => (
                      <div
                        key={`${s.date}-${s.workout}`}
                        className="py-2 flex items-center justify-between text-[12.5px]"
                      >
                        <div>
                          <span className="font-bold text-[var(--nf-ink)]">{s.workout}</span>
                          <span className="font-numeric text-[var(--nf-subtle)] ml-2 text-[11.5px]">
                            {s.date}
                          </span>
                        </div>
                        <span className="font-numeric font-bold text-[var(--nf-ink)] text-[12px]">
                          {s.sets} séries
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Rodapé de Confirmação */}
        <div className="px-6 py-4 border-t border-[var(--nf-hairline)] bg-[var(--nf-canvas)]">
          {activeTab === 'routine' ? (
            <button
              type="button"
              disabled={parsedRoutine.workouts.length === 0 || saving}
              onClick={() => void handleConfirmRoutine()}
              className="w-full py-3.5 rounded-[14px] bg-gradient-to-b from-[#F85A28] to-[#EB4615] disabled:opacity-35 text-white font-display font-semibold text-sm shadow-[0_8px_18px_-4px_rgba(242,78,30,0.42),inset_0_1px_0_rgba(255,255,255,0.22)] active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Check className="w-4 h-4 stroke-[2.5]" />
              <span>
                {saving
                  ? 'Importando...'
                  : parsedRoutine.workouts.length > 0
                  ? `Importar ${parsedRoutine.workouts.length} treino(s)`
                  : 'Cole ou envie sua rotina'}
              </span>
            </button>
          ) : (
            <button
              type="button"
              disabled={!canImportHistory || saving}
              onClick={() => void handleConfirmHistory()}
              className="w-full py-3.5 rounded-[14px] bg-gradient-to-b from-[#F85A28] to-[#EB4615] disabled:opacity-35 text-white font-display font-semibold text-sm shadow-[0_8px_18px_-4px_rgba(242,78,30,0.42),inset_0_1px_0_rgba(255,255,255,0.22)] active:scale-[0.98] transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <Check className="w-4 h-4 stroke-[2.5]" />
              <span>
                {saving
                  ? 'Importando...'
                  : canImportHistory
                  ? `Importar ${parsedHistory.sessionCount} sessão(ões)`
                  : 'Cole JSON ou envie .xlsx'}
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
