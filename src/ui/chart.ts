import { scaleLinear, type ScaleLinear } from 'd3-scale';
import { area, curveMonotoneX, line } from 'd3-shape';
import { COLORS } from '../config';
import { dominantSex, peak } from '../lib/stats';
import type { ChartMode, Series, Sex } from '../lib/types';

export interface ChartInput {
  series: Series;
  mode: ChartMode;
  showF: boolean;
  showM: boolean;
  labels: { F: string; M: string; total: string };
  formatNumber: (n: number) => string;
  /** Rendered width in CSS pixels. The chart is drawn at that size so its text keeps its real size on phones. */
  width?: number;
}

type Key = Sex | 'total';
interface Layer {
  key: Key;
  values: number[];
}

interface Frame {
  W: number;
  H: number;
  top: number;
  right: number;
  bottom: number;
  left: number;
}

interface Ctx {
  svg: SVGSVGElement;
  input: ChartInput;
  layers: Layer[];
  frame: Frame;
  x: ScaleLinear<number, number>;
  y: ScaleLinear<number, number>;
}

const DEFAULT_WIDTH = 600;
const MIN_WIDTH = 280;
const SVG_NS = 'http://www.w3.org/2000/svg';
const AXIS_COLOR = '#9a9aa3';
const GRID_COLOR = '#ececf0';
/** Series label font size in px (kept in sync with styles.css). */
const LABEL_SIZE = 13;
const LABEL_GAP = 8;

/** Wide screens get a 600×260 chart; narrow ones a taller ratio so the curves keep some height. */
function frameFor(width: number): Frame {
  const W = Math.max(MIN_WIDTH, Math.round(width));
  const H = W >= 560 ? 260 : Math.max(220, Math.round(W * 0.72));
  return { W, H, top: 22, right: 14, bottom: 26, left: 46 };
}

/** Bold system-ui averages ~0.62 em per character; enough to keep labels inside the chart. */
function estimateLabelWidth(text: string): number {
  return text.length * LABEL_SIZE * 0.62;
}

function el<K extends keyof SVGElementTagNameMap>(
  tag: K,
  attrs: Readonly<Record<string, string | number>> = {},
  text?: string,
): SVGElementTagNameMap[K] {
  const node = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
  if (text !== undefined) node.textContent = text;
  return node;
}

function layersFor(input: ChartInput): Layer[] {
  const { series, mode, showF, showM } = input;
  if (mode === 'total') return [{ key: 'total', values: series.total }];
  const sexes: Sex[] = [];
  if (showF) sexes.push('F');
  if (showM) sexes.push('M');
  // Draw the dominant sex last so its line sits on top.
  const dom = dominantSex(series);
  const lastIfDominant = (s: Sex): number => (s === dom ? 1 : 0);
  return [...sexes]
    .sort((a, b) => lastIfDominant(a) - lastIfDominant(b))
    .map((key) => ({ key, values: series[key] }));
}

function drawAxes({ svg, input, frame, x, y }: Ctx): void {
  const { years } = input.series;
  const first = years[0] ?? 0;
  const last = years[years.length - 1] ?? 0;
  for (const tick of y.ticks(4).filter((v) => v > 0)) {
    svg.append(el('line', { x1: frame.left, x2: frame.W - frame.right, y1: y(tick), y2: y(tick), stroke: GRID_COLOR }));
    svg.append(el('text', { x: frame.left - 6, y: y(tick) + 4, 'text-anchor': 'end', class: 'tick' }, input.formatNumber(tick)));
  }
  svg.append(el('line', { x1: frame.left, x2: frame.W - frame.right, y1: y(0), y2: y(0), stroke: AXIS_COLOR }));
  const middle = Math.round((first + last) / 2 / 10) * 10;
  const yearTicks: Array<[number, string]> = [[first, 'start'], [middle, 'middle'], [last, 'end']];
  for (const [year, anchor] of yearTicks) {
    svg.append(el('text', { x: x(year), y: frame.H - 6, 'text-anchor': anchor, class: 'tick' }, String(year)));
  }
}

function drawLayers({ svg, input, layers, x, y }: Ctx): void {
  const { years } = input.series;
  const main = input.mode === 'total' ? 'total' : dominantSex(input.series);
  const gradientId = 'chart-fill';
  const defs = el('defs');
  const gradient = el('linearGradient', { id: gradientId, x1: 0, x2: 0, y1: 0, y2: 1 });
  gradient.append(el('stop', { offset: 0, 'stop-color': COLORS[main], 'stop-opacity': 0.3 }));
  gradient.append(el('stop', { offset: 1, 'stop-color': COLORS[main], 'stop-opacity': 0 }));
  defs.append(gradient);
  svg.append(defs);

  for (const layer of layers) {
    const points = layer.values.map((v, i) => [x(years[i] ?? 0), y(v)] as [number, number]);
    if (layer.key === main) {
      const fill = area().x((p) => p[0]).y0(y(0)).y1((p) => p[1]).curve(curveMonotoneX)(points) ?? '';
      svg.append(el('path', { d: fill, fill: `url(#${gradientId})`, class: 'area', 'data-sex': layer.key }));
    }
    const d = line().curve(curveMonotoneX)(points) ?? '';
    svg.append(
      el('path', {
        d,
        fill: 'none',
        stroke: COLORS[layer.key],
        'stroke-width': layer.key === main ? 3.5 : 3,
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
        class: 'line',
        'data-sex': layer.key,
      }),
    );
  }
}

function drawLabels({ svg, input, layers, frame, x, y }: Ctx): void {
  const placed: Array<{ x: number; y: number; rightSide: boolean }> = [];
  for (const layer of [...layers].reverse()) {
    const top = peak(input.series.years, layer.values);
    const px = x(top.year);
    const text = input.labels[layer.key];
    const width = estimateLabelWidth(text);
    const fitsRight = px + LABEL_GAP + width <= frame.W;
    const fitsLeft = px - LABEL_GAP - width >= 0;
    const neighbour = placed.find((p) => Math.abs(p.x - px) < width + 2 * LABEL_GAP);
    // Prefer the side away from a close neighbour, then any side with room.
    const preferRight = neighbour ? !neighbour.rightSide : px <= frame.W * 0.7;
    const rightSide = preferRight ? fitsRight || !fitsLeft : !fitsLeft && fitsRight;
    // Same side as a close neighbour at about the same height: stack under its label instead of overlapping.
    const baseY = Math.max(y(top.count) - 10, frame.top + 2);
    const lineHeight = LABEL_SIZE * 1.3;
    const collides =
      neighbour !== undefined && neighbour.rightSide === rightSide && Math.abs(neighbour.y - baseY) < lineHeight;
    const py = collides ? neighbour.y + lineHeight : baseY;
    placed.push({ x: px, y: py, rightSide });
    const attrs = {
      x: px + (rightSide ? LABEL_GAP : -LABEL_GAP),
      y: py,
      'text-anchor': rightSide ? 'start' : 'end',
      fill: COLORS[layer.key],
      class: 'series-label',
    };
    svg.append(el('text', attrs, text));
  }
}

function attachTooltip({ svg, input, layers, frame, x, y }: Ctx): void {
  const { years } = input.series;
  const narrow = frame.W < 500;
  const group = el('g', { class: 'tooltip', visibility: 'hidden' });
  const guide = el('line', { y1: frame.top, y2: y(0), stroke: AXIS_COLOR, 'stroke-dasharray': '3 4' });
  const label = el('text', { y: frame.top - 8, class: 'tooltip-text' });
  group.append(guide, label);
  const overlay = el('rect', {
    x: frame.left,
    y: frame.top,
    width: frame.W - frame.left - frame.right,
    height: y(0) - frame.top,
    fill: 'transparent',
  });
  svg.append(group, overlay);

  const order: Key[] = ['F', 'M', 'total'];
  const show = (clientX: number): void => {
    const box = svg.getBoundingClientRect();
    if (box.width === 0) return;
    const year = Math.round(x.invert(((clientX - box.left) / box.width) * frame.W));
    const i = Math.min(Math.max(year - (years[0] ?? 0), 0), years.length - 1);
    const at = years[i] ?? 0;
    const parts = [...layers]
      .sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key))
      .map((l) => `${input.labels[l.key]} ${input.formatNumber(l.values[i] ?? 0)}`);
    guide.setAttribute('x1', String(x(at)));
    guide.setAttribute('x2', String(x(at)));
    label.textContent = `${at} · ${parts.join(' · ')}`;
    // On narrow screens the text is about as wide as the chart: centre it rather than following the cursor.
    const rightSide = x(at) > frame.W / 2;
    label.setAttribute('x', String(narrow ? frame.W / 2 : x(at) + (rightSide ? -6 : 6)));
    label.setAttribute('text-anchor', narrow ? 'middle' : rightSide ? 'end' : 'start');
    group.setAttribute('visibility', 'visible');
  };
  overlay.addEventListener('pointermove', (e) => show(e.clientX));
  overlay.addEventListener('pointerdown', (e) => show(e.clientX));
  overlay.addEventListener('pointerleave', () => group.setAttribute('visibility', 'hidden'));
}

/** Draws the births chart into the SVG, replacing whatever was there. */
export function renderChart(svg: SVGSVGElement, input: ChartInput): void {
  const frame = frameFor(input.width ?? DEFAULT_WIDTH);
  svg.replaceChildren();
  svg.setAttribute('viewBox', `0 0 ${frame.W} ${frame.H}`);
  svg.setAttribute('role', 'img');

  const { years } = input.series;
  const layers = layersFor(input);
  const max = Math.max(1, ...layers.flatMap((l) => l.values));
  const x = scaleLinear().domain([years[0] ?? 0, years[years.length - 1] ?? 1]).range([frame.left, frame.W - frame.right]);
  const y = scaleLinear().domain([0, max]).nice(4).range([frame.H - frame.bottom, frame.top]);
  const ctx: Ctx = { svg, input, layers, frame, x, y };

  drawAxes(ctx);
  drawLayers(ctx);
  drawLabels(ctx);
  attachTooltip(ctx);
}
