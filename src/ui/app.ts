import { FEATURED_NAMES, SOURCE_ID, COLORS } from '../config';
import { detectLang, formatNumber, headlineText, t, type MessageKey } from '../i18n/i18n';
import { createDataClient, createLatestOnly, STALE } from '../lib/data-client';
import { pickHeadline } from '../lib/headline';
import { normalizeKey, shardId } from '../lib/normalize';
import { resolveName, suggest } from '../lib/search';
import { hasBothSexes, headlineFigures, toSeries } from '../lib/stats';
import type { ChartMode, Lang, NameEntry, Shard, SourceMeta } from '../lib/types';
import { buildSearch, readUrlState } from '../lib/url-state';
import { trackEvent } from '../analytics';
import { cardFileName, exportCard, shareCard, type CardInput } from './card';
import { renderChart } from './chart';
import { createSearchBox } from './search-box';

interface Message {
  key: Extract<MessageKey, 'error.notFound' | 'error.network'>;
  query: string;
}

interface ViewState {
  lang: Lang;
  mode: ChartMode;
  entry: NameEntry | null;
  message: Message | null;
}

interface Refs {
  root: HTMLElement;
  input: HTMLInputElement;
  listbox: HTMLUListElement;
  story: HTMLElement;
  name: HTMLElement;
  headline: HTMLElement;
  peakYear: HTMLElement;
  peakCount: HTMLElement;
  totalToggle: HTMLButtonElement;
  share: HTMLButtonElement;
  chart: SVGSVGElement;
  message: HTMLElement;
}

function query<T extends Element>(root: ParentNode, selector: string): T {
  const found = root.querySelector<T>(selector);
  if (!found) throw new Error(`Missing element: ${selector}`);
  return found;
}

function findRefs(root: HTMLElement): Refs {
  return {
    root,
    input: query(root, 'input[role="combobox"]'),
    listbox: query(root, '[role="listbox"]'),
    story: query(root, '[data-testid="story"]'),
    name: query(root, '[data-testid="name"]'),
    headline: query(root, '[data-testid="headline"]'),
    peakYear: query(root, '[data-testid="peak-year"]'),
    peakCount: query(root, '[data-testid="peak-count"]'),
    totalToggle: query(root, '[data-testid="total-toggle"]'),
    share: query(root, '[data-testid="share"]'),
    chart: query(root, 'svg.chart'),
    message: query(root, '[data-testid="message"]'),
  };
}

function applyStaticText(root: HTMLElement, lang: Lang): void {
  document.documentElement.lang = lang;
  root.querySelectorAll<HTMLElement>('[data-i18n]').forEach((node) => {
    node.textContent = t(lang, node.dataset.i18n as MessageKey);
  });
  root.querySelectorAll<HTMLInputElement>('[data-i18n-placeholder]').forEach((node) => {
    node.placeholder = t(lang, node.dataset.i18nPlaceholder as MessageKey);
  });
  root.querySelectorAll<HTMLElement>('[data-i18n-aria]').forEach((node) => {
    node.setAttribute('aria-label', t(lang, node.dataset.i18nAria as MessageKey));
  });
  root.querySelectorAll<HTMLButtonElement>('[data-lang]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.lang === lang));
  });
}

const DEFAULT_CHART_WIDTH = 600;

/** The chart is drawn at its real width so its text keeps a readable size on phones. */
function chartWidth(svg: SVGSVGElement): number {
  return svg.clientWidth || DEFAULT_CHART_WIDTH;
}

function renderStory(refs: Refs, state: ViewState, meta: SourceMeta, entry: NameEntry): void {
  const { lang, mode } = state;
  const series = toSeries(entry, meta);
  const both = hasBothSexes(entry);
  const figures = headlineFigures(series, mode);
  const fmt = (n: number): string => formatNumber(lang, n);

  refs.name.textContent = entry.name;
  refs.headline.textContent = headlineText(lang, entry.name, pickHeadline(series, mode));
  refs.peakYear.textContent = String(figures.year);
  refs.peakYear.style.color = COLORS[figures.color];
  refs.peakCount.textContent = fmt(figures.count);
  refs.totalToggle.hidden = !both;
  refs.totalToggle.setAttribute('aria-pressed', String(mode === 'total'));
  refs.chart.setAttribute('aria-label', t(lang, 'chart.label', { name: entry.name }));
  renderChart(refs.chart, {
    series,
    mode,
    showF: (entry.F?.length ?? 0) > 0,
    showM: (entry.M?.length ?? 0) > 0,
    labels: { F: t(lang, 'sex.F'), M: t(lang, 'sex.M'), total: t(lang, 'chart.total') },
    formatNumber: fmt,
    width: chartWidth(refs.chart),
  });
  document.title = `${entry.name} — Nominal`;
}

function cardInput(entry: NameEntry, lang: Lang, mode: ChartMode, meta: SourceMeta): CardInput {
  const series = toSeries(entry, meta);
  return {
    name: entry.name,
    headline: headlineText(lang, entry.name, pickHeadline(series, mode)),
    figures: headlineFigures(series, mode),
    figureLabels: { year: t(lang, 'figures.year'), count: t(lang, 'figures.count') },
    series,
    mode,
    showF: (entry.F?.length ?? 0) > 0,
    showM: (entry.M?.length ?? 0) > 0,
    // The site address on the image, so a card shared without its text still leads back here.
    footer: `${meta.firstYear} — ${meta.lastYear} · ${t(lang, 'source')} · ${location.host}`,
    formatNumber: (n) => formatNumber(lang, n),
  };
}

function render(refs: Refs, state: ViewState, meta: SourceMeta | null): void {
  applyStaticText(refs.root, state.lang);
  const { entry, message } = state;
  refs.story.hidden = entry === null || message !== null;
  refs.message.hidden = message === null;
  refs.message.textContent = message ? t(state.lang, message.key, { query: message.query }) : '';
  if (entry && meta && !message) renderStory(refs, state, meta, entry);
}

/** Wires the page: URL state, search, chart, language and Total toggles. */
export function startApp(root: HTMLElement): void {
  const refs = findRefs(root);
  const client = createDataClient((url) => fetch(url), import.meta.env.BASE_URL);
  const latestName = createLatestOnly<NameEntry | null>();
  const latestSuggestions = createLatestOnly<NameEntry[]>();
  const initial = readUrlState(location.search);
  let meta: SourceMeta | null = null;
  let state: ViewState = {
    lang: initial.lang ?? detectLang(navigator.languages),
    mode: 'split',
    entry: null,
    message: null,
  };

  const setState = (patch: Partial<ViewState>): void => {
    state = { ...state, ...patch };
    render(refs, state, meta);
  };

  const fetchEntry = async (name: string): Promise<NameEntry | null> => {
    const key = normalizeKey(name);
    if (key === '') return null;
    const id = shardId(key);
    meta ??= await client.loadMeta(SOURCE_ID);
    if (!meta.shards.includes(id)) return null;
    return resolveName(await client.loadShard(SOURCE_ID, id), name);
  };

  const showName = async (name: string): Promise<void> => {
    try {
      const entry = await latestName(fetchEntry(name));
      if (entry === STALE) return;
      if (entry) setState({ entry, mode: 'split', message: null });
      else setState({ entry: null, message: { key: 'error.notFound', query: name } });
    } catch {
      setState({ entry: null, message: { key: 'error.network', query: name } });
    }
  };

  const nameFromUrl = (): string =>
    readUrlState(location.search).name ?? FEATURED_NAMES[Math.floor(Math.random() * FEATURED_NAMES.length)] ?? 'Camille';

  createSearchBox({
    input: refs.input,
    listbox: refs.listbox,
    getSuggestions: async (q) => {
      // Every keystroke takes a ticket, even when it needs no data, so a slow older answer can never win.
      const loadShard = async (): Promise<Shard> => {
        const key = normalizeKey(q);
        if (key.length < 2) return [];
        meta ??= await client.loadMeta(SOURCE_ID);
        return meta.shards.includes(shardId(key)) ? client.loadShard(SOURCE_ID, shardId(key)) : [];
      };
      try {
        const shard = await latestSuggestions(loadShard());
        return shard === STALE ? null : suggest(shard, q);
      } catch {
        return [];
      }
    },
    onPick: (entry) => {
      history.pushState(null, '', buildSearch({ name: entry.name, lang: state.lang }));
      // Goes through the same guard as URL loads, so an older pending load cannot replace this pick.
      void latestName(Promise.resolve(entry)).then((picked) => {
        if (picked !== STALE && picked) setState({ entry: picked, mode: 'split', message: null });
      });
    },
    onSubmit: (q) => {
      history.pushState(null, '', buildSearch({ name: q.trim(), lang: state.lang }));
      void showName(q);
    },
  });

  refs.totalToggle.addEventListener('click', () => setState({ mode: state.mode === 'total' ? 'split' : 'total' }));

  refs.share.addEventListener('click', async () => {
    const { entry, lang, mode } = state;
    if (!entry || !meta) return;
    trackEvent('share-card');
    refs.share.disabled = true;
    try {
      const blob = await exportCard(cardInput(entry, lang, mode, meta));
      const link = `${location.origin}${location.pathname}${buildSearch({ name: entry.name, lang })}`;
      await shareCard(blob, cardFileName(entry.name), `${t(lang, 'share.text', { name: entry.name })} ${link}`);
    } finally {
      refs.share.disabled = false;
    }
  });

  root.querySelectorAll<HTMLButtonElement>('[data-lang]').forEach((button) => {
    button.addEventListener('click', () => {
      const lang = button.dataset.lang === 'en' ? 'en' : 'fr';
      history.replaceState(null, '', buildSearch({ name: readUrlState(location.search).name, lang }));
      setState({ lang });
    });
  });

  window.addEventListener('popstate', () => {
    const url = readUrlState(location.search);
    if (url.lang) state = { ...state, lang: url.lang };
    void showName(nameFromUrl());
  });

  let lastWidth = chartWidth(refs.chart);
  new ResizeObserver(() => {
    const width = chartWidth(refs.chart);
    if (Math.abs(width - lastWidth) < 8) return;
    lastWidth = width;
    render(refs, state, meta);
  }).observe(refs.chart);

  render(refs, state, meta);
  void showName(nameFromUrl());
}
