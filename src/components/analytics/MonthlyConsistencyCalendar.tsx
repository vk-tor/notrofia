import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Share2, Flame } from 'lucide-react';
import type { MonthlySessionEntry } from '../../services/analyticsEngine';
import type { ScheduleMode } from '../../types/models';
import { formatFullDatePT, formatLocalDateISO } from '../../utils/text';

interface MonthlyConsistencyCalendarProps {
  sessionsByDate: Record<string, MonthlySessionEntry>;
  scheduledWeekdays: number[];
  scheduleMode: ScheduleMode;
  firstSessionDate: string;
  onShareSession: (sessionId: string) => void;
}

const WEEKDAY_HEADERS = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];
const MONTHS_FULL_PT = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

export const MonthlyConsistencyCalendar: React.FC<MonthlyConsistencyCalendarProps> = ({
  sessionsByDate,
  scheduledWeekdays,
  scheduleMode,
  firstSessionDate,
  onShareSession,
}) => {
  const now = useMemo(() => new Date(), []);
  const todayISO = useMemo(() => formatLocalDateISO(now), [now]);

  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth()); // 0..11
  const [selectedDate, setSelectedDate] = useState<string | null>(() =>
    sessionsByDate[todayISO] ? todayISO : null
  );

  const isCurrentMonth =
    viewYear === now.getFullYear() && viewMonth === now.getMonth();

  const shiftMonth = (delta: -1 | 1) => {
    const dt = new Date(viewYear, viewMonth + delta, 1);
    if (
      dt.getFullYear() > now.getFullYear() ||
      (dt.getFullYear() === now.getFullYear() && dt.getMonth() > now.getMonth())
    ) {
      return;
    }
    setViewYear(dt.getFullYear());
    setViewMonth(dt.getMonth());
    setSelectedDate(null);
  };

  const calendarCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const startOffset = firstDay.getDay(); // 0=Dom..6=Sáb
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const scheduledSet = new Set(scheduledWeekdays);

    const cells: Array<{
      key: string;
      dayNum?: number;
      iso?: string;
      entry?: MonthlySessionEntry;
      isToday?: boolean;
      isFuture?: boolean;
      isMissed?: boolean;
    }> = [];

    for (let i = 0; i < startOffset; i++) {
      cells.push({ key: `pad-${i}` });
    }

    for (let day = 1; day <= daysInMonth; day++) {
      const dt = new Date(viewYear, viewMonth, day, 12, 0, 0);
      const iso = formatLocalDateISO(dt);
      const entry = sessionsByDate[iso];
      const isFuture = iso > todayISO;
      const isToday = iso === todayISO;
      const isMissed =
        !entry &&
        !isFuture &&
        !isToday &&
        iso >= firstSessionDate &&
        scheduleMode === 'auto-weekly' &&
        scheduledSet.has(dt.getDay());

      cells.push({
        key: iso,
        dayNum: day,
        iso,
        entry,
        isToday,
        isFuture,
        isMissed,
      });
    }

    return cells;
  }, [viewYear, viewMonth, sessionsByDate, scheduledWeekdays, scheduleMode, firstSessionDate, todayISO]);

  const selectedEntry = selectedDate ? sessionsByDate[selectedDate] : undefined;

  return (
    <section className="py-5 space-y-4">
      {/* Cabeçalho do Mês com Navegação Horizontal */}
      <div className="flex items-center justify-between">
        <h3 className="font-display text-[15px] font-bold tracking-[-0.02em] text-[var(--nf-ink)]">
          {MONTHS_FULL_PT[viewMonth]} {viewYear}
        </h3>

        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            aria-label="Mês anterior"
            className="w-7 h-7 rounded-full flex items-center justify-center text-[var(--nf-muted)] hover:text-[var(--nf-ink)] hover:bg-[var(--nf-ink)]/[0.05] active:scale-90 transition-all cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={isCurrentMonth}
            onClick={() => shiftMonth(1)}
            aria-label="Próximo mês"
            className={`w-7 h-7 rounded-full flex items-center justify-center transition-all ${
              isCurrentMonth
                ? 'text-[var(--nf-faint)] cursor-default'
                : 'text-[var(--nf-muted)] hover:text-[var(--nf-ink)] hover:bg-[var(--nf-ink)]/[0.05] active:scale-90 cursor-pointer'
            }`}
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Dias da Semana */}
      <div className="grid grid-cols-7 gap-1 text-center">
        {WEEKDAY_HEADERS.map((letter, idx) => (
          <div
            key={idx}
            className="text-[10px] font-bold uppercase tracking-wider text-[var(--nf-subtle)] pb-1"
          >
            {letter}
          </div>
        ))}

        {/* Dias Numerados (1-31) */}
        {calendarCells.map((cell) => {
          if (!cell.dayNum || !cell.iso) {
            return <div key={cell.key} className="h-9" />;
          }

          const isSelected = selectedDate === cell.iso;
          const entry = cell.entry;

          let markerClass =
            'text-[var(--nf-ink)] hover:bg-[var(--nf-ink)]/[0.04]';
          if (cell.isFuture) {
            markerClass = 'text-[var(--nf-faint)] cursor-default';
          } else if (entry?.status === 'full' || entry?.status === 'free') {
            markerClass =
              'bg-[#16A34A] dark:bg-[#22C55E] text-white font-bold shadow-xs';
          } else if (entry?.status === 'partial') {
            markerClass =
              'bg-[#F59E0B]/20 text-[#B45309] dark:text-[#FBBF24] ring-1 ring-[#F59E0B]/70 font-bold';
          } else if (entry?.status === 'cardio') {
            markerClass =
              'bg-[#F24E1E]/15 text-[#F24E1E] ring-1 ring-[#F24E1E]/75 font-bold';
          } else if (cell.isMissed) {
            markerClass =
              'border border-dashed border-[var(--nf-subtle)]/40 text-[var(--nf-subtle)]';
          } else {
            markerClass = 'text-[var(--nf-muted)] hover:bg-[var(--nf-ink)]/[0.04]';
          }

          return (
            <button
              key={cell.key}
              type="button"
              disabled={cell.isFuture}
              onClick={() => setSelectedDate(isSelected ? null : cell.iso!)}
              className="h-9 flex flex-col items-center justify-center relative cursor-pointer disabled:cursor-default"
            >
              <span
                className={`w-8 h-8 rounded-full font-numeric text-[12.5px] flex items-center justify-center transition-transform ${markerClass} ${
                  cell.isToday && !entry
                    ? 'ring-1.5 ring-[#F24E1E] text-[#F24E1E] font-bold'
                    : ''
                } ${isSelected ? 'ring-2 ring-[var(--nf-ink)] ring-offset-2 ring-offset-[var(--nf-canvas)] scale-105' : ''}`}
              >
                {cell.dayNum}
              </span>
            </button>
          );
        })}
      </div>

      {/* Resumo Discreto ao Tocar em Qualquer Dia */}
      {selectedDate && (
        <div className="pt-2.5 border-t border-[var(--nf-hairline)] flex items-center justify-between gap-2 text-[12px]">
          <div className="min-w-0">
            <div className="font-semibold text-[var(--nf-ink)] truncate">
              {formatFullDatePT(selectedDate)}
            </div>
            <div className="font-numeric text-[11.5px] text-[var(--nf-muted)] mt-0.5 flex items-center gap-1.5">
              {selectedEntry ? (
                selectedEntry.status === 'cardio' ? (
                  <>
                    <Flame className="w-3 h-3 text-[#F24E1E] shrink-0" />
                    <span>
                      {selectedEntry.workoutName} · {selectedEntry.totalCardioMin} min
                    </span>
                  </>
                ) : (
                  <span>
                    {selectedEntry.workoutName} · {selectedEntry.setsCount} séries
                    {selectedEntry.totalVolumeKg > 0
                      ? ` · ${selectedEntry.totalVolumeKg.toLocaleString('pt-BR')} kg`
                      : ''}
                    {selectedEntry.skippedCount > 0
                      ? ` · ${selectedEntry.skippedCount} pulado`
                      : ''}
                  </span>
                )
              ) : (
                <span>Dia de descanso</span>
              )}
            </div>
          </div>

          {selectedEntry && (
            <button
              type="button"
              onClick={() => onShareSession(selectedEntry.sessionId)}
              className="shrink-0 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[var(--nf-pill)] text-[var(--nf-ink)] hover:text-[#F24E1E] text-[11px] font-bold active:scale-95 transition-all cursor-pointer"
            >
              <Share2 className="w-3 h-3" />
              Compartilhar
            </button>
          )}
        </div>
      )}

      {/* Legenda Limpa */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[10.5px] font-medium text-[var(--nf-subtle)]">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#16A34A] dark:bg-[#22C55E]" /> Completo
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#F59E0B]/30 ring-1 ring-[#F59E0B]" />{' '}
          Parcial
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#F24E1E]/20 ring-1 ring-[#F24E1E]" />{' '}
          Só Cardio
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full border border-dashed border-[var(--nf-subtle)]/55" />{' '}
          Falta
        </span>
      </div>
    </section>
  );
};
