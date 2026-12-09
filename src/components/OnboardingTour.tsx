import React, { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { useTheme } from '../hooks/useTheme';

export const ONBOARDING_STORAGE_KEY = 'notrofia-onboarding-done';

interface OnboardingTourProps {
  containerRef: React.RefObject<HTMLDivElement | null>;
  hasRoutineDefined: boolean;
  onFinish: () => void;
  onOpenLibrary?: () => void;
}

interface TourStepDef {
  target: string;
  padX: number;
  padTop: number;
  padBottom: number;
  radius: number;
  title: string;
  body: string;
  showLibraryCta?: boolean;
}

interface SpotlightMetrics {
  containerWidth: number;
  containerHeight: number;
  x: number;
  y: number;
  width: number;
  height: number;
  radius: number;
}

/**
 * Seta orgânica em traço contínuo ligando a anotação editorial diretamente ao alvo.
 */
function buildHandDrawnArrow(
  spot: SpotlightMetrics,
  placeBelow: boolean
): { curve: string; head: string } {
  const targetX = Math.max(28, Math.min(spot.containerWidth - 28, spot.x + spot.width / 2));

  if (placeBelow) {
    const anchorX = Math.max(56, Math.min(spot.containerWidth - 56, targetX - 52));
    const startY = spot.y + spot.height + 50;
    const endY = spot.y + spot.height + 10;
    const ctrlX = (anchorX + targetX) / 2 - 14;
    const ctrlY = (startY + endY) / 2 + 4;

    const angle = Math.atan2(endY - ctrlY, targetX - ctrlX);
    const headLen = 8.5;
    const h1x = targetX - headLen * Math.cos(angle - 0.52);
    const h1y = endY - headLen * Math.sin(angle - 0.52);
    const h2x = targetX - headLen * Math.cos(angle + 0.52);
    const h2y = endY - headLen * Math.sin(angle + 0.52);

    return {
      curve: `M ${anchorX.toFixed(1)} ${startY.toFixed(1)} Q ${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} ${targetX.toFixed(1)} ${endY.toFixed(1)}`,
      head: `M ${h1x.toFixed(1)} ${h1y.toFixed(1)} L ${targetX.toFixed(1)} ${endY.toFixed(1)} L ${h2x.toFixed(1)} ${h2y.toFixed(1)}`,
    };
  }

  const anchorX = Math.max(64, Math.min(spot.containerWidth - 56, targetX - 88));
  const startY = spot.y - 52;
  const endY = spot.y - 10;
  const ctrlX = (anchorX + targetX) / 2 + 16;
  const ctrlY = (startY + endY) / 2 - 4;

  const angle = Math.atan2(endY - ctrlY, targetX - ctrlX);
  const headLen = 8.5;
  const h1x = targetX - headLen * Math.cos(angle - 0.52);
  const h1y = endY - headLen * Math.sin(angle - 0.52);
  const h2x = targetX - headLen * Math.cos(angle + 0.52);
  const h2y = endY - headLen * Math.sin(angle + 0.52);

  return {
    curve: `M ${anchorX.toFixed(1)} ${startY.toFixed(1)} Q ${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} ${targetX.toFixed(1)} ${endY.toFixed(1)}`,
    head: `M ${h1x.toFixed(1)} ${h1y.toFixed(1)} L ${targetX.toFixed(1)} ${endY.toFixed(1)} L ${h2x.toFixed(1)} ${h2y.toFixed(1)}`,
  };
}

export const OnboardingTour: React.FC<OnboardingTourProps> = ({
  containerRef,
  hasRoutineDefined,
  onFinish,
  onOpenLibrary,
}) => {
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';
  const [stepIndex, setStepIndex] = useState(0);
  const [spot, setSpot] = useState<SpotlightMetrics | null>(null);

  const steps: TourStepDef[] = [
    {
      target: 'exercise-area',
      padX: 14,
      padTop: 10,
      padBottom: 14,
      radius: 18,
      title: 'Escolha o exercício',
      body: hasRoutineDefined
        ? 'Toque aqui para trocar de exercício ou deslize para o lado para seguir sua ficha.'
        : 'Toque aqui para digitar o exercício. Se ainda não tem ficha, escolha um treino pronto.',
      showLibraryCta: !hasRoutineDefined && Boolean(onOpenLibrary),
    },
    {
      target: 'metrics-area',
      padX: 6,
      padTop: 6,
      padBottom: 18,
      radius: 22,
      title: 'Coloque reps e peso',
      body: 'Use as setas ou toque direto no número. Toque em Kg se o aparelho for em placas.',
    },
    {
      target: 'register-cta',
      padX: 8,
      padTop: 8,
      padBottom: 8,
      radius: 18,
      title: 'Toque para salvar',
      body: 'Cada toque registra uma série. No topo ficam seu histórico, ajustes e suas fichas.',
    },
  ];

  const currentStep = steps[stepIndex];
  const isLastStep = stepIndex === steps.length - 1;

  const measureTarget = useCallback(() => {
    const containerEl = containerRef.current;
    if (!containerEl) return;

    const cRect = containerEl.getBoundingClientRect();
    if (cRect.width === 0 || cRect.height === 0) return;

    const targetEl = containerEl.querySelector(`[data-tour="${currentStep.target}"]`);
    if (!targetEl) {
      setSpot(null);
      return;
    }

    const tRect = targetEl.getBoundingClientRect();
    const rawX = tRect.left - cRect.left - currentStep.padX;
    const rawY = tRect.top - cRect.top - currentStep.padTop;
    const x = Math.max(6, rawX);
    const y = Math.max(6, rawY);
    const maxW = Math.max(24, cRect.width - x - 6);
    const maxH = Math.max(24, cRect.height - y - 6);
    const width = Math.min(tRect.width + currentStep.padX * 2, maxW);
    const height = Math.min(tRect.height + currentStep.padTop + currentStep.padBottom, maxH);

    setSpot({
      containerWidth: cRect.width,
      containerHeight: cRect.height,
      x,
      y,
      width,
      height,
      radius: currentStep.radius,
    });
  }, [
    containerRef,
    currentStep.padBottom,
    currentStep.padTop,
    currentStep.padX,
    currentStep.radius,
    currentStep.target,
  ]);

  useLayoutEffect(() => {
    measureTarget();
    const raf = window.requestAnimationFrame(measureTarget);
    const settleTimer = window.setTimeout(measureTarget, 90);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(settleTimer);
    };
  }, [measureTarget]);

  useEffect(() => {
    const containerEl = containerRef.current;
    const targetEl = containerEl?.querySelector(`[data-tour="${currentStep.target}"]`);
    let resizeSettle: number | null = null;
    const handleResize = () => {
      measureTarget();
      window.requestAnimationFrame(measureTarget);
      if (resizeSettle !== null) window.clearTimeout(resizeSettle);
      resizeSettle = window.setTimeout(measureTarget, 160);
    };
    window.addEventListener('resize', handleResize);

    let observer: ResizeObserver | null = null;
    if (containerEl && typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(handleResize);
      observer.observe(containerEl);
      if (targetEl) observer.observe(targetEl);
    }

    return () => {
      window.removeEventListener('resize', handleResize);
      if (resizeSettle !== null) window.clearTimeout(resizeSettle);
      observer?.disconnect();
    };
  }, [containerRef, currentStep.target, measureTarget]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onFinish();
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        if (isLastStep) onFinish();
        else setStepIndex((prev) => Math.min(steps.length - 1, prev + 1));
      } else if (e.key === 'ArrowLeft' && stepIndex > 0) {
        e.preventDefault();
        setStepIndex((prev) => Math.max(0, prev - 1));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isLastStep, onFinish, stepIndex, steps.length]);

  const handleNext = () => {
    if (isLastStep) {
      onFinish();
      return;
    }
    setStepIndex((prev) => Math.min(steps.length - 1, prev + 1));
  };

  const handlePrev = () => {
    setStepIndex((prev) => Math.max(0, prev - 1));
  };

  const scrimFill = isDark ? 'rgba(8, 12, 20, 0.90)' : 'rgba(17, 22, 34, 0.86)';

  // Posiciona o texto diretamente sobre o véu escuro, sempre na área livre longe do alvo
  let textStyle: React.CSSProperties = { top: '50%', transform: 'translateY(-50%)' };
  let placeBelow = true;

  if (spot) {
    const spaceBelow = spot.containerHeight - (spot.y + spot.height);
    const spaceAbove = spot.y;
    placeBelow = spaceBelow >= 230 || spaceBelow >= spaceAbove;

    if (placeBelow) {
      textStyle = {
        top: Math.min(spot.containerHeight - 196, Math.round(spot.y + spot.height + 60)),
      };
    } else {
      textStyle = {
        bottom: Math.max(24, Math.round(spot.containerHeight - spot.y + 62)),
      };
    }
  }

  const arrow = spot ? buildHandDrawnArrow(spot, placeBelow) : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Tutorial guiado do Notrofia"
      className="absolute inset-0 z-50 select-none overflow-hidden"
    >
      {/* Véu editorial escuro com recorte limpo sobre o controle real */}
      <svg className="absolute inset-0 w-full h-full pointer-events-auto">
        <defs>
          <mask id="nf-tour-cutout">
            <rect width="100%" height="100%" fill="#FFFFFF" />
            {spot && (
              <rect
                x={spot.x}
                y={spot.y}
                width={spot.width}
                height={spot.height}
                rx={spot.radius}
                fill="#000000"
              />
            )}
          </mask>
        </defs>

        <rect width="100%" height="100%" fill={scrimFill} mask="url(#nf-tour-cutout)" />

        {/* Filete sutil ao redor do recorte — sem brilho neon genérico */}
        {spot && (
          <rect
            x={spot.x}
            y={spot.y}
            width={spot.width}
            height={spot.height}
            rx={spot.radius}
            fill={isDark ? 'rgba(250, 249, 245, 0.04)' : 'rgba(250, 249, 245, 0.06)'}
            stroke="rgba(250, 249, 245, 0.30)"
            strokeWidth="1.25"
          />
        )}

        {/* Seta curva manual desenhada da anotação até o elemento em foco */}
        {arrow && (
          <g key={`arrow-${stepIndex}`} className="pointer-events-none">
            <path
              d={arrow.curve}
              pathLength={100}
              fill="none"
              stroke="#FAF9F5"
              strokeOpacity="0.88"
              strokeWidth="2"
              strokeLinecap="round"
              className="anim-tour-arrow"
            />
            <path
              d={arrow.head}
              fill="none"
              stroke="#FAF9F5"
              strokeOpacity="0.88"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="anim-tour-arrowhead"
            />
          </g>
        )}
      </svg>

      {/* Anotação editorial direta sobre o véu — zero card genérico */}
      <div
        key={`tour-step-${stepIndex}`}
        style={textStyle}
        className="anim-tour-text absolute inset-x-7 z-10 flex flex-col items-start text-left"
      >
        <div className="w-full flex items-center justify-between gap-4">
          <span className="font-numeric text-[11px] font-bold tracking-[0.16em] text-[#FF6B3D]">
            0{stepIndex + 1} / 0{steps.length}
          </span>
          <button
            type="button"
            onClick={onFinish}
            className="px-2 py-1 -mr-2 text-[13px] font-medium text-[#FAF9F5]/70 hover:text-[#FAF9F5] active:scale-95 transition-all cursor-pointer"
          >
            Pular
          </button>
        </div>

        <h3 className="mt-1.5 font-display text-[23px] font-bold tracking-[-0.03em] leading-[1.15] text-[#FAF9F5]">
          {currentStep.title}
        </h3>

        <p className="mt-2 text-[14px] leading-[1.5] text-[#FAF9F5]/80 max-w-[300px]">
          {currentStep.body}
        </p>

        {currentStep.showLibraryCta && onOpenLibrary && (
          <button
            type="button"
            onClick={() => {
              onFinish();
              onOpenLibrary();
            }}
            className="mt-3 text-[13px] font-semibold text-[#FF7A4D] underline underline-offset-4 decoration-[#FF7A4D]/55 hover:text-[#FF926B] active:scale-95 transition-all cursor-pointer"
          >
            Ver treinos prontos
          </button>
        )}

        <div className="mt-5 flex items-center gap-4">
          <button
            type="button"
            onClick={handleNext}
            className={`px-5 py-2.5 rounded-full font-display font-bold text-[13px] tracking-[-0.01em] active:scale-95 transition-all cursor-pointer ${
              isLastStep
                ? 'bg-[#F24E1E] text-white shadow-[0_10px_24px_-6px_rgba(242,78,30,0.55)] hover:brightness-105'
                : 'bg-[#FAF9F5] text-[#111622] hover:bg-white'
            }`}
          >
            {isLastStep ? 'Começar' : 'Próximo'}
          </button>

          {stepIndex > 0 && (
            <button
              type="button"
              onClick={handlePrev}
              className="px-2 py-2 text-[13px] font-medium text-[#FAF9F5]/62 hover:text-[#FAF9F5] active:scale-95 transition-all cursor-pointer"
            >
              Voltar
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
