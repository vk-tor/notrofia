import React from 'react';
import { Link2, Check, X } from 'lucide-react';
import {
  dismissLazyLink,
  linkUserExerciseToCatalog,
  type LazyLinkSuggestion,
} from '../../services/fuzzyLinker';
import { translateMuscle } from '../../utils/text';

interface LazyLinkerBannerProps {
  suggestions: LazyLinkSuggestion[];
  onUpdated: () => Promise<void>;
}

export const LazyLinkerBanner: React.FC<LazyLinkerBannerProps> = ({
  suggestions,
  onUpdated,
}) => {
  if (suggestions.length === 0) return null;

  const first = suggestions[0];
  const muscles = first.bestMatch.primaryMuscles.map(translateMuscle).join(', ');

  return (
    <div className="py-4 border-b border-[var(--nf-hairline)] space-y-2.5">
      <div className="flex items-start gap-2.5">
        <Link2 className="w-4 h-4 text-[#F24E1E] shrink-0 mt-0.5" />
        <div className="min-w-0">
          <div className="text-[10.5px] font-bold uppercase tracking-[0.09em] text-[#F24E1E]">
            Vínculo sugerido ({suggestions.length})
          </div>
          <p className="text-[12.5px] text-[var(--nf-ink)] leading-snug mt-0.5">
            <strong>{first.userExercise.customName}</strong> →{' '}
            <strong>{first.bestMatch.namePt}</strong>
            {muscles ? <span className="text-[var(--nf-subtle)]"> ({muscles})</span> : null}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={async () => {
            await linkUserExerciseToCatalog(first.userExercise.id, first.bestMatch.id);
            await onUpdated();
          }}
          className="px-3.5 py-1.5 rounded-full bg-[#F24E1E] text-white text-xs font-bold inline-flex items-center gap-1 active:scale-95 transition-transform cursor-pointer"
        >
          <Check className="w-3.5 h-3.5 stroke-[2.5]" />
          Vincular
        </button>
        <button
          type="button"
          onClick={async () => {
            await dismissLazyLink(first.userExercise.id);
            await onUpdated();
          }}
          className="px-3 py-1.5 rounded-full text-[var(--nf-subtle)] hover:text-[var(--nf-ink)] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer"
        >
          <X className="w-3.5 h-3.5" />
          Ignorar
        </button>
      </div>

      {first.alternatives.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <span className="text-[var(--nf-subtle)] font-semibold">Ou:</span>
          {first.alternatives.slice(0, 2).map((alt) => (
            <button
              key={alt.id}
              type="button"
              onClick={async () => {
                await linkUserExerciseToCatalog(first.userExercise.id, alt.id);
                await onUpdated();
              }}
              className="font-semibold text-[var(--nf-ink)] underline decoration-[var(--nf-hairline)] hover:text-[#F24E1E] cursor-pointer"
            >
              {alt.namePt}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
