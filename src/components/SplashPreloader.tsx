import React, { useEffect, useState } from 'react';
import { useTheme } from '../hooks/useTheme';

interface SplashPreloaderProps {
  onComplete: () => void;
}

export const SplashPreloader: React.FC<SplashPreloaderProps> = ({ onComplete }) => {
  const [exiting, setExiting] = useState(false);
  const { resolvedTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';
  const metal = isDark ? '#D6DFEA' : '#161F30';
  const padFill = isDark ? '#FAF9F5' : '#FFFFFF';
  const padStroke = isDark ? '#111622' : '#161F30';
  const padStrokeWidth = isDark ? '6.8' : '6.2';

  useEffect(() => {
    const exitTimer = setTimeout(() => {
      setExiting(true);
    }, 1550);

    const doneTimer = setTimeout(() => {
      onComplete();
    }, 1900);

    return () => {
      clearTimeout(exitTimer);
      clearTimeout(doneTimer);
    };
  }, [onComplete]);

  return (
    <div
      onClick={() => onComplete()}
      className={`absolute inset-0 z-50 flex flex-col items-center justify-center bg-[var(--nf-canvas)] select-none transition-all duration-350 ease-out cursor-pointer ${
        exiting ? 'opacity-0 scale-[1.03] pointer-events-none' : 'opacity-100 scale-100'
      }`}
    >
      <div className="relative flex flex-col items-center">
        {/* Halo coral sutil ao fundo */}
        <div className="anim-splash-glow absolute -top-2 w-36 h-36 rounded-full bg-[#F24E1E]/14 blur-2xl pointer-events-none" />

        {/* Composição Animada Passo a Passo da Logo:
            1) Barra diagonal surge -> 2) Anilhas deslizam e travam -> 3) Caderno entra por cima + 3 argolas -> 4) "N" é escrito ao vivo */}
        <div className="anim-logo-settle relative w-36 h-36 flex items-center justify-center">
          <svg viewBox="0 0 160 160" fill="none" className="w-full h-full overflow-visible">
            <defs>
              {/* Máscara que escreve o N coral continuamente seguindo o traço da caneta */}
              <mask id="splash-n-write-mask">
                <path
                  d="M61 106 L72 64 C74 58 79 59 81 65 L89 96 C91 102 95 101 97 95 L106 60"
                  pathLength={100}
                  stroke="#FFFFFF"
                  strokeWidth="22"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="anim-write-n"
                />
              </mask>
            </defs>

            {/* PASSO 1 & 2: BARRA OLÍMPICA DIAGONAL + ANILHAS ENTRANDO PELAS PONTAS */}
            <g transform="translate(80 84) rotate(-34)">
              <g className="anim-bar-expand">
                <rect x="-70" y="-4.2" width="140" height="8.4" rx="4.2" fill={metal} />
              </g>
              <g className="anim-plate-l1">
                <rect x="-50" y="-22" width="10.5" height="44" rx="5.2" fill={metal} />
              </g>
              <g className="anim-plate-r1">
                <rect x="39.5" y="-22" width="10.5" height="44" rx="5.2" fill={metal} />
              </g>
              <g className="anim-plate-l2">
                <rect x="-63.5" y="-14.5" width="9.5" height="29" rx="4.7" fill={metal} />
              </g>
              <g className="anim-plate-r2">
                <rect x="54" y="-14.5" width="9.5" height="29" rx="4.7" fill={metal} />
              </g>
            </g>

            {/* PASSO 3: BLOCO DE NOTAS ENTRANDO POR CIMA + 3 ARGOLAS NO TOPO */}
            <g transform="translate(80 84) rotate(-4) translate(-80 -84)">
              <g className="anim-pad-enter">
                <rect
                  x="46"
                  y="37"
                  width="68"
                  height="88"
                  rx="12"
                  fill={padFill}
                  stroke={padStroke}
                  strokeWidth={padStrokeWidth}
                />
              </g>

              <g className="anim-ring-1">
                <circle cx="60" cy="48.5" r="6" fill="#F24E1E" />
                <path
                  d="M53.5 36.5 C53.5 23.5 64 23.5 64 36.5 C64 43 62.5 47.5 60 49"
                  stroke={metal}
                  strokeWidth="5.4"
                  strokeLinecap="round"
                />
              </g>
              <g className="anim-ring-2">
                <circle cx="80" cy="48.5" r="6" fill="#F24E1E" />
                <path
                  d="M73.5 36.5 C73.5 23.5 84 23.5 84 36.5 C84 43 82.5 47.5 80 49"
                  stroke={metal}
                  strokeWidth="5.4"
                  strokeLinecap="round"
                />
              </g>
              <g className="anim-ring-3">
                <circle cx="100" cy="48.5" r="6" fill="#F24E1E" />
                <path
                  d="M93.5 36.5 C93.5 23.5 104 23.5 104 36.5 C104 43 102.5 47.5 100 49"
                  stroke={metal}
                  strokeWidth="5.4"
                  strokeLinecap="round"
                />
              </g>

              {/* PASSO 4: LETRA "N" FLUIDA CORAL SENDO ESCRITA NO CENTRO DO CADERNO */}
              <g mask="url(#splash-n-write-mask)">
                <path
                  d="M59 104.5 C63.5 104.5 66.8 102.2 68.5 96.5 L75.2 75.0 L85.5 97.4 C87.8 102.2 91.8 103.5 95.5 101.8 C98.5 100.4 100.2 97.6 101.2 93.4 L107.2 64.5 C102.4 64.5 99.1 66.8 97.5 72.4 L91.8 91.5 L82.2 70.2 C80.0 65.4 76.2 64.0 72.4 65.8 C69.4 67.2 67.6 70.0 66.5 74.2 L59 104.5 Z"
                  fill="#F24E1E"
                />
              </g>
            </g>
          </svg>
        </div>

        {/* Assinatura Tipográfica Notrofia */}
        <div className="mt-2.5 overflow-hidden flex items-baseline gap-0.5">
          <h1 className="anim-splash-word font-display text-[28px] font-extrabold text-[var(--nf-ink)] leading-none">
            Notrofia
          </h1>
          <span className="anim-splash-word inline-block w-2 h-2 rounded-full bg-[#F24E1E] ml-0.5" />
        </div>

        {/* Barra de pré-carregamento minimalista */}
        <div className="mt-5 w-24 h-[2.5px] rounded-full bg-[var(--nf-ink)]/12 overflow-hidden">
          <div className="anim-splash-bar h-full w-full rounded-full bg-gradient-to-r from-[#FF6B38] to-[#F24E1E]" />
        </div>
      </div>
    </div>
  );
};
