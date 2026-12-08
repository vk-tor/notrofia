import React, { useState, useRef, useEffect } from 'react';
import { StepperChevron } from './NotrofiaIcons';

interface MinimalNumberColumnProps {
  label: 'Reps' | 'Kg' | 'Placas';
  value: number;
  isDecimal?: boolean;
  step?: number;
  isZeroPlaceholder?: boolean;
  isInheritedOpacity?: boolean;
  onChange: (newValue: number) => void;
  onToggleUnit?: () => void;
  extraKg?: number;
  onChangeExtraKg?: (newExtraKg: number) => void;
}

export const MinimalNumberColumn: React.FC<MinimalNumberColumnProps> = ({
  label,
  value,
  isDecimal = false,
  step = 1,
  isZeroPlaceholder = false,
  isInheritedOpacity = false,
  onChange,
  onToggleUnit,
  extraKg = 0,
  onChangeExtraKg,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [rawText, setRawText] = useState('');
  const [tickAnim, setTickAnim] = useState<'up' | 'down' | null>(null);
  const [tickKey, setTickKey] = useState(0);
  const [unitPopKey, setUnitPopKey] = useState(0);
  const [showExtraControl, setShowExtraControl] = useState(extraKg > 0);

  const inputRef = useRef<HTMLInputElement>(null);
  const dragStartY = useRef<number | null>(null);
  const dragStartVal = useRef<number>(value);
  const lastEmittedVal = useRef<number>(value);
  const hasDragged = useRef<boolean>(false);
  const latestValRef = useRef<number>(value);
  const holdTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const holdIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    latestValRef.current = value;
  }, [value]);

  useEffect(() => {
    setShowExtraControl(extraKg > 0);
  }, [extraKg, label]);

  // Limpa timers de hold-to-repeat no unmount
  useEffect(() => {
    return () => stopHold();
  }, []);

  const triggerTick = (dir: 'up' | 'down') => {
    setTickAnim(dir);
    setTickKey((k) => k + 1);
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      navigator.vibrate(6);
    }
  };

  const applyStep = (dir: 1 | -1) => {
    const base = latestValRef.current;
    const next = Math.max(0, +(base + dir * step).toFixed(1));
    if (next !== base) {
      triggerTick(dir > 0 ? 'up' : 'down');
      onChange(next);
    }
  };

  const startHold = (dir: 1 | -1) => {
    applyStep(dir);
    stopHold();
    holdTimeoutRef.current = setTimeout(() => {
      holdIntervalRef.current = setInterval(() => {
        applyStep(dir);
      }, 85);
    }, 320);
  };

  const stopHold = () => {
    if (holdTimeoutRef.current) {
      clearTimeout(holdTimeoutRef.current);
      holdTimeoutRef.current = null;
    }
    if (holdIntervalRef.current) {
      clearInterval(holdIntervalRef.current);
      holdIntervalRef.current = null;
    }
  };

  const formatDisplayValue = () => {
    if (isZeroPlaceholder && value === 0) {
      return isDecimal ? '00,0' : '00';
    }
    if (isDecimal) {
      return value.toFixed(1).replace('.', ',');
    }
    return Number.isInteger(value) ? String(value) : value.toFixed(1).replace('.', ',');
  };

  const handlePointerDown = (e: React.PointerEvent) => {
    if (isEditing) return;
    dragStartY.current = e.clientY;
    dragStartVal.current = value;
    lastEmittedVal.current = value;
    hasDragged.current = false;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (dragStartY.current === null || isEditing) return;
    const deltaY = dragStartY.current - e.clientY;
    if (Math.abs(deltaY) > 10) {
      hasDragged.current = true;
      setIsDragging(true);
      const stepsDelta = Math.trunc(deltaY / 16);
      const nextVal = Math.max(0, +(dragStartVal.current + stepsDelta * step).toFixed(1));
      if (nextVal !== lastEmittedVal.current) {
        triggerTick(nextVal > lastEmittedVal.current ? 'up' : 'down');
        lastEmittedVal.current = nextVal;
        onChange(nextVal);
      }
    }
  };

  const handlePointerUp = () => {
    const wasDrag = hasDragged.current;
    dragStartY.current = null;
    hasDragged.current = false;
    setIsDragging(false);

    if (!wasDrag && !isEditing) {
      setRawText(value === 0 ? '' : isDecimal ? value.toFixed(1).replace('.', ',') : String(value));
      setIsEditing(true);
      setTimeout(() => {
        inputRef.current?.focus();
        inputRef.current?.select();
      }, 10);
    }
  };

  const commitEdit = () => {
    setIsEditing(false);
    const cleaned = rawText.replace(',', '.').trim();
    if (cleaned === '') {
      onChange(0);
      return;
    }
    const parsed = parseFloat(cleaned);
    if (!Number.isNaN(parsed)) {
      onChange(Math.max(0, +parsed.toFixed(1)));
    }
  };

  const contentOpacityClass = isInheritedOpacity ? 'opacity-60' : 'opacity-100';
  const hasExtraKg = label === 'Placas' && (extraKg > 0 || showExtraControl);

  return (
    <div className="relative flex flex-col items-center justify-center w-full select-none">
      {/* Seta Superior Escultural (^) com suporte a toque contínuo (hold-to-repeat) */}
      <button
        type="button"
        data-no-swipe="true"
        onPointerDown={(e) => {
          e.preventDefault();
          startHold(1);
        }}
        onPointerUp={stopHold}
        onPointerLeave={stopHold}
        onPointerCancel={stopHold}
        aria-label={`Aumentar ${label}`}
        className="w-24 h-9 flex items-center justify-center text-[var(--nf-subtle)] hover:text-[#F24E1E] active:-translate-y-1 active:scale-110 transition-all cursor-pointer touch-none"
      >
        <StepperChevron direction="up" className="w-9 h-3.5" />
      </button>

      {/* Bloco do Número Grande + Linha Tracejada */}
      <div
        data-no-swipe="true"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className={`flex flex-col items-center cursor-ns-resize transition-opacity duration-200 touch-none ${contentOpacityClass}`}
      >
        <div className="h-[62px] flex items-center justify-center overflow-hidden">
          {isEditing ? (
            <input
              ref={inputRef}
              type="text"
              inputMode={isDecimal ? 'decimal' : 'numeric'}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              onBlur={commitEdit}
              onKeyDown={(e) => {
                if (e.key === 'Enter') commitEdit();
                if (e.key === 'Escape') setIsEditing(false);
              }}
              placeholder={isDecimal ? '00,0' : '00'}
              className="w-[118px] text-center bg-transparent font-numeric text-[52px] leading-none font-semibold tracking-[-0.04em] text-[var(--nf-ink-strong)] focus:outline-none"
            />
          ) : (
            <span
              key={tickKey}
              className={`font-numeric text-[52px] leading-none font-semibold tracking-[-0.04em] text-[var(--nf-ink-strong)] inline-block ${
                tickAnim === 'up' ? 'anim-tick-up' : tickAnim === 'down' ? 'anim-tick-down' : ''
              }`}
            >
              {formatDisplayValue()}
            </span>
          )}
        </div>

        {/* Linha tracejada arquitetural (acende em coral durante edição ou arraste) */}
        <svg
          viewBox="0 0 80 4"
          className={`w-[74px] h-[4px] mt-2 mb-1 transition-colors duration-200 ${
            isEditing || isDragging ? 'text-[#F24E1E]' : 'text-[var(--nf-ink)]/75'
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

      {/* Seta Inferior Escultural (v) com suporte a toque contínuo */}
      <button
        type="button"
        data-no-swipe="true"
        onPointerDown={(e) => {
          e.preventDefault();
          startHold(-1);
        }}
        onPointerUp={stopHold}
        onPointerLeave={stopHold}
        onPointerCancel={stopHold}
        aria-label={`Diminuir ${label}`}
        className="w-24 h-9 flex items-center justify-center text-[var(--nf-subtle)] hover:text-[#F24E1E] active:translate-y-1 active:scale-110 transition-all cursor-pointer touch-none"
      >
        <StepperChevron direction="down" className="w-9 h-3.5" />
      </button>

      {/* Label de Unidade — Alternância animada Kg <-> Placas */}
      {onToggleUnit ? (
        <button
          type="button"
          onClick={() => {
            setUnitPopKey((k) => k + 1);
            onToggleUnit();
          }}
          title="Toque para alternar entre Kg e Placas"
          className={`group mt-0.5 inline-flex items-center gap-1 font-display text-[17px] font-semibold tracking-[0.01em] text-[var(--nf-ink)] hover:text-[#F24E1E] active:scale-95 transition-all cursor-pointer ${contentOpacityClass}`}
        >
          <span
            key={unitPopKey}
            className="anim-tick-up border-b border-dotted border-[var(--nf-ink)]/30 group-hover:border-[#F24E1E]"
          >
            {label}
          </span>
        </button>
      ) : (
        <span
          className={`mt-0.5 font-display text-[17px] font-semibold tracking-[0.01em] text-[var(--nf-ink)] transition-opacity duration-200 ${contentOpacityClass}`}
        >
          {label}
        </span>
      )}

      {/* Micro-aditivo '+ halter / kg' (exclusivo do modo Placas) */}
      {label === 'Placas' && onChangeExtraKg && (
        <div className="absolute top-full mt-1.5 flex items-center justify-center anim-tick-up">
          {!hasExtraKg ? (
            <button
              type="button"
              onClick={() => {
                setShowExtraControl(true);
                onChangeExtraKg(2);
              }}
              className="text-[11px] font-medium text-[var(--nf-ink)]/45 hover:text-[#F24E1E] transition-colors whitespace-nowrap cursor-pointer"
            >
              + halter / kg
            </button>
          ) : (
            <div
              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F24E1E]/12 text-[#F24E1E] text-[11.5px] font-semibold tabular-nums transition-opacity ${
                isInheritedOpacity ? 'opacity-70' : 'opacity-100'
              }`}
            >
              <button
                type="button"
                onClick={() => {
                  const next = Math.max(0, +(extraKg - 1).toFixed(1));
                  onChangeExtraKg(next);
                  if (next === 0) setShowExtraControl(false);
                }}
                className="px-0.5 hover:opacity-60 active:scale-90 cursor-pointer"
              >
                −
              </button>
              <span className="whitespace-nowrap">
                +{Number.isInteger(extraKg) ? extraKg : extraKg.toFixed(1).replace('.', ',')} kg
              </span>
              <button
                type="button"
                onClick={() => onChangeExtraKg(+(extraKg + 1).toFixed(1))}
                className="px-0.5 hover:opacity-60 active:scale-90 cursor-pointer"
              >
                +
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
