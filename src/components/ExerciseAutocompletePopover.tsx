import React from 'react';
import type { ExerciseSearchResult } from '../hooks/useExerciseSearch';

interface ExerciseAutocompletePopoverProps {
  results: ExerciseSearchResult[];
  query: string;
  onSelect: (item: ExerciseSearchResult) => void;
}

export const ExerciseAutocompletePopover: React.FC<ExerciseAutocompletePopoverProps> = ({
  results,
  query,
  onSelect,
}) => {
  if (results.length === 0) return null;

  return (
    <div className="anim-popover absolute top-full left-1/2 -translate-x-1/2 mt-2 w-[308px] max-h-56 overflow-y-auto rounded-2xl bg-[var(--nf-surface)] shadow-[0_14px_34px_-6px_rgba(16,20,30,0.28)] ring-1 ring-[var(--nf-ring)] p-1.5 z-40">
      <div className="px-2.5 py-1 flex items-center justify-between text-[11px] font-semibold text-[var(--nf-subtle)]">
        <span>{query.trim() ? 'Sugestões do catálogo PT-BR' : 'Recentes e populares'}</span>
        <span>Enter p/ nome livre</span>
      </div>
      <div className="space-y-0.5">
        {results.map((item) => (
          <button
            key={item.key}
            type="button"
            onMouseDown={(e) => {
              e.preventDefault();
              onSelect(item);
            }}
            className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-left hover:bg-[var(--nf-pill)]/60 active:bg-[var(--nf-pill)] transition-colors cursor-pointer"
          >
            <div className="min-w-0">
              <div className="font-display text-[13.5px] font-bold text-[var(--nf-ink)] truncate">
                {item.name}
              </div>
              <div className="text-[11px] font-medium text-[var(--nf-muted)] truncate">
                {item.muscleLabel}
              </div>
            </div>
            <span
              className={`shrink-0 px-2 py-0.5 rounded-full text-[10.5px] font-bold ${
                item.type === 'cardio'
                  ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                  : item.source === 'user'
                  ? 'bg-[#F24E1E]/14 text-[#F24E1E]'
                  : 'bg-[var(--nf-pill)] text-[var(--nf-muted)]'
              }`}
            >
              {item.type === 'cardio' ? 'Cardio' : item.source === 'user' ? 'Seu' : 'Catálogo'}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
};
