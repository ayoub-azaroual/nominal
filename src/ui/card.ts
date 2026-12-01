import { scaleLinear } from 'd3-scale';
import { area, curveMonotoneX, line } from 'd3-shape';
import { COLORS } from '../config';
import { dominantSex } from '../lib/stats';
import type { ChartMode, Figures, Series, Sex } from '../lib/types';

export interface CardInput {
  name: string;
  headline: string;
  figures: Figures;
  figureLabels: { year: string; count: string };
  series: Series;
  mode: ChartMode;
  showF: boolean;
  showM: boolean;
  footer: string;
  formatNumber: (n: number) => string;
}

export const CARD_WIDTH = 1200;
export const CARD_HEIGHT = 675;
const PAD = 64;
const FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";
const INK = COLORS.total;
const MUTED = '#8a8a94';

/** "Jean-Pierre" → "nominal-jean-pierre.png" (no accents or spaces, safe on every system). */
export function cardFileName(name: string): string {
  const slug = name
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  return `nominal-${slug}.png`;
}

/** Greedy word wrap; the last allowed line gets an ellipsis when text is left over. */
export function wrapText(measure: (s: string) => number, text: string, maxWidth: number, maxLines: number): string[] {
  const lines: string[] = [];
  for (const word of text.split(/\s+/).filter(Boolean)) {
    const current = lines[lines.length - 1];
    const candidate = current === undefined ? word : `${current} ${word}`;
    if (current !== undefined && measure(candidate) <= maxWidth) lines[lines.length - 1] = candidate;
    else lines.push(word);
  }
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  return [...kept.slice(0, -1), `${kept[kept.length - 1] ?? ''}…`];
}

function drawFigures(ctx: CanvasRenderingContext2D, input: CardInput): number {
  const year = String(input.figures.year);
  const count = input.formatNumber(input.figures.count);
  // Each column is as wide as its value or its label, whichever is wider, so nothing crosses the margin.
  ctx.font = `500 20px ${FONT}`;
  const yearLabelWidth = ctx.measureText(input.figureLabels.year).width;
  const countLabelWidth = ctx.measureText(input.figureLabels.count).width;
  ctx.font = `800 68px ${FONT}`;
  const countWidth = Math.max(ctx.measureText(count).width, countLabelWidth);
  const yearWidth = Math.max(ctx.measureText(year).width, yearLabelWidth);
  const countX = CARD_WIDTH - PAD - countWidth;
  const yearX = countX - 44 - yearWidth;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = COLORS[input.figures.color];
  ctx.fillText(year, yearX, PAD + 60);
  ctx.fillStyle = INK;
  ctx.fillText(count, countX, PAD + 60);
  ctx.font = `500 20px ${FONT}`;
  ctx.fillStyle = MUTED;
  ctx.fillText(input.figureLabels.year, yearX, PAD + 92);
  ctx.fillText(input.figureLabels.count, countX, PAD + 92);
  return yearX;
}

function drawTitle(ctx: CanvasRenderingContext2D, input: CardInput, maxRight: number): void {
  const maxWidth = maxRight - PAD - 40;
  ctx.fillStyle = INK;
  ctx.font = `800 80px ${FONT}`;
  ctx.fillText(input.name, PAD, PAD + 64, maxWidth);
  ctx.font = `600 28px ${FONT}`;
  ctx.fillStyle = '#55555e';
  wrapText((s) => ctx.measureText(s).width, input.headline, maxWidth, 3).forEach((text, i) => {
    ctx.fillText(text, PAD, PAD + 112 + i * 36);
  });
}

function drawCurves(ctx: CanvasRenderingContext2D, input: CardInput): void {
  const { series, mode } = input;
  const top = 300;
  const bottom = CARD_HEIGHT - 92;
  const keys: Array<Sex | 'total'> = mode === 'total' ? ['total'] : (['F', 'M'] as const).filter((s) => (s === 'F' ? input.showF : input.showM));
  const main = mode === 'total' ? 'total' : dominantSex(series);
  const ordered = [...keys].sort((a, b) => (a === main ? 1 : 0) - (b === main ? 1 : 0));
  const max = Math.max(1, ...ordered.flatMap((k) => series[k]));
  const x = scaleLinear().domain([series.years[0] ?? 0, series.years[series.years.length - 1] ?? 1]).range([PAD, CARD_WIDTH - PAD]);
  const y = scaleLinear().domain([0, max]).range([bottom, top]);

  for (const key of ordered) {
    const points = series[key].map((v, i) => [x(series.years[i] ?? 0), y(v)] as [number, number]);
    if (key === main) {
      const gradient = ctx.createLinearGradient(0, top, 0, bottom);
      gradient.addColorStop(0, `${COLORS[key]}59`);
      gradient.addColorStop(1, `${COLORS[key]}00`);
      ctx.fillStyle = gradient;
      ctx.beginPath();
      area().x((p) => p[0]).y0(bottom).y1((p) => p[1]).curve(curveMonotoneX).context(ctx)(points);
      ctx.fill();
    }
    ctx.strokeStyle = COLORS[key];
    ctx.lineWidth = key === main ? 7 : 6;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    line().curve(curveMonotoneX).context(ctx)(points);
    ctx.stroke();
  }
}

function drawFooter(ctx: CanvasRenderingContext2D, input: CardInput): void {
  const baseline = CARD_HEIGHT - PAD + 20;
  ctx.font = `500 20px ${FONT}`;
  ctx.fillStyle = MUTED;
  ctx.fillText(input.footer, PAD, baseline);
  ctx.font = `800 28px ${FONT}`;
  const dotWidth = ctx.measureText('.').width;
  const brandWidth = ctx.measureText('nominal').width;
  ctx.fillStyle = INK;
  ctx.fillText('nominal', CARD_WIDTH - PAD - brandWidth - dotWidth, baseline);
  ctx.fillStyle = COLORS.F;
  ctx.fillText('.', CARD_WIDTH - PAD - dotWidth, baseline);
}

/** Draws the share card ("figures in the header" layout) on a 1200×675 canvas. */
export function drawCard(ctx: CanvasRenderingContext2D, input: CardInput): void {
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);
  const figuresLeft = drawFigures(ctx, input);
  drawTitle(ctx, input, figuresLeft);
  drawCurves(ctx, input);
  drawFooter(ctx, input);
}

export function exportCard(input: CardInput): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = CARD_WIDTH;
  canvas.height = CARD_HEIGHT;
  const ctx = canvas.getContext('2d');
  if (!ctx) return Promise.reject(new Error('Canvas 2D is not available'));
  drawCard(ctx, input);
  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('Could not encode the card'))), 'image/png');
  });
}

function download(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** Native share sheet on touch devices that can share files; download everywhere else. */
export async function shareCard(blob: Blob, fileName: string, text: string): Promise<'shared' | 'downloaded'> {
  const file = new File([blob], fileName, { type: 'image/png' });
  const touch = window.matchMedia('(pointer: coarse)').matches;
  if (touch && typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
    try {
      await navigator.share({ files: [file], text });
      return 'shared';
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return 'shared';
    }
  }
  download(blob, fileName);
  return 'downloaded';
}
