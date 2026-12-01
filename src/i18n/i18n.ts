import type { Headline, Lang } from '../lib/types';
import { en } from './en';
import { fr, type MessageKey } from './fr';

export type { MessageKey };

const DICTIONARIES: Readonly<Record<Lang, Readonly<Record<MessageKey, string>>>> = { fr, en };
const LOCALES: Readonly<Record<Lang, string>> = { fr: 'fr-FR', en: 'en-GB' };

export function t(lang: Lang, key: MessageKey, params: Readonly<Record<string, string>> = {}): string {
  return DICTIONARIES[lang][key].replace(/\{(\w+)\}/g, (match, name: string) => params[name] ?? match);
}

/** First supported language among the browser's preferences; English otherwise. */
export function detectLang(languages: readonly string[]): Lang {
  for (const tag of languages) {
    const primary = tag.toLowerCase().split('-')[0];
    if (primary === 'fr' || primary === 'en') return primary;
  }
  return 'en';
}

export function formatNumber(lang: Lang, n: number): string {
  return new Intl.NumberFormat(LOCALES[lang]).format(n);
}

export function headlineText(lang: Lang, name: string, h: Headline): string {
  switch (h.kind) {
    case 'flip':
      return t(lang, 'headline.flip', {
        name,
        from: t(lang, `color.${h.from}`),
        to: t(lang, `color.${h.to}`),
        decade: String(h.decade),
      });
    case 'comeback':
      return t(lang, 'headline.comeback', { name, decade: String(h.decade) });
    case 'recent':
      return t(lang, 'headline.recent', { name, decade: String(h.decade) });
    case 'peak':
      return t(lang, 'headline.peak', { name, year: String(h.year) });
  }
}
