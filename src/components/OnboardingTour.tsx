import React, { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { ChevronRight } from 'lucide-react';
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
  padY: number;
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
      target: 'top-right-action',
      padX: 6,
      padY: 6,
      radius: 18,
      title: hasRoutineDefined ? 'Sequência e biblioteca' : 'Comece com sua ficha',
      body: hasRoutineDefined
        ? 'Acompanhe seus dias seguidos de treino, explore a Biblioteca de treinos ou importe novas planilhas por aqui.'
        : 'Já tem treino? Importe Excel, texto ou prompt de IA por aqui — ou escolha uma ficha pronta na Biblioteca.',
      showLibraryCta: !hasRoutineDefined && Boolean(onOpenLibrary),
    },
    {
      target: 'exercise-area',
      padX: 10,
      padY: 10,
      radius: 18,
      title: 'Escolha o exercício',
      body: 'Toque para buscar entre +890 exercícios em português. Com uma ficha ativa, deslize para o lado para avançar na fila.',
    },
    {
      target: 'metrics-area',
      padX: 4,
      padY: 16,
      radius: 22,
      title: 'Ajuste reps e carga',
      body: 'Use as setas ou toque direto no número para digitar. Toque em Kg para alternar para Placas de máquina.',
    },
    {
      target: 'techniques-btn',
      padX: 6,
      padY: 6,
      radius: 20,
      title: 'Técnicas e observações',
      body: 'Marque Drop-set, Rest-Pause, Cluster, até a falha ou anote observações rápidas para a série.',
    },
    {
      target: 'register-cta',
      padX: 6,
      padY: 6,
      radius: 16,
      title: 'Registre em 1 toque',
      body: 'Salve cada série aqui e avance automaticamente. Toque na logo no topo esquerdo para relatórios, tema e ajustes.',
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
    const rawY = tRect.top - cRect.top - currentStep.padY;
    const x = Math.max(4, rawX);
    const y = Math.max(4, rawY);
    const maxW = Math.max(24, cRect.width - x - 4);
    const maxH = Math.max(24, cRect.height - y - 4);
    const width = Math.min(tRect.width + currentStep.padX * 2, maxW);
    const height = Math.min(tRect.height + currentStep.padY * 2, maxH);

    setSpot({
      containerWidth: cRect.width,
      containerHeight: cRect.height,
      x,
      y,
      width,
      height,
      radius: currentStep.radius,
    });
  }, [containerRef, currentStep.padX, currentStep.padY, currentStep.radius, currentStep.target]);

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
    window.addEventListener('resize', measureTarget);

    let observer: ResizeObserver | null = null;
    if (containerEl && typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(measureTarget);
      observer.observe(containerEl);
      if (targetEl) observer.observe(targetEl);
    }

    return () => {
      window.removeEventListener('resize', measureTarget);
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

  const scrimFill = isDark ? 'rgba(6, 9, 16, 0.78)' : 'rgba(22, 31, 48, 0.56)';

  // Posiciona o card acima ou abaixo do destaque sem nunca cobrir o botão focado
  let cardStyle: React.CSSProperties = { top: '50%', transform: 'translateY(-50%)' };
  let placeBelow = true;
  let caretLeftPx = 48;

  if (spot) {
    const spaceBelow = spot.containerHeight - (spot.y + spot.height);
    const spaceAbove = spot.y;
    placeBelow = spaceBelow >= 210 || spaceBelow >= spaceAbove;

    if (placeBelow) {
      cardStyle = {
        top: Math.min(spot.containerHeight - 200, Math.round(spot.y + spot.height + 14)),
      };
    } else {
      cardStyle = {
        bottom: Math.max(12, Math.round(spot.containerHeight - spot.y + 14)),
      };
    }

    const targetCenterX = spot.x + spot.width / 2;
    const cardInnerWidth = Math.max(120, spot.containerWidth - 32);
    caretLeftPx = Math.round(Math.max(20, Math.min(cardInnerWidth - 32, targetCenterX - 16 - 6)));
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Tutorial guiado do Notrofia"
      className="absolute inset-0 z-50 select-none overflow-hidden"
    >
      {/* Fundo escurecido com recorte dinâmico sobre o alvo */}
      <svg className="absolute inset-0 w-full h-full pointer-events-auto" onClick={onFinish}>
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
        <rect
          width="100%"
          height="100%"
          fill={scrimFill}
          mask="url(#nf-tour-cutout)"
        />
      </svg>

      {/* Anel luminoso coral em torno do controle destacado */}
      {spot && (
        <div
          style={{
            left: spot.x,
            top: spot.y,
            width: spot.width,
            height: spot.height,
            borderRadius: spot.radius,
          }}
          className="anim-tour-ring pointer-events-none absolute border-2 border-[#F24E1E] ring-4 ring-[#F24E1E]/22"
        />
      )}

      {/* Cartão editorial do passo atual */}
      <div
        key={`tour-card-${stepIndex}`}
        style={cardStyle}
        onClick={(e) => e.stopPropagation()}
        className="anim-tour-card absolute left-4 right-4 rounded-[22px] bg-[var(--nf-surface)] text-[var(--nf-ink)] p-4 shadow-[0_20px_44px_-10px_rgba(10,14,23,0.48)] ring-1 ring-[var(--nf-ring)] z-10"
      >
        {/* Seta indicativa alinhada ao alvo */}
        {spot && (
          <span
            style={{ left: caretLeftPx }}
            className={`pointer-events-none absolute w-3 h-3 rotate-45 bg-[var(--nf-surface)] ${
              placeBelow
                ? '-top-1.5 border-l border-t border-[var(--nf-ring)]'
                : '-bottom-1.5 border-r border-b border-[var(--nf-ring)]'
            }`}
          />
        )}

        {/* Linha superior: indicador numérico + Pular sempre acessível */}
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#F24E1E]/12 text-[#F24E1E] font-numeric text-[11px] font-bold tracking-tight">
            {stepIndex + 1} de {steps.length}
          </span>
          <button
            type="button"
            onClick={onFinish}
            className="px-2 py-1 -mr-1 rounded-lg text-[12px] font-semibold text-[var(--nf-muted)] hover:text-[var(--nf-ink)] hover:bg-[var(--nf-pill)]/60 transition-colors cursor-pointer"
          >
            Pular
          </button>
        </div>

        {/* Conteúdo conciso do passo */}
        <h3 className="mt-2 font-display text-[16px] font-bold tracking-[-0.02em] text-[var(--nf-ink)]">
          {currentStep.title}
        </h3>
        <p className="mt-1 text-[12.5px] leading-relaxed text-[var(--nf-muted)]">
          {currentStep.body}
        </p>

        {/* Atalho opcional direto para a Biblioteca no Passo 1 */}
        {currentStep.showLibraryCta && onOpenLibrary && (
          <button
            type="button"
            onClick={() => {
              onFinish();
              onOpenLibrary();
            }}
            className="mt-2.5 inline-flex items-center gap-1 text-[12px] font-bold text-[#F24E1E] hover:opacity-80 active:scale-95 transition-all cursor-pointer"
          >
            <span>Abrir biblioteca de treinos</span>
            <ChevronRight className="w-3.5 h-3.5 stroke-[2.5]" />
          </button>
        )}

        {/* Rodapé com micro-dots + navegação */}
        <div className="mt-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5" aria-hidden="true">
            {steps.map((s, idx) => (
              <span
                key={s.target}
                className={`h-[4px] rounded-full transition-all duration-300 ${
                  idx === stepIndex
                    ? 'w-4 bg-[#F24E1E]'
                    : idx < stepIndex
                    ? 'w-[5px] bg-[#F24E1E]/45'
                    : 'w-[5px] bg-[var(--nf-ink)]/18'
                }`}
              />
            ))}
          </div>

          <div className="flex items-center gap-2">
            {stepIndex > 0 && (
              <button
                type="button"
                onClick={handlePrev}
                className="px-3 py-2 rounded-[12px] text-[12.5px] font-semibold text-[var(--nf-muted)] hover:text-[var(--nf-ink)] hover:bg-[var(--nf-pill)]/70 active:scale-95 transition-all cursor-pointer"
              >
                Voltar
              </button>
            )}
            <button
              type="button"
              onClick={handleNext}
              className="px-4 py-2 rounded-[12px] bg-gradient-to-b from-[#F85A28] to-[#EB4615] hover:brightness-105 text-white font-display font-semibold text-[12.5px] shadow-[0_6px_14px_-4px_rgba(242,78,30,0.42)] active:scale-95 transition-all cursor-pointer"
            >
              {isLastStep ? 'Começar' : 'Próximo'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
