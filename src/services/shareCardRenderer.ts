import type { SessionComparisonExerciseRow, SessionComparisonReport } from './analyticsEngine';

export type ShareCardTheme = 'light' | 'dark';
export type ShareCardLayout = 'editorial' | 'poster' | 'ficha';

export interface ShareCardOptions {
  report: SessionComparisonReport;
  theme: ShareCardTheme;
  layout?: ShareCardLayout;
  backgroundImage?: HTMLImageElement | null;
}

export const SHARE_CARD_WIDTH = 1080;
export const SHARE_CARD_HEIGHT = 1920;

interface ThemePalette {
  bg: string;
  ink: string;
  muted: string;
  subtle: string;
  hairline: string;
  coral: string;
  green: string;
  sheetFill: string;
}

function formatDelta(val?: number): string {
  if (val === undefined) return '—';
  const sign = val > 0 ? '+' : '';
  return `${sign}${val.toFixed(1).replace('.', ',')}%`;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function truncateText(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let cut = text;
  while (cut.length > 1 && ctx.measureText(`${cut}…`).width > maxWidth) {
    cut = cut.slice(0, -1);
  }
  return `${cut.trimEnd()}…`;
}

/**
 * Logo oficial do Notrofia desenhada vetorialmente no Canvas 2D.
 */
function drawNotrofiaLogoOnCanvas(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  theme: ShareCardTheme
) {
  const isDark = theme === 'dark';
  const metal = isDark ? '#D6DFEA' : '#161F30';
  const padFill = isDark ? '#FAF9F5' : '#FFFFFF';
  const padStroke = isDark ? '#111622' : '#161F30';
  const padStrokeWidth = isDark ? 6.8 : 6.2;
  const coral = '#F24E1E';
  const scale = size / 140;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.translate(-10, -8);

  ctx.save();
  ctx.translate(80, 84);
  ctx.rotate((-34 * Math.PI) / 180);
  ctx.fillStyle = metal;
  drawRoundedRect(ctx, -70, -4.2, 140, 8.4, 4.2);
  ctx.fill();
  drawRoundedRect(ctx, -50, -22, 10.5, 44, 5.2);
  ctx.fill();
  drawRoundedRect(ctx, 39.5, -22, 10.5, 44, 5.2);
  ctx.fill();
  drawRoundedRect(ctx, -63.5, -14.5, 9.5, 29, 4.7);
  ctx.fill();
  drawRoundedRect(ctx, 54, -14.5, 9.5, 29, 4.7);
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(80, 84);
  ctx.rotate((-4 * Math.PI) / 180);
  ctx.translate(-80, -84);

  drawRoundedRect(ctx, 46, 37, 68, 88, 12);
  ctx.fillStyle = padFill;
  ctx.fill();
  ctx.lineWidth = padStrokeWidth;
  ctx.strokeStyle = padStroke;
  ctx.stroke();

  const rings = [
    { cx: 60, d: 'M53.5 36.5 C53.5 23.5 64 23.5 64 36.5 C64 43 62.5 47.5 60 49' },
    { cx: 80, d: 'M73.5 36.5 C73.5 23.5 84 23.5 84 36.5 C84 43 82.5 47.5 80 49' },
    { cx: 100, d: 'M93.5 36.5 C93.5 23.5 104 23.5 104 36.5 C104 43 102.5 47.5 100 49' },
  ];

  ctx.lineWidth = 5.4;
  ctx.lineCap = 'round';
  for (const r of rings) {
    ctx.beginPath();
    ctx.arc(r.cx, 48.5, 6, 0, Math.PI * 2);
    ctx.fillStyle = coral;
    ctx.fill();

    ctx.strokeStyle = metal;
    ctx.stroke(new Path2D(r.d));
  }

  const nPath = new Path2D(
    'M59 104.5 C63.5 104.5 66.8 102.2 68.5 96.5 L75.2 75.0 L85.5 97.4 C87.8 102.2 91.8 103.5 95.5 101.8 C98.5 100.4 100.2 97.6 101.2 93.4 L107.2 64.5 C102.4 64.5 99.1 66.8 97.5 72.4 L91.8 91.5 L82.2 70.2 C80.0 65.4 76.2 64.0 72.4 65.8 C69.4 67.2 67.6 70.0 66.5 74.2 L59 104.5 Z'
  );
  ctx.fillStyle = coral;
  ctx.fill(nPath);

  ctx.restore();
  ctx.restore();
}

function drawBackgroundLayer(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  theme: ShareCardTheme,
  palette: ThemePalette,
  backgroundImage?: HTMLImageElement | null,
  strongBottomScrim = false
) {
  const isDark = theme === 'dark';
  ctx.fillStyle = palette.bg;
  ctx.fillRect(0, 0, W, H);

  if (backgroundImage && backgroundImage.naturalWidth > 0 && backgroundImage.naturalHeight > 0) {
    const imgRatio = backgroundImage.naturalWidth / backgroundImage.naturalHeight;
    const canvasRatio = W / H;
    let drawW = W;
    let drawH = H;
    let dx = 0;
    let dy = 0;

    if (imgRatio > canvasRatio) {
      drawH = H;
      drawW = H * imgRatio;
      dx = (W - drawW) / 2;
    } else {
      drawW = W;
      drawH = W / imgRatio;
      dy = (H - drawH) / 2;
    }

    ctx.drawImage(backgroundImage, dx, dy, drawW, drawH);

    const scrim = ctx.createLinearGradient(0, 0, 0, H);
    if (strongBottomScrim) {
      // Para o layout Pôster: foto ~70% cristalina em cima, scrim focado no terço inferior
      if (isDark) {
        scrim.addColorStop(0, 'rgba(13, 18, 29, 0.45)');
        scrim.addColorStop(0.18, 'rgba(13, 18, 29, 0.05)');
        scrim.addColorStop(0.58, 'rgba(13, 18, 29, 0.14)');
        scrim.addColorStop(0.76, 'rgba(13, 18, 29, 0.84)');
        scrim.addColorStop(1, 'rgba(11, 15, 24, 0.96)');
      } else {
        scrim.addColorStop(0, 'rgba(250, 249, 245, 0.55)');
        scrim.addColorStop(0.18, 'rgba(250, 249, 245, 0.05)');
        scrim.addColorStop(0.58, 'rgba(250, 249, 245, 0.18)');
        scrim.addColorStop(0.76, 'rgba(250, 249, 245, 0.88)');
        scrim.addColorStop(1, 'rgba(250, 249, 245, 0.98)');
      }
    } else if (isDark) {
      scrim.addColorStop(0, 'rgba(13, 18, 29, 0.68)');
      scrim.addColorStop(0.24, 'rgba(13, 18, 29, 0.20)');
      scrim.addColorStop(0.46, 'rgba(13, 18, 29, 0.58)');
      scrim.addColorStop(0.66, 'rgba(13, 18, 29, 0.88)');
      scrim.addColorStop(1, 'rgba(11, 15, 24, 0.96)');
    } else {
      scrim.addColorStop(0, 'rgba(250, 249, 245, 0.78)');
      scrim.addColorStop(0.24, 'rgba(250, 249, 245, 0.24)');
      scrim.addColorStop(0.46, 'rgba(250, 249, 245, 0.68)');
      scrim.addColorStop(0.66, 'rgba(250, 249, 245, 0.91)');
      scrim.addColorStop(1, 'rgba(250, 249, 245, 0.98)');
    }
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, W, H);
  } else {
    const glow = ctx.createRadialGradient(W * 0.88, H * 0.12, 40, W * 0.88, H * 0.12, 720);
    glow.addColorStop(0, isDark ? 'rgba(242, 78, 30, 0.16)' : 'rgba(242, 78, 30, 0.08)');
    glow.addColorStop(1, 'rgba(242, 78, 30, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);
  }
}

function drawTopBrandBar(
  ctx: CanvasRenderingContext2D,
  W: number,
  PAD: number,
  theme: ShareCardTheme,
  palette: ThemePalette,
  dateLabel: string
) {
  const headerY = 112;
  drawNotrofiaLogoOnCanvas(ctx, PAD, headerY - 8, 72, theme);

  ctx.textBaseline = 'middle';
  ctx.textAlign = 'left';
  ctx.font = '800 40px "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, sans-serif';
  ctx.fillStyle = palette.ink;
  const brandX = PAD + 88;
  ctx.fillText('Notrofia', brandX, headerY + 28);
  const brandW = ctx.measureText('Notrofia').width;

  ctx.beginPath();
  ctx.arc(brandX + brandW + 12, headerY + 37, 6, 0, Math.PI * 2);
  ctx.fillStyle = palette.coral;
  ctx.fill();

  ctx.textAlign = 'right';
  ctx.font = '700 28px "Space Grotesk", -apple-system, sans-serif';
  ctx.fillStyle = palette.muted;
  ctx.fillText(dateLabel.toUpperCase(), W - PAD, headerY + 28);
}

function drawKpiStrip(
  ctx: CanvasRenderingContext2D,
  report: SessionComparisonReport,
  PAD: number,
  W: number,
  cursorY: number,
  kpiHeight: number,
  palette: ThemePalette
) {
  const contentW = W - PAD * 2;
  ctx.strokeStyle = palette.hairline;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(PAD, cursorY);
  ctx.lineTo(W - PAD, cursorY);
  ctx.stroke();

  const kpiTop = cursorY + 46;
  const colW = contentW / 3;

  if (report.isCardioOnly) {
    // Cardio-only KPI strip: Duração | Atividades | Status
    ctx.textAlign = 'left';
    ctx.font = '700 22px "Plus Jakarta Sans", -apple-system, sans-serif';
    ctx.fillStyle = palette.muted;
    ctx.fillText('DURAÇÃO', PAD, kpiTop);

    const durStr = String(report.totalCardioMin);
    ctx.font = '700 54px "Space Grotesk", sans-serif';
    ctx.fillStyle = palette.ink;
    ctx.fillText(durStr, PAD, kpiTop + 62);
    const durW = ctx.measureText(durStr).width;
    ctx.font = '600 26px "Space Grotesk", sans-serif';
    ctx.fillStyle = palette.muted;
    ctx.fillText(' min', PAD + durW, kpiTop + 62);

    ctx.strokeStyle = palette.hairline;
    ctx.beginPath();
    ctx.moveTo(PAD + colW, cursorY + 26);
    ctx.lineTo(PAD + colW, cursorY + kpiHeight - 26);
    ctx.stroke();

    const col2X = PAD + colW + 34;
    ctx.font = '700 22px "Plus Jakarta Sans", -apple-system, sans-serif';
    ctx.fillStyle = palette.muted;
    ctx.fillText('REGISTROS', col2X, kpiTop);
    ctx.font = '700 54px "Space Grotesk", sans-serif';
    ctx.fillStyle = palette.ink;
    ctx.fillText(String(report.currentSets), col2X, kpiTop + 62);

    ctx.strokeStyle = palette.hairline;
    ctx.beginPath();
    ctx.moveTo(PAD + colW * 2, cursorY + 26);
    ctx.lineTo(PAD + colW * 2, cursorY + kpiHeight - 26);
    ctx.stroke();

    const col3X = PAD + colW * 2 + 34;
    ctx.font = '700 22px "Plus Jakarta Sans", -apple-system, sans-serif';
    ctx.fillStyle = palette.muted;
    ctx.fillText('SEQUÊNCIA', col3X, kpiTop);
    ctx.font = '700 46px "Plus Jakarta Sans", -apple-system, sans-serif';
    ctx.fillStyle = palette.coral;
    ctx.fillText('Ativa', col3X, kpiTop + 62);
  } else {
    // Coluna 1: Volume
    ctx.textAlign = 'left';
    ctx.font = '700 22px "Plus Jakarta Sans", -apple-system, sans-serif';
    ctx.fillStyle = palette.muted;
    ctx.fillText('VOLUME', PAD, kpiTop);

    const volStr = report.currentVolumeKg.toLocaleString('pt-BR');
    ctx.font = '700 54px "Space Grotesk", sans-serif';
    ctx.fillStyle = palette.ink;
    ctx.fillText(volStr, PAD, kpiTop + 62);
    const volNumW = ctx.measureText(volStr).width;
    ctx.font = '600 26px "Space Grotesk", sans-serif';
    ctx.fillStyle = palette.muted;
    ctx.fillText(' kg', PAD + volNumW, kpiTop + 62);

    if (report.volumeDeltaPct !== undefined) {
      ctx.font = '700 26px "Space Grotesk", sans-serif';
      ctx.fillStyle =
        report.volumeDeltaPct > 0
          ? palette.green
          : report.volumeDeltaPct < 0
          ? palette.coral
          : palette.muted;
      ctx.fillText(formatDelta(report.volumeDeltaPct), PAD, kpiTop + 104);
    }

    // Divisória vertical 1
    ctx.strokeStyle = palette.hairline;
    ctx.beginPath();
    ctx.moveTo(PAD + colW, cursorY + 26);
    ctx.lineTo(PAD + colW, cursorY + kpiHeight - 26);
    ctx.stroke();

    // Coluna 2: Séries
    const col2X = PAD + colW + 34;
    ctx.font = '700 22px "Plus Jakarta Sans", -apple-system, sans-serif';
    ctx.fillStyle = palette.muted;
    ctx.fillText('SÉRIES', col2X, kpiTop);

    ctx.font = '700 54px "Space Grotesk", sans-serif';
    ctx.fillStyle = palette.ink;
    ctx.fillText(String(report.currentSets), col2X, kpiTop + 62);

    if (report.previousSets !== undefined) {
      ctx.font = '500 26px "Space Grotesk", sans-serif';
      ctx.fillStyle = palette.muted;
      ctx.fillText(`ant. ${report.previousSets}`, col2X, kpiTop + 104);
    }

    // Divisória vertical 2
    ctx.strokeStyle = palette.hairline;
    ctx.beginPath();
    ctx.moveTo(PAD + colW * 2, cursorY + 26);
    ctx.lineTo(PAD + colW * 2, cursorY + kpiHeight - 26);
    ctx.stroke();

    // Coluna 3: Evolução (sem jargão 1RM)
    const col3X = PAD + colW * 2 + 34;
    ctx.font = '700 22px "Plus Jakarta Sans", -apple-system, sans-serif';
    ctx.fillStyle = palette.muted;
    ctx.fillText('EVOLUÇÃO', col3X, kpiTop);

    ctx.font = '700 54px "Space Grotesk", sans-serif';
    ctx.fillStyle =
      report.avgProgressionPct === undefined
        ? palette.ink
        : report.avgProgressionPct > 0
        ? palette.green
        : report.avgProgressionPct < 0
        ? palette.coral
        : palette.ink;
    ctx.fillText(
      report.avgProgressionPct !== undefined ? formatDelta(report.avgProgressionPct) : 'Base',
      col3X,
      kpiTop + 62
    );

    ctx.font = '500 26px "Plus Jakarta Sans", -apple-system, sans-serif';
    ctx.fillStyle = palette.muted;
    ctx.fillText(report.previousDateLabel ? 'Força est.' : '1ª marca', col3X, kpiTop + 104);
  }

  ctx.strokeStyle = palette.hairline;
  ctx.beginPath();
  ctx.moveTo(PAD, cursorY + kpiHeight);
  ctx.lineTo(W - PAD, cursorY + kpiHeight);
  ctx.stroke();
}

function drawRowRightBadge(
  ctx: CanvasRenderingContext2D,
  row: SessionComparisonExerciseRow,
  rightX: number,
  y: number,
  palette: ThemePalette
) {
  ctx.textAlign = 'right';
  if (row.trend === 'cardio') {
    ctx.font = '700 24px "Plus Jakarta Sans", -apple-system, sans-serif';
    ctx.fillStyle = palette.muted;
    ctx.fillText('CARDIO', rightX, y);
  } else if (row.trend === 'up') {
    ctx.font = '700 34px "Space Grotesk", sans-serif';
    ctx.fillStyle = palette.green;
    ctx.fillText(`↗ ${formatDelta(row.deltaPct)}`, rightX, y);
  } else if (row.trend === 'down') {
    ctx.font = '700 34px "Space Grotesk", sans-serif';
    ctx.fillStyle = palette.coral;
    ctx.fillText(`↘ ${formatDelta(row.deltaPct)}`, rightX, y);
  } else if (row.trend === 'same') {
    ctx.font = '600 30px "Space Grotesk", sans-serif';
    ctx.fillStyle = palette.muted;
    ctx.fillText('— 0,0%', rightX, y);
  } else {
    ctx.font = '700 24px "Plus Jakarta Sans", -apple-system, sans-serif';
    ctx.fillStyle = palette.muted;
    ctx.fillText('BASE', rightX, y);
  }
}

export async function renderShareCardToCanvas(
  canvas: HTMLCanvasElement,
  options: ShareCardOptions
): Promise<void> {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      // prossegue com fallback do sistema
    }
  }

  const { report, theme, layout = 'editorial', backgroundImage } = options;
  const W = SHARE_CARD_WIDTH;
  const H = SHARE_CARD_HEIGHT;
  const PAD = 88;
  const contentW = W - PAD * 2;
  const isDark = theme === 'dark';

  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const palette: ThemePalette = isDark
    ? {
        bg: '#111622',
        ink: '#FAF9F5',
        muted: 'rgba(250, 249, 245, 0.64)',
        subtle: 'rgba(250, 249, 245, 0.38)',
        hairline: 'rgba(250, 249, 245, 0.14)',
        coral: '#FF6030',
        green: '#22C55E',
        sheetFill: backgroundImage ? 'rgba(17, 22, 34, 0.84)' : '#161D2E',
      }
    : {
        bg: '#FAF9F5',
        ink: '#161F30',
        muted: 'rgba(22, 31, 48, 0.60)',
        subtle: 'rgba(22, 31, 48, 0.38)',
        hairline: 'rgba(22, 31, 48, 0.12)',
        coral: '#F24E1E',
        green: '#16A34A',
        sheetFill: backgroundImage ? 'rgba(250, 249, 245, 0.86)' : '#FFFFFF',
      };

  drawBackgroundLayer(ctx, W, H, theme, palette, backgroundImage, layout === 'poster');
  drawTopBrandBar(ctx, W, PAD, theme, palette, report.currentDateLabel);

  // =========================================================
  // LAYOUT 2: PÔSTER (Foto-First / Foco no Hero + KPIs no rodapé)
  // =========================================================
  if (layout === 'poster') {
    ctx.textBaseline = 'alphabetic';
    const baseHeroY = backgroundImage ? H - 485 : H * 0.56;

    ctx.textAlign = 'left';
    ctx.font = '700 26px "Plus Jakarta Sans", -apple-system, sans-serif';
    ctx.fillStyle = palette.coral;
    ctx.fillText(report.isCardioOnly ? 'CARDIO CONCLUÍDO' : 'TREINO CONCLUÍDO', PAD, baseHeroY);

    ctx.font = '800 96px "Plus Jakarta Sans", -apple-system, sans-serif';
    ctx.fillStyle = palette.ink;
    ctx.fillText(truncateText(ctx, report.workoutName, contentW), PAD, baseHeroY + 98);

    ctx.font = '500 30px "Plus Jakarta Sans", -apple-system, sans-serif';
    ctx.fillStyle = palette.muted;
    const posterSub = report.isCardioOnly
      ? `${report.currentDateLabel} · Sequência ativa`
      : report.previousDateLabel
      ? `${report.currentDateLabel} vs ${report.previousDateLabel} · ${report.rows.length} exercício${
          report.rows.length === 1 ? '' : 's'
        }`
      : `${report.currentDateLabel} · ${report.rows.length} exercício${
          report.rows.length === 1 ? '' : 's'
        }`;
    ctx.fillText(posterSub, PAD, baseHeroY + 148);

    drawKpiStrip(ctx, report, PAD, W, baseHeroY + 194, 185, palette);

    const footerY = H - 82;
    ctx.textAlign = 'left';
    ctx.font = '700 24px "Plus Jakarta Sans", -apple-system, sans-serif';
    ctx.fillStyle = palette.subtle;
    ctx.fillText('notrofia.app', PAD, footerY);

    ctx.textAlign = 'right';
    ctx.font = '600 24px "Space Grotesk", sans-serif';
    ctx.fillText(`${report.currentSets} registros`, W - PAD, footerY);
    return;
  }

  // =========================================================
  // LAYOUT 3: FICHA (Caderno / Recibo Editorial Assinatura Notrofia)
  // =========================================================
  if (layout === 'ficha') {
    const cardX = 64;
    const cardW = W - cardX * 2;
    const innerPad = 60;
    const cardRight = cardX + cardW - innerPad;
    const innerW = cardW - innerPad * 2;

    const maxRows = Math.min(8, report.rows.length);
    const visibleRows = report.rows.slice(0, maxRows);
    const rowH = 98;
    const headerBlockH = 265;
    const summaryH = 155;
    const cardH = Math.min(H - 310, headerBlockH + visibleRows.length * rowH + summaryH + 60);
    const cardY = backgroundImage ? H - cardH - 86 : Math.round((H - cardH + 70) / 2);

    // Folha de caderno limpa com moldura fina
    drawRoundedRect(ctx, cardX, cardY, cardW, cardH, 34);
    ctx.fillStyle = palette.sheetFill;
    ctx.fill();
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = palette.hairline;
    ctx.stroke();

    // 3 Furos de espiral no topo da folha (assinatura Notrofia)
    [W / 2 - 110, W / 2, W / 2 + 110].forEach((rx) => {
      ctx.beginPath();
      ctx.arc(rx, cardY + 42, 10, 0, Math.PI * 2);
      ctx.fillStyle = palette.coral;
      ctx.fill();
    });

    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    ctx.font = '700 23px "Space Grotesk", sans-serif';
    ctx.fillStyle = palette.coral;
    ctx.fillText(
      `FICHA DO DIA · ${report.currentDateLabel.toUpperCase()}`,
      cardX + innerPad,
      cardY + 124
    );

    ctx.font = '800 72px "Plus Jakarta Sans", -apple-system, sans-serif';
    ctx.fillStyle = palette.ink;
    ctx.fillText(truncateText(ctx, report.workoutName, innerW), cardX + innerPad, cardY + 206);

    // Linha tracejada tipo bloco/recibo
    const dashY1 = cardY + 245;
    ctx.save();
    ctx.setLineDash([8, 8]);
    ctx.strokeStyle = palette.hairline;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cardX + innerPad, dashY1);
    ctx.lineTo(cardRight, dashY1);
    ctx.stroke();
    ctx.restore();

    visibleRows.forEach((row, idx) => {
      const y = dashY1 + 56 + idx * rowH;
      ctx.textAlign = 'left';
      ctx.font = '700 30px "Plus Jakarta Sans", -apple-system, sans-serif';
      ctx.fillStyle = palette.ink;
      ctx.fillText(truncateText(ctx, row.exerciseName, innerW - 190), cardX + innerPad, y);

      ctx.font = '600 24px "Space Grotesk", sans-serif';
      ctx.fillStyle = palette.muted;
      const detail =
        row.type === 'strength'
          ? `${row.setsCount}× · ${row.currentDisplay}`
          : row.currentDisplay;
      ctx.fillText(detail, cardX + innerPad, y + 34);

      drawRowRightBadge(ctx, row, cardRight, y + 18, palette);
    });

    const dashY2 = cardY + cardH - summaryH;
    ctx.save();
    ctx.setLineDash([8, 8]);
    ctx.strokeStyle = palette.hairline;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cardX + innerPad, dashY2);
    ctx.lineTo(cardRight, dashY2);
    ctx.stroke();
    ctx.restore();

    ctx.textAlign = 'left';
    ctx.font = '700 22px "Plus Jakarta Sans", -apple-system, sans-serif';
    ctx.fillStyle = palette.muted;
    ctx.fillText(report.isCardioOnly ? 'DURAÇÃO' : 'TOTAL', cardX + innerPad, dashY2 + 54);

    ctx.font = '700 40px "Space Grotesk", sans-serif';
    ctx.fillStyle = palette.ink;
    ctx.fillText(
      report.isCardioOnly
        ? `${report.totalCardioMin} min · ${report.currentSets} reg.`
        : `${report.currentVolumeKg.toLocaleString('pt-BR')} kg · ${report.currentSets} séries`,
      cardX + innerPad,
      dashY2 + 104
    );

    if (!report.isCardioOnly && report.avgProgressionPct !== undefined) {
      ctx.textAlign = 'right';
      ctx.font = '700 38px "Space Grotesk", sans-serif';
      ctx.fillStyle =
        report.avgProgressionPct > 0
          ? palette.green
          : report.avgProgressionPct < 0
          ? palette.coral
          : palette.muted;
      ctx.fillText(formatDelta(report.avgProgressionPct), cardRight, dashY2 + 104);
    }
    return;
  }

  // =========================================================
  // LAYOUT 1 (PADRÃO): EDITORIAL COMPLETO
  // =========================================================
  const maxVisibleRows = report.rows.length > 7 ? 6 : report.rows.length;
  const visibleRows = report.rows.slice(0, maxVisibleRows);
  const hiddenCount = report.rows.length - visibleRows.length;

  const rowHeight = 122;
  const heroHeight = 205;
  const kpiHeight = 195;
  const extraHeight = hiddenCount > 0 ? 64 : 0;
  const blockHeight = heroHeight + kpiHeight + visibleRows.length * rowHeight + extraHeight;

  let cursorY = backgroundImage
    ? Math.max(380, H - 172 - blockHeight)
    : Math.max(300, Math.round((H - 150 - blockHeight) / 2) + 46);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  ctx.font = '700 26px "Plus Jakarta Sans", -apple-system, sans-serif';
  ctx.fillStyle = palette.coral;
  ctx.fillText(report.isCardioOnly ? 'CARDIO CONCLUÍDO' : 'TREINO CONCLUÍDO', PAD, cursorY);

  cursorY += 86;
  ctx.font = '800 84px "Plus Jakarta Sans", -apple-system, sans-serif';
  ctx.fillStyle = palette.ink;
  ctx.fillText(truncateText(ctx, report.workoutName, contentW), PAD, cursorY);

  cursorY += 46;
  ctx.font = '500 30px "Plus Jakarta Sans", -apple-system, sans-serif';
  ctx.fillStyle = palette.muted;
  const subtitle = report.isCardioOnly
    ? `${report.currentDateLabel} · Sequência preservada`
    : report.previousDateLabel
    ? `${report.currentDateLabel} vs ${report.previousDateLabel}`
    : `${report.currentDateLabel} · Sessão base`;
  ctx.fillText(subtitle, PAD, cursorY);

  cursorY += 56;

  drawKpiStrip(ctx, report, PAD, W, cursorY, kpiHeight, palette);
  cursorY += kpiHeight;

  visibleRows.forEach((row, idx) => {
    const rowTop = cursorY + idx * rowHeight;

    if (idx > 0) {
      ctx.strokeStyle = palette.hairline;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(PAD, rowTop);
      ctx.lineTo(W - PAD, rowTop);
      ctx.stroke();
    }

    ctx.textAlign = 'left';
    ctx.font = '700 34px "Plus Jakarta Sans", -apple-system, sans-serif';
    ctx.fillStyle = palette.ink;
    ctx.fillText(truncateText(ctx, row.exerciseName, contentW - 210), PAD, rowTop + 52);

    ctx.font = '600 26px "Space Grotesk", sans-serif';
    let xPos = PAD;
    if (row.type === 'strength') {
      const setsPrefix = `${row.setsCount}× · `;
      ctx.fillStyle = palette.muted;
      ctx.fillText(setsPrefix, xPos, rowTop + 92);
      xPos += ctx.measureText(setsPrefix).width;
    }

    ctx.fillStyle = palette.ink;
    ctx.fillText(row.currentDisplay, xPos, rowTop + 92);

    if (row.type === 'strength' && row.previousDisplay) {
      const curW = ctx.measureText(row.currentDisplay).width;
      ctx.fillStyle = palette.subtle;
      ctx.fillText('  ←  ', xPos + curW, rowTop + 92);
      const arrowW = ctx.measureText('  ←  ').width;
      ctx.fillStyle = palette.muted;
      ctx.fillText(row.previousDisplay, xPos + curW + arrowW, rowTop + 92);
    }

    drawRowRightBadge(ctx, row, W - PAD, rowTop + 72, palette);
  });

  if (hiddenCount > 0) {
    const moreY = cursorY + visibleRows.length * rowHeight + 44;
    ctx.textAlign = 'left';
    ctx.font = '600 26px "Plus Jakarta Sans", -apple-system, sans-serif';
    ctx.fillStyle = palette.muted;
    ctx.fillText(
      `+${hiddenCount} exercício${hiddenCount > 1 ? 's' : ''} no treino`,
      PAD,
      moreY
    );
  }

  const footerY = H - 88;
  ctx.strokeStyle = palette.hairline;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(PAD, footerY - 46);
  ctx.lineTo(W - PAD, footerY - 46);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.font = '700 24px "Plus Jakarta Sans", -apple-system, sans-serif';
  ctx.fillStyle = palette.subtle;
  ctx.fillText('notrofia', PAD, footerY);

  ctx.textAlign = 'right';
  ctx.font = '600 24px "Space Grotesk", sans-serif';
  ctx.fillStyle = palette.subtle;
  ctx.fillText(
    `${report.rows.length} exercício${report.rows.length === 1 ? '' : 's'}`,
    W - PAD,
    footerY
  );
}

export async function exportCanvasAsPngFile(
  canvas: HTMLCanvasElement,
  workoutName: string
): Promise<{ file: File; blob: Blob; filename: string }> {
  const slug = workoutName
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
  const filename = `notrofia-${slug || 'treino'}.png`;

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((b) => {
      if (b) resolve(b);
      else reject(new Error('Falha ao gerar PNG'));
    }, 'image/png');
  });

  const file = new File([blob], filename, { type: 'image/png' });
  return { file, blob, filename };
}

export function triggerPngDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
