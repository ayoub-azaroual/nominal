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

  it('keeps both labels inside the chart when the peaks sit at an edge (Marie-like, Dylan-like)', () => {
    const inside = (): void => {
      for (const label of svg.querySelectorAll('text.series-label')) {
        const x = Number(label.getAttribute('x'));
        const width = (label.textContent ?? '').length * 13 * 0.62;
        const left = label.getAttribute('text-anchor') === 'end' ? x - width : x;
        expect(left).toBeGreaterThanOrEqual(0);
        expect(left + width).toBeLessThanOrEqual(600);
      }
    };
    draw({ name: 'Marie', F: [[1900, 50000]], M: [[1901, 300]] });
    inside();
    draw({ name: 'Dylan', F: [[2024, 100]], M: [[2025, 3000]] });
    inside();
  });

  it('keeps each label next to its own curve when the peaks are at very different heights', () => {
    draw({ name: 'Marie', F: [[1900, 50000]], M: [[1901, 1500]] });
    const yOf = (sex: string): number =>
      Number([...svg.querySelectorAll('text.series-label')].find((t) => t.getAttribute('fill') === (sex === 'F' ? '#e8558f' : '#4a8cf0'))?.getAttribute('y'));
    expect(yOf('M') - yOf('F')).toBeGreaterThan(100);
  });

  it('draws at the real width on a phone, taller, with labels inside', () => {
    renderChart(svg, {
      series: toSeries({ name: 'Marie', F: [[1900, 50000]], M: [[1901, 300]] }, RANGE),
      mode: 'split',
      showF: true,
      showM: true,
      labels: LABELS,
      formatNumber: String,
      width: 324,
    });
    const [, , w, h] = (svg.getAttribute('viewBox') ?? '').split(' ').map(Number);
    expect(w).toBe(324);
    expect(h).toBeGreaterThanOrEqual(220);
    for (const label of svg.querySelectorAll('text.series-label')) {
      const x = Number(label.getAttribute('x'));
      const width = (label.textContent ?? '').length * 13 * 0.62;
      const left = label.getAttribute('text-anchor') === 'end' ? x - width : x;
      expect(left).toBeGreaterThanOrEqual(0);
      expect(left + width).toBeLessThanOrEqual(324);
    }
  });

  it('describes itself for screen readers', () => {
    draw(CAMILLE);
    expect(svg.getAttribute('role')).toBe('img');
  });
});
