import React, { Suspense, useState } from 'react';
import { X, ArrowUpRight, ArrowDownRight, Minus, Share2, Flame } from 'lucide-react';
import type { SessionComparisonReport } from '../services/analyticsEngine';

const WorkoutShareModal = React.lazy(() =>
  import('./WorkoutShareModal').then((m) => ({ default: m.WorkoutShareModal }))
);

interface WorkoutComparisonSheetProps {
  report: SessionComparisonReport | null;
  onClose: () => void;
  onOpenProgress: () => void;
}

function formatDelta(val?: number): string {
  if (val === undefined) return '—';
  const sign = val > 0 ? '+' : '';
  return `${sign}${val.toFixed(1).replace('.', ',')}%`;
}

export const WorkoutComparisonSheet: React.FC<WorkoutComparisonSheetProps> = ({
  report,
  onClose,
  onOpenProgress,
}) => {
  const [isShareOpen, setIsShareOpen] = useState(false);

  if (!report) return null;

  const hasPrevious = Boolean(report.previousDateLabel);

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[var(--nf-overlay)] backdrop-blur-[2px]">
        <div className="anim-popover w-full sm:max-w-[410px] max-h-[90dvh] sm:max-h-[730px] sm:rounded-[38px] rounded-t-[32px] bg-[var(--nf-canvas)] text-[var(--nf-ink-strong)] shadow-2xl flex flex-col overflow-hidden ring-1 ring-[var(--nf-ring)]">
          {/* Cabeçalho Editorial */}
          <div className="flex items-start justify-between px-6 pt-6 pb-4 border-b border-[var(--nf-hairline)]">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#F24E1E]">
                {report.isCardioOnly ? 'Cardio concluído' : 'Treino concluído'}
              </div>
              <h2 className="font-display text-[22px] font-bold tracking-[-0.03em] text-[var(--nf-ink)] mt-0.5 leading-tight">
                {report.workoutName}
              </h2>
              <div className="text-xs text-[var(--nf-muted)] font-medium mt-0.5">
                {report.isCardioOnly
                  ? `${report.currentDateLabel} · Sequência preservada`
                  : hasPrevious
                  ? `${report.currentDateLabel} vs ${report.previousDateLabel}`
                  : `${report.currentDateLabel} · Sessão base`}
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar"
              className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--nf-muted)] hover:text-[var(--nf-ink)] hover:bg-[var(--nf-ink)]/[0.05] active:scale-95 transition-all cursor-pointer"
            >
              <X className="w-4 h-4 stroke-[2.4]" />
            </button>
          </div>

          {/* Faixa Tipográfica de KPIs */}
          {report.isCardioOnly ? (
            <div className="grid grid-cols-3 px-6 py-5 border-b border-[var(--nf-hairline)]">
              <div>
                <div className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[var(--nf-subtle)]">
                  Duração
                </div>
                <div className="font-numeric text-[20px] font-bold text-[var(--nf-ink)] tracking-[-0.03em] mt-1 leading-none">
                  {report.totalCardioMin}
                  <span className="text-[11px] font-semibold text-[var(--nf-subtle)] ml-0.5">
                    min
                  </span>
                </div>
              </div>

              <div className="border-l border-[var(--nf-hairline)] pl-4">
                <div className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[var(--nf-subtle)]">
                  Atividades
                </div>
                <div className="font-numeric text-[20px] font-bold text-[var(--nf-ink)] tracking-[-0.03em] mt-1 leading-none">
                  {report.currentSets}
                </div>
              </div>

              <div className="border-l border-[var(--nf-hairline)] pl-4">
                <div className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[var(--nf-subtle)]">
                  Sequência
                </div>
                <div className="inline-flex items-center gap-1 font-display text-[15px] font-bold text-[#F24E1E] mt-1.5 leading-none">
                  <Flame className="w-4 h-4" fill="currentColor" />
                  <span>Ativa</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-3 px-6 py-5 border-b border-[var(--nf-hairline)]">
              <div>
                <div className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[var(--nf-subtle)]">
                  Volume
                </div>
                <div className="font-numeric text-[20px] font-bold text-[var(--nf-ink)] tracking-[-0.03em] mt-1 leading-none">
                  {report.currentVolumeKg.toLocaleString('pt-BR')}
                  <span className="text-[11px] font-semibold text-[var(--nf-subtle)] ml-0.5">
                    kg
                  </span>
                </div>
                {report.volumeDeltaPct !== undefined && (
                  <div
                    className={`font-numeric text-[11px] font-bold mt-1 ${
                      report.volumeDeltaPct > 0
                        ? 'text-[#16A34A] dark:text-[#22C55E]'
                        : report.volumeDeltaPct < 0
                        ? 'text-[#F24E1E]'
                        : 'text-[var(--nf-subtle)]'
                    }`}
                  >
                    {formatDelta(report.volumeDeltaPct)}
                  </div>
                )}
              </div>

              <div className="border-l border-[var(--nf-hairline)] pl-4">
                <div className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[var(--nf-subtle)]">
                  Séries
                </div>
                <div className="font-numeric text-[20px] font-bold text-[var(--nf-ink)] tracking-[-0.03em] mt-1 leading-none">
                  {report.currentSets}
                </div>
                {report.previousSets !== undefined && (
                  <div className="font-numeric text-[11px] font-medium text-[var(--nf-subtle)] mt-1">
                    ant. {report.previousSets}
                  </div>
                )}
              </div>

              <div className="border-l border-[var(--nf-hairline)] pl-4">
                <div className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[var(--nf-subtle)]">
                  Evolução
                </div>
                <div
                  className={`font-numeric text-[20px] font-bold tracking-[-0.03em] mt-1 leading-none ${
                    report.avgProgressionPct === undefined
                      ? 'text-[var(--nf-ink)]'
                      : report.avgProgressionPct > 0
                      ? 'text-[#16A34A] dark:text-[#22C55E]'
                      : report.avgProgressionPct < 0
                      ? 'text-[#F24E1E]'
                      : 'text-[var(--nf-ink)]'
                  }`}
                >
                  {report.avgProgressionPct !== undefined
                    ? formatDelta(report.avgProgressionPct)
                    : 'Base'}
                </div>
                <div className="text-[11px] font-medium text-[var(--nf-subtle)] mt-1">
                  {hasPrevious ? 'Força est.' : '1ª marca'}
                </div>
              </div>
            </div>
          )}

          {/* Comparativo Exercício por Exercício (com quantidade de séries e zero % para cardio) */}
          <div className="flex-1 overflow-y-auto px-6 py-2 divide-y divide-[var(--nf-hairline)]">
            {report.rows.map((row) => (
              <div
                key={row.userExerciseId}
                className="py-3.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="font-display text-[13.5px] font-bold text-[var(--nf-ink)] truncate">
                    {row.exerciseName}
                  </div>
                  <div className="font-numeric text-[12px] text-[var(--nf-muted)] mt-0.5 flex items-center gap-1.5 flex-wrap">
                    {row.type === 'strength' && (
                      <span className="font-bold text-[var(--nf-subtle)]">
                        {row.setsCount}× ·
                      </span>
                    )}
                    <span className="font-semibold text-[var(--nf-ink)]">
                      {row.currentDisplay}
                    </span>
                    {row.type === 'strength' && row.previousDisplay && (
                      <>
                        <span className="text-[var(--nf-faint)]">←</span>
                        <span className="text-[var(--nf-subtle)]">{row.previousDisplay}</span>
                      </>
                    )}
                  </div>
                </div>

                <div className="shrink-0 text-right">
                  {row.trend === 'cardio' ? (
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--nf-subtle)]">
                      Cardio
                    </span>
                  ) : row.trend === 'up' ? (
                    <span className="inline-flex items-center gap-0.5 font-numeric text-[13px] font-bold text-[#16A34A] dark:text-[#22C55E]">
                      <ArrowUpRight className="w-3.5 h-3.5 stroke-[2.5]" />
                      {formatDelta(row.deltaPct)}
                    </span>
                  ) : row.trend === 'down' ? (
                    <span className="inline-flex items-center gap-0.5 font-numeric text-[13px] font-bold text-[#F24E1E]">
                      <ArrowDownRight className="w-3.5 h-3.5 stroke-[2.5]" />
                      {formatDelta(row.deltaPct)}
                    </span>
                  ) : row.trend === 'same' ? (
                    <span className="inline-flex items-center gap-0.5 font-numeric text-[12.5px] font-semibold text-[var(--nf-subtle)]">
                      <Minus className="w-3 h-3" />
                      0,0%
                    </span>
                  ) : (
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--nf-subtle)]">
                      Base
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Rodapé Limpo: Progresso + Compartilhar + Concluir */}
          <div className="px-6 py-4 border-t border-[var(--nf-hairline)] flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenProgress();
              }}
              className="px-3 py-3 rounded-[14px] text-[var(--nf-ink)] font-display font-semibold text-[12.5px] hover:bg-[var(--nf-ink)]/[0.05] active:scale-95 transition-all cursor-pointer"
            >
              Relatórios
            </button>
            <button
              type="button"
              onClick={() => setIsShareOpen(true)}
              className="px-3.5 py-3 rounded-[14px] bg-[var(--nf-ink)] text-[var(--nf-canvas)] font-display font-semibold text-[12.5px] hover:opacity-92 active:scale-95 transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5 stroke-[2.2]" />
              <span>Compartilhar</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 rounded-[14px] bg-gradient-to-b from-[#F85A28] to-[#EB4615] text-white font-display font-semibold text-[13px] shadow-[0_8px_18px_-4px_rgba(242,78,30,0.42),inset_0_1px_0_rgba(255,255,255,0.22)] active:scale-[0.98] transition-all cursor-pointer"
            >
              Concluir
            </button>
          </div>
        </div>
      </div>

      {isShareOpen && (
        <Suspense fallback={null}>
          <WorkoutShareModal report={report} onClose={() => setIsShareOpen(false)} />
        </Suspense>
      )}
    </>
  );
};
