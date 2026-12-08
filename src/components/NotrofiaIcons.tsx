import React from 'react';

/**
 * Logo oficial do Notrofia (versão composta da animação de pré-carregamento):
 * Barra olímpica diagonal (-34°), bloco de notas inclinado (-4°), 3 argolas com furos coral
 * e monograma "N" fluido em coral (#F24E1E).
 */
export const NotrofiaEmblemIcon: React.FC<{
  className?: string;
  variant?: 'light' | 'dark';
}> = ({ className = 'w-9 h-9', variant = 'light' }) => {
  const isDark = variant === 'dark';
  const metal = isDark ? '#D6DFEA' : '#161F30';
  const padFill = isDark ? '#FAF9F5' : '#FFFFFF';
  const padStroke = isDark ? '#111622' : '#161F30';
  const padStrokeWidth = isDark ? '6.8' : '6.2';

  return (
    <svg
      viewBox="10 8 140 140"
      fill="none"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <g transform="translate(80 84) rotate(-34)">
        <rect x="-70" y="-4.2" width="140" height="8.4" rx="4.2" fill={metal} />
        <rect x="-50" y="-22" width="10.5" height="44" rx="5.2" fill={metal} />
        <rect x="39.5" y="-22" width="10.5" height="44" rx="5.2" fill={metal} />
        <rect x="-63.5" y="-14.5" width="9.5" height="29" rx="4.7" fill={metal} />
        <rect x="54" y="-14.5" width="9.5" height="29" rx="4.7" fill={metal} />
      </g>
      <g transform="translate(80 84) rotate(-4) translate(-80 -84)">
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
        <circle cx="60" cy="48.5" r="6" fill="#F24E1E" />
        <path
          d="M53.5 36.5 C53.5 23.5 64 23.5 64 36.5 C64 43 62.5 47.5 60 49"
          stroke={metal}
          strokeWidth="5.4"
          strokeLinecap="round"
        />
        <circle cx="80" cy="48.5" r="6" fill="#F24E1E" />
        <path
          d="M73.5 36.5 C73.5 23.5 84 23.5 84 36.5 C84 43 82.5 47.5 80 49"
          stroke={metal}
          strokeWidth="5.4"
          strokeLinecap="round"
        />
        <circle cx="100" cy="48.5" r="6" fill="#F24E1E" />
        <path
          d="M93.5 36.5 C93.5 23.5 104 23.5 104 36.5 C104 43 102.5 47.5 100 49"
          stroke={metal}
          strokeWidth="5.4"
          strokeLinecap="round"
        />
        <path
          d="M59 104.5 C63.5 104.5 66.8 102.2 68.5 96.5 L75.2 75.0 L85.5 97.4 C87.8 102.2 91.8 103.5 95.5 101.8 C98.5 100.4 100.2 97.6 101.2 93.4 L107.2 64.5 C102.4 64.5 99.1 66.8 97.5 72.4 L91.8 91.5 L82.2 70.2 C80.0 65.4 76.2 64.0 72.4 65.8 C69.4 67.2 67.6 70.0 66.5 74.2 L59 104.5 Z"
          fill="#F24E1E"
        />
      </g>
    </svg>
  );
};

/**
 * Ícone criativo de Importar Planilha / Rotina (Canto Superior Direito):
 * Mesma família ilustrada da Logo e das Anilhas — prancheta de treino em camadas com linhas
 * de séries e seta dinâmica curva em coral-laranja (#F24E1E) importando para dentro da ficha.
 */
export const DocumentImportIcon: React.FC<{
  className?: string;
  variant?: 'light' | 'dark';
}> = ({ className = 'w-8 h-8', variant = 'light' }) => {
  const isDark = variant === 'dark';
  const backSheetFill = isDark ? '#94A3B8' : '#DCE3EC';
  const frontSheetFill = isDark ? '#FAF9F5' : '#FFFFFF';
  const sheetStroke = isDark ? '#0F172A' : '#162033';
  const clipFill = isDark ? '#D6DFEA' : '#162033';
  const clipHole = isDark ? '#182032' : '#E2E8F0';
  const lineInk = isDark ? '#0F172A' : '#162033';
  const arrowCutout = isDark ? '#182032' : '#FAF9F5';

  return (
    <svg viewBox="0 0 52 52" fill="none" className={className} xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="import-arrow-grad" x1="28" y1="12" x2="43" y2="33" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF6836" />
          <stop offset="100%" stopColor="#E63B0E" />
        </linearGradient>
      </defs>

      {/* Folha traseira inclinada para profundidade tátil (mesma linguagem 3D das anilhas) */}
      <rect
        x="13"
        y="12"
        width="24"
        height="31"
        rx="5"
        transform="rotate(6 25 27.5)"
        fill={backSheetFill}
        stroke={sheetStroke}
        strokeWidth="2.0"
      />

      {/* Prancheta / Ficha de treino principal */}
      <rect
        x="10.5"
        y="10.5"
        width="25"
        height="32"
        rx="5"
        transform="rotate(-3 23 26.5)"
        fill={frontSheetFill}
        stroke={sheetStroke}
        strokeWidth="2.2"
      />

      {/* Clipe superior sólido da prancheta */}
      <rect
        x="17.5"
        y="7.8"
        width="10.5"
        height="5.2"
        rx="2.3"
        transform="rotate(-3 22.7 10.4)"
        fill={clipFill}
      />
      <circle cx="22.7" cy="10.4" r="1.1" fill={clipHole} />

      {/* Linhas estilizadas da ficha de treino (Exercício | Séries) */}
      <circle cx="16.2" cy="20.4" r="1.4" fill={lineInk} />
      <path d="M19.8 20.2 L29.2 19.7" stroke={lineInk} strokeWidth="2.0" strokeLinecap="round" />

      <circle cx="16.5" cy="26.4" r="1.4" fill="#F24E1E" />
      <path d="M20.1 26.2 L27.6 25.8" stroke={lineInk} strokeOpacity="0.55" strokeWidth="2.0" strokeLinecap="round" />

      <circle cx="16.8" cy="32.4" r="1.4" fill={lineInk} fillOpacity="0.45" />
      <path d="M20.4 32.2 L26.2 31.9" stroke={lineInk} strokeOpacity="0.35" strokeWidth="2.0" strokeLinecap="round" />

      {/* Seta energética curva em coral-laranja entrando na ficha (com recorte limpo no fundo do botão) */}
      <path
        d="M42.5 23.5 C42.8 31.2 38.2 36.2 30.6 36.2 L32.8 32.6 M30.6 36.2 L34.2 39.2"
        stroke={arrowCutout}
        strokeWidth="6.0"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M42.5 23.5 C42.8 31.2 38.2 36.2 30.6 36.2 L33.6 32.6 M30.6 36.2 L34.4 39.2"
        stroke="url(#import-arrow-grad)"
        strokeWidth="3.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Micro-ponto de origem no topo da seta */}
      <circle cx="42.4" cy="18.6" r="2.1" fill="#F24E1E" stroke={arrowCutout} strokeWidth="1.5" />
    </svg>
  );
};

/**
 * Ícone escultural de Técnicas Avançadas (Canto Inferior Esquerdo):
 * 3 anilhas olímpicas em perspectiva decrescente (Drop-set) + raio coral-laranja.
 */
export const AdvancedPlatesIcon: React.FC<{
  className?: string;
  variant?: 'light' | 'dark';
}> = ({ className = 'w-10 h-10', variant = 'light' }) => {
  const isDark = variant === 'dark';
  const axleStroke = isDark ? '#CBD5E1' : '#162033';
  const plateStroke = isDark ? '#0F172A' : '#162033';
  const rearRim = isDark ? '#64748B' : '#94A3B8';
  const rearFace = isDark ? '#CBD5E1' : '#E2E8F0';
  const midRim = isDark ? '#475569' : '#334155';
  const midFace = isDark ? '#E2E8F0' : '#F1F5F9';
  const frontRim = isDark ? '#64748B' : '#162033';
  const frontFace = isDark ? '#FAF9F5' : '#FFFFFF';
  const frontInner = isDark ? '#F1F5F9' : '#F8FAFC';
  const collarFill = isDark ? '#94A3B8' : '#CBD5E1';
  const boltCutout = isDark ? '#182032' : '#FAF9F5';
  const boltCutoutWidth = isDark ? '3.2' : '3.0';
  const boltOutlineWidth = isDark ? '0.9' : '1.0';

  return (
    <svg viewBox="0 0 52 52" fill="none" className={className} xmlns="http://www.w3.org/2000/svg">
      <defs>
        <linearGradient id="bolt-grad" x1="14" y1="15" x2="38" y2="37" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FF6B35" />
          <stop offset="100%" stopColor="#E63E10" />
        </linearGradient>
      </defs>

      {/* Ponta traseira do eixo */}
      <path d="M6.5 23.6 L11.5 24.4" stroke={axleStroke} strokeWidth="3.2" strokeLinecap="round" />

      {/* Anilha 3 — Menor (traseira esquerda) */}
      <ellipse cx="12.5" cy="24.5" rx="4.4" ry="8.8" transform="rotate(-7 12.5 24.5)" fill={rearRim} stroke={plateStroke} strokeWidth="1.7" />
      <ellipse cx="14.3" cy="24.7" rx="4.2" ry="8.6" transform="rotate(-7 14.3 24.7)" fill={rearFace} stroke={plateStroke} strokeWidth="1.7" />

      {/* Anilha 2 — Média (central) */}
      <ellipse cx="20.6" cy="25.5" rx="6.0" ry="12.2" transform="rotate(-7 20.6 25.5)" fill={midRim} stroke={plateStroke} strokeWidth="1.7" />
      <ellipse cx="22.8" cy="25.8" rx="5.8" ry="12.0" transform="rotate(-7 22.8 25.8)" fill={midFace} stroke={plateStroke} strokeWidth="1.8" />
      <ellipse cx="22.8" cy="25.8" rx="3.4" ry="7.4" transform="rotate(-7 22.8 25.8)" stroke="#94A3B8" strokeWidth="1.1" />

      {/* Anilha 1 — Maior (frontal direita) */}
      <ellipse cx="30.6" cy="26.8" rx="8.0" ry="16.2" transform="rotate(-7 30.6 26.8)" fill={frontRim} stroke={plateStroke} strokeWidth="1.8" />
      <ellipse cx="33.4" cy="27.1" rx="7.6" ry="15.8" transform="rotate(-7 33.4 27.1)" fill={frontFace} stroke={plateStroke} strokeWidth="2.0" />
      <ellipse cx="33.4" cy="27.1" rx="5.3" ry="11.4" transform="rotate(-7 33.4 27.1)" fill={frontInner} stroke="#64748B" strokeWidth="1.15" />
      <ellipse cx="33.4" cy="27.1" rx="2.2" ry="4.8" transform="rotate(-7 33.4 27.1)" fill={collarFill} stroke={plateStroke} strokeWidth="1.5" />

      {/* Ponta frontal do eixo */}
      <path d="M33.6 27.2 L38.6 28.0" stroke={axleStroke} strokeWidth="3.0" strokeLinecap="round" />

      {/* Raio energético de alta intensidade */}
      <path
        d="M27.4 13.5 L15.2 27.2 L23.5 27.0 L19.8 39.2 L34.6 24.4 L26.0 24.6 L27.4 13.5 Z"
        fill="url(#bolt-grad)"
        stroke={boltCutout}
        strokeWidth={boltCutoutWidth}
        paintOrder="stroke"
        strokeLinejoin="round"
      />
      <path
        d="M27.4 13.5 L15.2 27.2 L23.5 27.0 L19.8 39.2 L34.6 24.4 L26.0 24.6 L27.4 13.5 Z"
        fill="url(#bolt-grad)"
        stroke={plateStroke}
        strokeWidth={boltOutlineWidth}
        strokeLinejoin="round"
      />
    </svg>
  );
};

/**
 * Seta direcional minimalista para navegação horizontal (< Push >, < Supino Inclinado >)
 */
export const NavChevron: React.FC<{ direction: 'left' | 'right'; className?: string }> = ({
  direction,
  className = 'w-4 h-4',
}) => (
  <svg viewBox="0 0 16 24" fill="none" className={className} xmlns="http://www.w3.org/2000/svg">
    <path
      d={direction === 'left' ? 'M11.5 4.5L4.5 12L11.5 19.5' : 'M4.5 4.5L11.5 12L4.5 19.5'}
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/**
 * Seta vertical escultural (Incremento / Decremento) acima e abaixo de Reps e Carga
 */
export const StepperChevron: React.FC<{ direction: 'up' | 'down'; className?: string }> = ({
  direction,
  className = 'w-10 h-3.5',
}) => (
  <svg viewBox="0 0 44 16" fill="none" className={className} xmlns="http://www.w3.org/2000/svg">
    <path
      d={
        direction === 'up'
          ? 'M6 12.5 L20.2 3.8 C21.3 3.1 22.7 3.1 23.8 3.8 L38 12.5'
          : 'M6 3.5 L20.2 12.2 C21.3 12.9 22.7 12.9 23.8 12.2 L38 3.5'
      }
      stroke="currentColor"
      strokeWidth="2.35"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/**
 * Multiplicador geométrico preciso (×) centralizado entre Reps e Carga
 */
export const MultiplyMark: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 20 20" fill="none" className={className} xmlns="http://www.w3.org/2000/svg">
    <path d="M5 5L15 15M15 5L5 15" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" />
  </svg>
);
