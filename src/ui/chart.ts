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
}

type Key = Sex | 'total';
interface Layer {
  key: Key;
  values: number[];
}

const W = 600;
const H = 260;
const M = { top: 18, right: 14, bottom: 26, left: 46 };
const SVG_NS = 'http://www.w3.org/2000/svg';
const AXIS_COLOR = '#9a9aa3';
const GRID_COLOR = '#ececf0';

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

function drawAxes(svg: SVGSVGElement, input: ChartInput, x: ScaleLinear<number, number>, y: ScaleLinear<number, number>): void {
  const { years } = input.series;
  const first = years[0] ?? 0;
  const last = years[years.length - 1] ?? 0;
  for (const tick of y.ticks(4).filter((v) => v > 0)) {
    svg.append(el('line', { x1: M.left, x2: W - M.right, y1: y(tick), y2: y(tick), stroke: GRID_COLOR }));
    svg.append(el('text', { x: M.left - 6, y: y(tick) + 4, 'text-anchor': 'end', class: 'tick' }, input.formatNumber(tick)));
  }
  svg.append(el('line', { x1: M.left, x2: W - M.right, y1: y(0), y2: y(0), stroke: AXIS_COLOR }));
  const middle = Math.round((first + last) / 2 / 10) * 10;
  const yearTicks: Array<[number, string]> = [[first, 'start'], [middle, 'middle'], [last, 'end']];
  for (const [year, anchor] of yearTicks) {
    svg.append(el('text', { x: x(year), y: H - 6, 'text-anchor': anchor, class: 'tick' }, String(year)));
  }
}

function drawLayers(svg: SVGSVGElement, layers: Layer[], input: ChartInput, x: ScaleLinear<number, number>, y: ScaleLinear<number, number>): void {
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

function drawLabels(svg: SVGSVGElement, layers: Layer[], input: ChartInput, x: ScaleLinear<number, number>, y: ScaleLinear<number, number>): void {
  const placed: Array<{ x: number; rightSide: boolean }> = [];
  for (const layer of [...layers].reverse()) {
    const top = peak(input.series.years, layer.values);
    const px = x(top.year);
    const py = Math.max(y(top.count) - 10, M.top);
    const neighbour = placed.find((p) => Math.abs(p.x - px) < 120);
    // Close peaks: put this label on the other side of its peak so the two never overlap.
    const rightSide = neighbour ? !neighbour.rightSide : px > W * 0.7;
    placed.push({ x: px, rightSide });
    svg.append(
      el(
        'text',
        {
          x: px + (rightSide ? -8 : 8),
          y: py,
          'text-anchor': rightSide ? 'end' : 'start',
          fill: COLORS[layer.key],
          class: 'series-label',
        },
        input.labels[layer.key],
      ),
    );
  }
}

function attachTooltip(svg: SVGSVGElement, layers: Layer[], input: ChartInput, x: ScaleLinear<number, number>, y: ScaleLinear<number, number>): void {
  const { years } = input.series;
  const group = el('g', { class: 'tooltip', visibility: 'hidden' });
  const guide = el('line', { y1: M.top, y2: y(0), stroke: AXIS_COLOR, 'stroke-dasharray': '3 4' });
  const label = el('text', { y: M.top - 4, class: 'tooltip-text' });
  group.append(guide, label);
  const overlay = el('rect', { x: M.left, y: M.top, width: W - M.left - M.right, height: y(0) - M.top, fill: 'transparent' });
  svg.append(group, overlay);

  const show = (clientX: number): void => {
    const box = svg.getBoundingClientRect();
    if (box.width === 0) return;
    const year = Math.round(x.invert(((clientX - box.left) / box.width) * W));
    const i = Math.min(Math.max(year - (years[0] ?? 0), 0), years.length - 1);
    const at = years[i] ?? 0;
    const order: Key[] = ['F', 'M', 'total'];
    const parts = [...layers]
      .sort((a, b) => order.indexOf(a.key) - order.indexOf(b.key))
      .map((l) => `${input.labels[l.key]} ${input.formatNumber(l.values[i] ?? 0)}`);
    guide.setAttribute('x1', String(x(at)));
    guide.setAttribute('x2', String(x(at)));
    label.textContent = `${at} · ${parts.join(' · ')}`;
    const rightSide = x(at) > W / 2;
    label.setAttribute('x', String(x(at) + (rightSide ? -6 : 6)));
    label.setAttribute('text-anchor', rightSide ? 'end' : 'start');
    group.setAttribute('visibility', 'visible');
  };
  overlay.addEventListener('pointermove', (e) => show(e.clientX));
  overlay.addEventListener('pointerdown', (e) => show(e.clientX));
  overlay.addEventListener('pointerleave', () => group.setAttribute('visibility', 'hidden'));
}

/** Draws the births chart into the SVG, replacing whatever was there. */
export function renderChart(svg: SVGSVGElement, input: ChartInput): void {
  svg.replaceChildren();
  svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  svg.setAttribute('role', 'img');

  const { years } = input.series;
  const layers = layersFor(input);
  const max = Math.max(1, ...layers.flatMap((l) => l.values));
  const x = scaleLinear().domain([years[0] ?? 0, years[years.length - 1] ?? 1]).range([M.left, W - M.right]);
  const y = scaleLinear().domain([0, max]).nice(4).range([H - M.bottom, M.top]);

  drawAxes(svg, input, x, y);
  drawLayers(svg, layers, input, x, y);
  drawLabels(svg, layers, input, x, y);
  attachTooltip(svg, layers, input, x, y);
}
