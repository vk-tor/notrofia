import React, { useState } from 'react';
import { X, ArrowUpRight, ArrowDownRight, Minus, Share2 } from 'lucide-react';
import type { SessionComparisonReport } from '../services/analyticsEngine';
import { WorkoutShareModal } from './WorkoutShareModal';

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
      <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#161F30]/35 backdrop-blur-[2px]">
      <div className="anim-popover w-full sm:max-w-[410px] max-h-[90dvh] sm:max-h-[730px] sm:rounded-[38px] rounded-t-[32px] bg-[#FAF9F5] text-[#161B26] shadow-2xl flex flex-col overflow-hidden ring-1 ring-black/[0.06]">
        {/* Cabeçalho Editorial */}
        <div className="flex items-start justify-between px-6 pt-6 pb-4 border-b border-[#161F30]/[0.08]">
          <div>
            <div className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#F24E1E]">
              Treino concluído
            </div>
            <h2 className="font-display text-[22px] font-bold tracking-[-0.03em] text-[#161F30] mt-0.5 leading-tight">
              {report.workoutName}
            </h2>
            <div className="text-xs text-[#6E727B] font-medium mt-0.5">
              {hasPrevious
                ? `${report.currentDateLabel} vs ${report.previousDateLabel}`
                : `${report.currentDateLabel} · Sessão base`}
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="w-9 h-9 rounded-full flex items-center justify-center text-[#161F30]/60 hover:text-[#161F30] hover:bg-black/[0.04] active:scale-95 transition-all cursor-pointer"
          >
            <X className="w-4 h-4 stroke-[2.4]" />
          </button>
        </div>

        {/* Faixa Tipográfica de KPIs — Sem caixas, apenas respiro e filetes */}
        <div className="grid grid-cols-3 px-6 py-5 border-b border-[#161F30]/[0.08]">
          <div>
            <div className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#8A8E96]">
              Volume
            </div>
            <div className="font-numeric text-[20px] font-bold text-[#161F30] tracking-[-0.03em] mt-1 leading-none">
              {report.currentVolumeKg.toLocaleString('pt-BR')}
              <span className="text-[11px] font-semibold text-[#8A8E96] ml-0.5">kg</span>
            </div>
            {report.volumeDeltaPct !== undefined && (
              <div
                className={`font-numeric text-[11px] font-bold mt-1 ${
                  report.volumeDeltaPct > 0
                    ? 'text-[#16A34A]'
                    : report.volumeDeltaPct < 0
                    ? 'text-[#F24E1E]'
                    : 'text-[#8A8E96]'
                }`}
              >
                {formatDelta(report.volumeDeltaPct)}
              </div>
            )}
          </div>

          <div className="border-l border-[#161F30]/[0.08] pl-4">
            <div className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#8A8E96]">
              Séries
            </div>
            <div className="font-numeric text-[20px] font-bold text-[#161F30] tracking-[-0.03em] mt-1 leading-none">
              {report.currentSets}
            </div>
            {report.previousSets !== undefined && (
              <div className="font-numeric text-[11px] font-medium text-[#8A8E96] mt-1">
                ant. {report.previousSets}
              </div>
            )}
          </div>

          <div className="border-l border-[#161F30]/[0.08] pl-4">
            <div className="text-[10.5px] font-bold uppercase tracking-[0.08em] text-[#8A8E96]">
              Evolução
            </div>
            <div
              className={`font-numeric text-[20px] font-bold tracking-[-0.03em] mt-1 leading-none ${
                report.avgProgressionPct === undefined
                  ? 'text-[#161F30]'
                  : report.avgProgressionPct > 0
                  ? 'text-[#16A34A]'
                  : report.avgProgressionPct < 0
                  ? 'text-[#F24E1E]'
                  : 'text-[#161F30]'
              }`}
            >
              {report.avgProgressionPct !== undefined ? formatDelta(report.avgProgressionPct) : 'Base'}
            </div>
            <div className="text-[11px] font-medium text-[#8A8E96] mt-1">
              {hasPrevious ? '1RM médio' : '1ª marca'}
            </div>
          </div>
        </div>

        {/* Comparativo Exercício por Exercício (Filetes finos, zero cards) */}
        <div className="flex-1 overflow-y-auto px-6 py-2 divide-y divide-[#161F30]/[0.07]">
          {report.rows.map((row) => (
            <div key={row.userExerciseId} className="py-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <div className="font-display text-[13.5px] font-bold text-[#161F30] truncate">
                  {row.exerciseName}
                </div>
                <div className="font-numeric text-[12px] text-[#5A5E66] mt-0.5 flex items-center gap-1.5">
                  <span className="font-semibold text-[#161F30]">{row.currentDisplay}</span>
                  {row.previousDisplay && (
                    <>
                      <span className="text-[#B3B0A8]">←</span>
                      <span className="text-[#8A8E96]">{row.previousDisplay}</span>
                    </>
                  )}
                </div>
              </div>

              <div className="shrink-0 text-right">
                {row.trend === 'up' && (
                  <span className="inline-flex items-center gap-0.5 font-numeric text-[13px] font-bold text-[#16A34A]">
                    <ArrowUpRight className="w-3.5 h-3.5 stroke-[2.5]" />
                    {formatDelta(row.deltaPct)}
                  </span>
                )}
                {row.trend === 'down' && (
                  <span className="inline-flex items-center gap-0.5 font-numeric text-[13px] font-bold text-[#F24E1E]">
                    <ArrowDownRight className="w-3.5 h-3.5 stroke-[2.5]" />
                    {formatDelta(row.deltaPct)}
                  </span>
                )}
                {row.trend === 'same' && (
                  <span className="inline-flex items-center gap-0.5 font-numeric text-[12.5px] font-semibold text-[#8A8E96]">
                    <Minus className="w-3 h-3" />
                    0,0%
                  </span>
                )}
                {row.trend === 'new' && (
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[#8A8E96]">
                    Base
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Rodapé Limpo: Progresso + Compartilhar (Stories/GymRats) + Concluir */}
        <div className="px-6 py-4 border-t border-[#161F30]/[0.08] flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenProgress();
            }}
            className="px-3 py-3 rounded-[14px] text-[#161F30] font-display font-semibold text-[12.5px] hover:bg-black/[0.04] active:scale-95 transition-all cursor-pointer"
          >
            Progresso
          </button>
          <button
            type="button"
            onClick={() => setIsShareOpen(true)}
            className="px-3.5 py-3 rounded-[14px] bg-[#161F30] text-white font-display font-semibold text-[12.5px] hover:opacity-92 active:scale-95 transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer"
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

    <WorkoutShareModal
      report={isShareOpen ? report : null}
      onClose={() => setIsShareOpen(false)}
    />
    </>
  );
};
