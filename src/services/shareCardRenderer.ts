import type { SessionComparisonReport } from './analyticsEngine';

export type ShareCardTheme = 'light' | 'dark';

export interface ShareCardOptions {
  report: SessionComparisonReport;
  theme: ShareCardTheme;
  backgroundImage?: HTMLImageElement | null;
}

export const SHARE_CARD_WIDTH = 1080;
export const SHARE_CARD_HEIGHT = 1920;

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
 * Desenha a logo oficial do Notrofia (versão composta da animação) diretamente no Canvas 2D
 * com nitidez vetorial absoluta em qualquer tema (claro ou escuro).
 */
function drawNotrofiaLogoOnCanvas(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  theme: ShareCardTheme
) {
  const ink = theme === 'dark' ? '#FAF9F5' : '#161F30';
  const padFill = theme === 'dark' ? '#161F30' : '#FFFFFF';
  const coral = '#F24E1E';
  const scale = size / 140;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.translate(-10, -8);

  // 1. Barra olímpica diagonal (-34°) + 4 anilhas
  ctx.save();
  ctx.translate(80, 84);
  ctx.rotate((-34 * Math.PI) / 180);
  ctx.fillStyle = ink;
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

  // 2. Bloco de notas (-4°) + 3 argolas + monograma "N" coral
  ctx.save();
  ctx.translate(80, 84);
  ctx.rotate((-4 * Math.PI) / 180);
  ctx.translate(-80, -84);

  drawRoundedRect(ctx, 46, 37, 68, 88, 12);
  ctx.fillStyle = padFill;
  ctx.fill();
  ctx.lineWidth = 6.2;
  ctx.strokeStyle = ink;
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

    ctx.strokeStyle = ink;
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

export async function renderShareCardToCanvas(
  canvas: HTMLCanvasElement,
  options: ShareCardOptions
): Promise<void> {
  if (typeof document !== 'undefined' && 'fonts' in document) {
    try {
      await document.fonts.ready;
    } catch {
      // prossegue com fallback do sistema se necessário
    }
  }

  const { report, theme, backgroundImage } = options;
  const W = SHARE_CARD_WIDTH;
  const H = SHARE_CARD_HEIGHT;
  const PAD = 88;
  const contentW = W - PAD * 2;
  const isDark = theme === 'dark';

  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Paleta editorial por tema
  const palette = isDark
    ? {
        bg: '#111622',
        ink: '#FAF9F5',
        muted: 'rgba(250, 249, 245, 0.62)',
        subtle: 'rgba(250, 249, 245, 0.36)',
        hairline: 'rgba(250, 249, 245, 0.14)',
        coral: '#FF6030',
        green: '#22C55E',
      }
    : {
        bg: '#FAF9F5',
        ink: '#161F30',
        muted: 'rgba(22, 31, 48, 0.58)',
        subtle: 'rgba(22, 31, 48, 0.36)',
        hairline: 'rgba(22, 31, 48, 0.11)',
        coral: '#F24E1E',
        green: '#16A34A',
      };

  // 1. FUNDO (Foto com object-cover + scrim cinematográfico OU cor sólida editorial)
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

    // Scrim direcional que preserva a foto no terço superior e garante leitura nítida nos dados
    const scrim = ctx.createLinearGradient(0, 0, 0, H);
    if (isDark) {
      scrim.addColorStop(0, 'rgba(13, 18, 29, 0.68)');
      scrim.addColorStop(0.24, 'rgba(13, 18, 29, 0.20)');
      scrim.addColorStop(0.46, 'rgba(13, 18, 29, 0.56)');
      scrim.addColorStop(0.66, 'rgba(13, 18, 29, 0.86)');
      scrim.addColorStop(1, 'rgba(11, 15, 24, 0.96)');
    } else {
      scrim.addColorStop(0, 'rgba(250, 249, 245, 0.78)');
      scrim.addColorStop(0.24, 'rgba(250, 249, 245, 0.24)');
      scrim.addColorStop(0.46, 'rgba(250, 249, 245, 0.68)');
      scrim.addColorStop(0.66, 'rgba(250, 249, 245, 0.90)');
      scrim.addColorStop(1, 'rgba(250, 249, 245, 0.97)');
    }
    ctx.fillStyle = scrim;
    ctx.fillRect(0, 0, W, H);
  } else {
    // Halo atmosférico coral ultra-discreto em cor sólida
    const glow = ctx.createRadialGradient(W * 0.88, H * 0.12, 40, W * 0.88, H * 0.12, 720);
    glow.addColorStop(0, isDark ? 'rgba(242, 78, 30, 0.16)' : 'rgba(242, 78, 30, 0.08)');
    glow.addColorStop(1, 'rgba(242, 78, 30, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);
  }

  // 2. CABEÇALHO SUPERIOR (Logo oficial + Notrofia. + Data)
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
  ctx.fillText(report.currentDateLabel.toUpperCase(), W - PAD, headerY + 28);

  // 3. CÁLCULO DE ALTURA DO BLOCO EDITORIAL (Ancoragem inteligente para foto vs sólido)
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

  // 4. HERO DO TREINO
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  ctx.font = '700 26px "Plus Jakarta Sans", -apple-system, sans-serif';
  ctx.fillStyle = palette.coral;
  ctx.fillText('TREINO CONCLUÍDO', PAD, cursorY);

  cursorY += 86;
  ctx.font = '800 84px "Plus Jakarta Sans", -apple-system, sans-serif';
  ctx.fillStyle = palette.ink;
  ctx.fillText(truncateText(ctx, report.workoutName, contentW), PAD, cursorY);

  cursorY += 46;
  ctx.font = '500 30px "Plus Jakarta Sans", -apple-system, sans-serif';
  ctx.fillStyle = palette.muted;
  const subtitle = report.previousDateLabel
    ? `${report.currentDateLabel} vs ${report.previousDateLabel}`
    : `${report.currentDateLabel} · Sessão base`;
  ctx.fillText(subtitle, PAD, cursorY);

  cursorY += 56;

  // 5. FAIXA DE KPIs SEPARADA POR FILETES (Volume | Séries | Evolução)
  ctx.strokeStyle = palette.hairline;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(PAD, cursorY);
  ctx.lineTo(W - PAD, cursorY);
  ctx.stroke();

  const kpiTop = cursorY + 46;
  const colW = contentW / 3;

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

  // Coluna 3: Evolução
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
  ctx.fillText(report.previousDateLabel ? '1RM médio' : '1ª marca', col3X, kpiTop + 104);

  cursorY += kpiHeight;

  // Linha inferior da faixa KPI
  ctx.strokeStyle = palette.hairline;
  ctx.beginPath();
  ctx.moveTo(PAD, cursorY);
  ctx.lineTo(W - PAD, cursorY);
  ctx.stroke();

  // 6. LISTA DE EXERCÍCIOS (Comparativo direto em filetes finos)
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

    // Nome do exercício
    ctx.textAlign = 'left';
    ctx.font = '700 34px "Plus Jakarta Sans", -apple-system, sans-serif';
    ctx.fillStyle = palette.ink;
    ctx.fillText(truncateText(ctx, row.exerciseName, contentW - 210), PAD, rowTop + 52);

    // Melhor série (Hoje ← Anterior)
    ctx.font = '600 26px "Space Grotesk", sans-serif';
    ctx.fillStyle = palette.ink;
    ctx.fillText(row.currentDisplay, PAD, rowTop + 92);

    if (row.previousDisplay) {
      const curW = ctx.measureText(row.currentDisplay).width;
      ctx.fillStyle = palette.subtle;
      ctx.fillText('  ←  ', PAD + curW, rowTop + 92);
      const arrowW = ctx.measureText('  ←  ').width;
      ctx.fillStyle = palette.muted;
      ctx.fillText(row.previousDisplay, PAD + curW + arrowW, rowTop + 92);
    }

    // Delta à direita
    ctx.textAlign = 'right';
    if (row.trend === 'up') {
      ctx.font = '700 34px "Space Grotesk", sans-serif';
      ctx.fillStyle = palette.green;
      ctx.fillText(`↗ ${formatDelta(row.deltaPct)}`, W - PAD, rowTop + 72);
    } else if (row.trend === 'down') {
      ctx.font = '700 34px "Space Grotesk", sans-serif';
      ctx.fillStyle = palette.coral;
      ctx.fillText(`↘ ${formatDelta(row.deltaPct)}`, W - PAD, rowTop + 72);
    } else if (row.trend === 'same') {
      ctx.font = '600 30px "Space Grotesk", sans-serif';
      ctx.fillStyle = palette.muted;
      ctx.fillText('— 0,0%', W - PAD, rowTop + 72);
    } else {
      ctx.font = '700 24px "Plus Jakarta Sans", -apple-system, sans-serif';
      ctx.fillStyle = palette.muted;
      ctx.fillText('BASE', W - PAD, rowTop + 70);
    }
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

  // 7. ASSINATURA DISCRETA NO RODAPÉ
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
