import React from 'react';
import { Flame, Calendar, Upload, Dumbbell } from 'lucide-react';
import type { StreakSummary } from '../services/streakEngine';

interface StreakPopoverProps {
  isOpen: boolean;
  summary: StreakSummary | null;
  onClose: () => void;
  onOpenCalendar: () => void;
  onOpenImporter: () => void;
  onOpenLibrary?: () => void;
}

export const StreakPopover: React.FC<StreakPopoverProps> = ({
  isOpen,
  summary,
  onClose,
  onOpenCalendar,
  onOpenImporter,
  onOpenLibrary,
}) => {
  if (!isOpen || !summary) return null;

  const ruleHint =
    summary.scheduleMode === 'auto-weekly'
      ? 'Descansos fora da agenda mantêm sua sequência'
      : 'Até 1 dia de descanso preserva a sequência';

  return (
    <>
      <div className="fixed inset-0 z-30" onClick={onClose} />
      <div
        style={{ transformOrigin: 'top right' }}
        className="anim-popover absolute top-[72px] right-5 z-40 w-[286px] rounded-[24px] bg-[var(--nf-surface)] text-[var(--nf-ink)] shadow-[0_18px_40px_-8px_rgba(16,20,30,0.28)] ring-1 ring-[var(--nf-ring)] p-4 space-y-3.5"
      >
        {/* Cabeçalho da Streak */}
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div
              className={`w-9 h-9 rounded-full flex items-center justify-center ${
                summary.trainedToday
                  ? 'bg-[#F24E1E]/14 text-[#F24E1E]'
                  : 'bg-[var(--nf-pill)] text-[var(--nf-muted)]'
              }`}
            >
              <Flame
                className="w-4.5 h-4.5"
                fill={summary.trainedToday ? 'currentColor' : 'none'}
              />
            </div>
            <div>
              <div className="font-numeric text-[20px] font-bold leading-none text-[var(--nf-ink)]">
                {summary.currentStreak} {summary.currentStreak === 1 ? 'dia' : 'dias'}
              </div>
              <div className="text-[11px] font-medium text-[var(--nf-muted)] mt-1">
                {summary.trainedToday
                  ? 'Sequência confirmada hoje'
                  : 'Registre 1 série ou cardio hoje'}
              </div>
            </div>
          </div>

          <div className="text-right shrink-0">
            <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--nf-subtle)]">
              Recorde
            </div>
            <div className="font-numeric text-[13px] font-bold text-[var(--nf-ink)]">
              {summary.bestStreak}d
            </div>
          </div>
        </div>

        {/* Faixa da Semana Atual (D S T Q Q S S) */}
        <div className="grid grid-cols-7 gap-1.5 pt-1">
          {summary.weekDays.map((day) => {
            let circleClass = 'bg-[var(--nf-pill)] text-[var(--nf-subtle)]';
            if (day.status === 'workout') {
              circleClass = 'bg-[#F24E1E] text-white font-bold shadow-xs';
            } else if (day.status === 'cardio') {
              circleClass =
                'bg-[#F24E1E]/15 text-[#F24E1E] ring-1.5 ring-[#F24E1E] font-bold';
            } else if (day.status === 'today_pending') {
              circleClass =
                'bg-transparent ring-1.5 ring-dashed ring-[#F24E1E]/75 text-[var(--nf-ink)] font-bold';
            } else if (day.status === 'missed') {
              circleClass =
                'bg-transparent ring-1 ring-dashed ring-[var(--nf-subtle)]/40 text-[var(--nf-subtle)]';
            } else if (day.status === 'future') {
              circleClass = 'bg-transparent text-[var(--nf-faint)]';
            }

            return (
              <div key={day.date} className="flex flex-col items-center gap-1">
                <div
                  title={day.workoutName || day.date}
                  className={`w-7 h-7 rounded-full font-display text-[11px] flex items-center justify-center transition-colors ${circleClass}`}
                >
                  {day.letter}
                </div>
                {day.status === 'cardio' ? (
                  <span className="w-1 h-1 rounded-full bg-[#F24E1E]" />
                ) : day.isToday ? (
                  <span className="w-1 h-1 rounded-full bg-[var(--nf-ink)]/45" />
                ) : (
                  <span className="w-1 h-1" />
                )}
              </div>
            );
          })}
        </div>

        <p className="text-[11px] text-[var(--nf-subtle)] leading-snug">{ruleHint}</p>

        {/* Ações Rápidas */}
        <div className="pt-2.5 border-t border-[var(--nf-hairline)] flex items-center justify-between text-[12px] font-bold">
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenCalendar();
            }}
            className="inline-flex items-center gap-1.5 text-[var(--nf-ink)] hover:text-[#F24E1E] transition-colors cursor-pointer"
          >
            <Calendar className="w-3.5 h-3.5" />
            Calendário
          </button>

          {onOpenLibrary && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenLibrary();
              }}
              className="inline-flex items-center gap-1.5 text-[#F24E1E] hover:opacity-80 transition-opacity cursor-pointer"
            >
              <Dumbbell className="w-3.5 h-3.5" />
              Biblioteca
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenImporter();
            }}
            className="inline-flex items-center gap-1.5 text-[var(--nf-muted)] hover:text-[var(--nf-ink)] transition-colors cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5" />
            Importar
          </button>
        </div>
      </div>
    </>
  );
};
