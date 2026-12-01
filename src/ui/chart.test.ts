// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { toSeries } from '../lib/stats';
import type { ChartMode, NameEntry } from '../lib/types';
import { renderChart } from './chart';

const RANGE = { firstYear: 1900, lastYear: 2025 };
const LABELS = { F: 'Filles', M: 'Garçons', total: 'Total' };
const CAMILLE: NameEntry = { name: 'Camille', F: [[1990, 5000], [2000, 7000]], M: [[1950, 300]] };
const LOUISE: NameEntry = { name: 'Louise', F: [[1900, 7000]] };

let svg: SVGSVGElement;

beforeEach(() => {
  document.body.innerHTML = '';
  svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  document.body.append(svg);
});

function draw(entry: NameEntry, mode: ChartMode = 'split'): void {
  renderChart(svg, {
    series: toSeries(entry, RANGE),
    mode,
    showF: (entry.F?.length ?? 0) > 0,
    showM: (entry.M?.length ?? 0) > 0,
    labels: LABELS,
    formatNumber: (n) => String(n),
  });
}

const lines = (): SVGPathElement[] => [...svg.querySelectorAll<SVGPathElement>('path.line')];
const texts = (): string[] => [...svg.querySelectorAll('text')].map((t) => t.textContent ?? '');

describe('renderChart', () => {
  it('draws a pink girls line and a blue boys line, labelled in text', () => {
    draw(CAMILLE);
    const bySex = Object.fromEntries(lines().map((p) => [p.dataset.sex, p.getAttribute('stroke')]));
    expect(lines()).toHaveLength(2);
    expect(bySex).toEqual({ F: '#e8558f', M: '#4a8cf0' });
    expect(texts()).toEqual(expect.arrayContaining(['Filles', 'Garçons']));
  });

  it('fills the area under the dominant line only', () => {
    draw(CAMILLE);
    const areas = [...svg.querySelectorAll<SVGPathElement>('path.area')];
    expect(areas).toHaveLength(1);
    expect(areas[0]?.dataset.sex).toBe('F');
  });

  it('draws one pink line for a girls-only name', () => {
    draw(LOUISE);
    expect(lines()).toHaveLength(1);
    expect(lines()[0]?.getAttribute('stroke')).toBe('#e8558f');
    expect(texts()).not.toContain('Garçons');
  });

  it('draws one dark line in total mode', () => {
    draw(CAMILLE, 'total');
    expect(lines()).toHaveLength(1);
    expect(lines()[0]?.getAttribute('stroke')).toBe('#16161d');
    expect(texts()).toContain('Total');
  });

  it('shows the first and last years on the axis', () => {
    draw(CAMILLE);
    expect(texts()).toEqual(expect.arrayContaining(['1900', '2025']));
  });

  it('redraws without duplicating elements', () => {
    draw(CAMILLE);
    const count = svg.querySelectorAll('*').length;
    draw(CAMILLE);
    expect(svg.querySelectorAll('*').length).toBe(count);
  });

  it('puts the two labels on opposite sides when the peaks are close (Dominique-like)', () => {
    draw({ name: 'Dominique', F: [[1956, 10000]], M: [[1958, 12000]] });
    const anchors = [...svg.querySelectorAll('text.series-label')].map((t) => t.getAttribute('text-anchor'));
    expect(anchors).toHaveLength(2);
    expect(new Set(anchors).size).toBe(2);
  });

  it('describes itself for screen readers', () => {
    draw(CAMILLE);
    expect(svg.getAttribute('role')).toBe('img');
  });
});
