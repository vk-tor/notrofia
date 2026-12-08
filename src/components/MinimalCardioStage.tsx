import React, { useState, useRef } from 'react';
import { StepperChevron } from './NotrofiaIcons';

interface MinimalCardioStageProps {
  durationMin: number;
  distanceKm?: number;
  intensity: 'Leve' | 'Moderada' | 'Alta';
  isInheritedOpacity: boolean;
  onChangeDuration: (min: number) => void;
  onChangeDistance: (km: number | undefined) => void;
  onChangeIntensity: (lvl: 'Leve' | 'Moderada' | 'Alta') => void;
}

export const MinimalCardioStage: React.FC<MinimalCardioStageProps> = ({
  durationMin,
  distanceKm,
  intensity,
  isInheritedOpacity,
  onChangeDuration,
  onChangeDistance,
  onChangeIntensity,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [rawText, setRawText] = useState('');
  const [showOptional, setShowOptional] = useState(Boolean(distanceKm));
  const [tickKey, setTickKey] = useState(0);
  const [tickDir, setTickDir] = useState<'up' | 'down' | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const stepDuration = (delta: number) => {
    const next = Math.max(1, Math.min(240, durationMin + delta));
    if (next !== durationMin) {
      setTickDir(delta > 0 ? 'up' : 'down');
      setTickKey((k) => k + 1);
      onChangeDuration(next);
    }
  };

  const commitEdit = () => {
    setIsEditing(false);
    const parsed = parseInt(rawText.trim(), 10);
    if (!Number.isNaN(parsed)) {
      onChangeDuration(Math.max(1, Math.min(240, parsed)));
    }
  };

  const opacityClass = isInheritedOpacity ? 'opacity-60' : 'opacity-100';

  return (
    <div className="flex flex-col items-center w-full max-w-[300px] select-none">
      {/* Seletor Central Minimalista de Minutos (mesma linguagem de Reps/Kg sem caixas) */}
      <button
        type="button"
        data-no-swipe="true"
        onClick={() => stepDuration(5)}
        aria-label="Aumentar 5 minutos"
        className="w-24 h-9 flex items-center justify-center text-[var(--nf-subtle)] hover:text-[#F24E1E] active:-translate-y-1 transition-all cursor-pointer"
      >
        <StepperChevron direction="up" className="w-9 h-3.5" />
      </button>

      <div
        data-no-swipe="true"
        onClick={() => {
          if (isEditing) return;
          setRawText(String(durationMin));
          setIsEditing(true);
          setTimeout(() => {
            inputRef.current?.focus();
            inputRef.current?.select();
          }, 10);
        }}
        className={`flex flex-col items-center cursor-pointer transition-opacity duration-200 ${opacityClass}`}
      >
        <div className="h-[62px] flex items-center justify-center overflow-hidden">
          {isEditing ? (
            <input
              ref={inputRef}
              type="text"
              inputMode="numeric"
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              onBlur={commitEdit}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitEdit();
                if (e.key === 'Escape') setIsEditing(false);
              }}
              className="w-28 text-center bg-transparent font-numeric text-[52px] leading-none font-semibold tracking-[-0.04em] text-[var(--nf-ink-strong)] focus:outline-none"
            />
          ) : (
            <span
              key={tickKey}
              className={`font-numeric text-[52px] leading-none font-semibold tracking-[-0.04em] text-[var(--nf-ink-strong)] inline-block ${
                tickDir === 'up' ? 'anim-tick-up' : tickDir === 'down' ? 'anim-tick-down' : ''
              }`}
            >
              {durationMin}
            </span>
          )}
        </div>

        <svg
          viewBox="0 0 80 4"
          className={`w-[74px] h-[4px] mt-2 mb-1 transition-colors ${
            isEditing ? 'text-[#F24E1E]' : 'text-[var(--nf-ink)]/75'
          }`}
          fill="none"
        >
          <line
            x1="4"
            y1="2"
            x2="76"
            y2="2"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeDasharray="4.5 6.5"
          />
        </svg>
      </div>

      <button
        type="button"
        data-no-swipe="true"
        onClick={() => stepDuration(-5)}
        aria-label="Diminuir 5 minutos"
        className="w-24 h-9 flex items-center justify-center text-[var(--nf-subtle)] hover:text-[#F24E1E] active:translate-y-1 transition-all cursor-pointer"
      >
        <StepperChevron direction="down" className="w-9 h-3.5" />
      </button>

      <span
        className={`mt-0.5 font-display text-[17px] font-semibold tracking-[0.01em] text-[var(--nf-ink)] transition-opacity ${opacityClass}`}
      >
        Minutos
      </span>

      {/* Barra Deslizante Hairline Coral (5 min - 120 min) */}
      <div className="w-full max-w-[240px] mt-4 px-1" data-no-swipe="true">
        <input
          type="range"
          min={5}
          max={120}
          step={5}
          value={Math.min(120, Math.max(5, durationMin))}
          onChange={(e) => onChangeDuration(Number(e.target.value))}
          className="w-full h-1.5 rounded-full appearance-none bg-[var(--nf-ink)]/14 accent-[#F24E1E] cursor-pointer"
        />
        <div className="flex items-center justify-center gap-3 mt-2 text-xs font-semibold text-[var(--nf-ink)]/45">
          {[15, 20, 30, 45].map((preset) => (
            <button
              key={preset}
              type="button"
              onClick={() => onChangeDuration(preset)}
              className={`cursor-pointer transition-colors ${
                durationMin === preset ? 'text-[#F24E1E] font-bold' : 'hover:text-[var(--nf-ink)]'
              }`}
            >
              {preset}m
            </button>
          ))}
        </div>
      </div>

      {/* Micro-aditivo opcional "+ km / intensidade" (mesmo padrão do "+ halter / kg") */}
      <div className="mt-3" data-no-swipe="true">
        {!showOptional ? (
          <button
            type="button"
            onClick={() => setShowOptional(true)}
            className="text-[11.5px] font-medium text-[var(--nf-ink)]/45 hover:text-[#F24E1E] transition-colors cursor-pointer"
          >
            + distância / intensidade
          </button>
        ) : (
          <div className="anim-tick-up flex items-center gap-2">
            <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[var(--nf-pill)] text-[var(--nf-ink)] text-xs font-semibold">
              <input
                type="number"
                inputMode="decimal"
                step="0.5"
                placeholder="0,0"
                value={distanceKm ?? ''}
                onChange={(e) =>
                  onChangeDistance(e.target.value ? Number(e.target.value) : undefined)
                }
                className="w-10 bg-transparent text-center font-numeric focus:outline-none"
              />
              <span className="opacity-55">km</span>
            </div>

            <div className="inline-flex items-center rounded-full bg-[var(--nf-pill)] p-0.5 text-[11px] font-semibold">
              {(['Leve', 'Moderada', 'Alta'] as const).map((lvl) => (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => onChangeIntensity(lvl)}
                  className={`px-2 py-0.5 rounded-full transition-colors cursor-pointer ${
                    intensity === lvl ? 'bg-[#F24E1E] text-white' : 'text-[var(--nf-muted)]'
                  }`}
                >
                  {lvl === 'Moderada' ? 'Mod' : lvl}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
