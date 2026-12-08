import React from 'react';
import type { SkippedStat } from '../../services/analyticsEngine';

interface SkippedTrackerProps {
  stats: SkippedStat[];
}

export const SkippedTracker: React.FC<SkippedTrackerProps> = ({ stats }) => {
  if (stats.length === 0) return null;

  return (
    <section className="py-5 space-y-3.5">
      <div className="flex items-baseline justify-between">
        <h3 className="text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--nf-subtle)]">
          Mais Pulados
        </h3>
        <span className="font-numeric text-[11px] font-bold text-[#F24E1E]">
          {stats.length} alerta{stats.length > 1 ? 's' : ''}
        </span>
      </div>

      <div className="space-y-3">
        {stats.map((item) => (
          <div key={`${item.workoutName}-${item.userExerciseId}`} className="space-y-1.5">
            <div className="flex items-baseline justify-between text-[12.5px]">
              <div className="min-w-0 pr-2 truncate">
                <span className="font-display font-bold text-[var(--nf-ink)]">
                  {item.exerciseName}
                </span>
                <span className="text-[var(--nf-subtle)] ml-1.5 text-[11.5px]">
                  {item.workoutName}
                </span>
              </div>
              <span className="font-numeric font-bold text-[#F24E1E] shrink-0 text-[12px]">
                {item.omissionRatePct}%{' '}
                <span className="text-[var(--nf-subtle)] font-semibold">
                  ({item.skippedCount}/{item.plannedCount})
                </span>
              </span>
            </div>
            <div className="h-[3px] w-full rounded-full bg-[var(--nf-ink)]/[0.09] overflow-hidden">
              <div
                style={{ width: `${item.omissionRatePct}%` }}
                className={`h-full rounded-full transition-all ${
                  item.omissionRatePct >= 50 ? 'bg-[#F24E1E]' : 'bg-[#F59E0B]'
                }`}
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};
