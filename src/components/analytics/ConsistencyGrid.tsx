import React, { useState } from 'react';
import type { HeatmapCell } from '../../services/analyticsEngine';
import { formatFullDatePT } from '../../utils/text';

interface ConsistencyGridProps {
  weeks: HeatmapCell[][];
  sessionsLast30Days: number;
  currentStreakDays: number;
  totalSessions: number;
}

const WEEKDAY_LETTERS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

const STATUS_STYLE: Record<HeatmapCell['status'], string> = {
  full: 'bg-[#16A34A]',
  partial: 'bg-[#F59E0B]',
  rest: 'bg-[#E5E3DC]',
  missed: 'bg-transparent border border-dashed border-[#161F30]/35',
  future: 'bg-black/[0.03]',
};

const STATUS_LABEL: Record<HeatmapCell['status'], string> = {
  full: 'Completo',
  partial: 'Parcial',
  rest: 'Descanso',
  missed: 'Falta',
  future: 'Futuro',
};

export const ConsistencyGrid: React.FC<ConsistencyGridProps> = ({
  weeks,
  sessionsLast30Days,
  currentStreakDays,
  totalSessions,
}) => {
  const [selectedCell, setSelectedCell] = useState<HeatmapCell | null>(null);

  return (
    <section className="py-5 space-y-4">
      {/* Faixa Editorial de KPIs */}
      <div className="flex items-end justify-between gap-2">
        <div>
          <h3 className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#8A8E96]">
            Consistência · 12 sem
          </h3>
        </div>

        <div className="flex items-baseline gap-4">
          <div className="text-right">
            <span className="font-numeric text-[18px] font-bold text-[#F24E1E] leading-none">
              {sessionsLast30Days}
            </span>
            <span className="text-[10.5px] font-semibold text-[#8A8E96] ml-1">30d</span>
          </div>
          <div className="text-right">
            <span className="font-numeric text-[18px] font-bold text-[#161F30] leading-none">
              {currentStreakDays}
            </span>
            <span className="text-[10.5px] font-semibold text-[#8A8E96] ml-1">seq</span>
          </div>
          <div className="text-right">
            <span className="font-numeric text-[18px] font-bold text-[#161F30] leading-none">
              {totalSessions}
            </span>
            <span className="text-[10.5px] font-semibold text-[#8A8E96] ml-1">total</span>
          </div>
        </div>
      </div>

      {/* Grade Direta no Papel #FAF9F5 */}
      <div className="flex items-start gap-1.5 overflow-x-auto pb-0.5">
        <div className="grid grid-rows-7 gap-[4px] pt-[1px] shrink-0">
          {WEEKDAY_LETTERS.map((l, i) => (
            <span
              key={i}
              className="h-[15px] text-[9.5px] font-bold text-[#9A9DA6] flex items-center justify-center w-3"
            >
              {l}
            </span>
          ))}
        </div>

        <div className="flex-1 grid grid-cols-12 gap-[4px]">
          {weeks.map((week, wIdx) => (
            <div key={wIdx} className="grid grid-rows-7 gap-[4px]">
              {week.map((cell) => {
                const isSelected = selectedCell?.date === cell.date;
                return (
                  <button
                    key={cell.date}
                    type="button"
                    disabled={cell.status === 'future'}
                    onClick={() => setSelectedCell(cell)}
                    title={`${cell.date} — ${cell.workoutName || STATUS_LABEL[cell.status]}`}
                    className={`w-full aspect-square max-h-[15px] rounded-[4px] transition-transform cursor-pointer ${
                      STATUS_STYLE[cell.status]
                    } ${isSelected ? 'ring-2 ring-[#F24E1E] ring-offset-1 scale-110' : ''}`}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Detalhe discreto ao tocar em um dia */}
      {selectedCell && (
        <div className="flex items-center justify-between text-[12px] pt-1 text-[#161F30]">
          <span className="font-semibold">{formatFullDatePT(selectedCell.date)}</span>
          <span className="font-medium text-[#6E727B]">
            {selectedCell.workoutName
              ? `${selectedCell.workoutName}${
                  selectedCell.skippedCount
                    ? ` · ${selectedCell.skippedCount} pulado`
                    : ' · Completo'
                }`
              : STATUS_LABEL[selectedCell.status]}
          </span>
        </div>
      )}

      {/* Legenda minimalista */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] font-medium text-[#8A8E96]">
        <span className="inline-flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-[3px] bg-[#16A34A]" /> Completo
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-[3px] bg-[#F59E0B]" /> Parcial
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-[3px] bg-[#E5E3DC]" /> Descanso
        </span>
        <span className="inline-flex items-center gap-1">
          <span className="w-2.5 h-2.5 rounded-[3px] border border-dashed border-[#161F30]/40" />{' '}
          Falta
        </span>
      </div>
    </section>
  );
};
