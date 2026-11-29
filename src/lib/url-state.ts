import type { Lang } from './types';

export const NAME_PARAM = 'prenom';
export const LANG_PARAM = 'lang';
const LANGS: readonly Lang[] = ['fr', 'en'];

export interface UrlState {
  name: string | null;
  lang: Lang | null;
}

const isLang = (value: string | null): value is Lang => value !== null && (LANGS as readonly string[]).includes(value);

/** Reads `?prenom=…&lang=…`. Values are returned as data; the page renders them with textContent. */
export function readUrlState(search: string): UrlState {
  const params = new URLSearchParams(search);
  const name = params.get(NAME_PARAM)?.trim() ?? '';
  const lang = params.get(LANG_PARAM);
  return { name: name === '' ? null : name, lang: isLang(lang) ? lang : null };
}

/** Builds the query string for a shareable link. The name keeps its exact spelling, lowercased. */
export function buildSearch(state: { name: string | null; lang: Lang }): string {
  const params = new URLSearchParams();
  if (state.name) params.set(NAME_PARAM, state.name.toLowerCase());
  params.set(LANG_PARAM, state.lang);
  return `?${params.toString()}`;
}
