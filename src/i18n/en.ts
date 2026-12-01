import type { MessageKey } from './fr';

export const en: Readonly<Record<MessageKey, string>> = {
  'app.tagline': 'First names in France since 1900',
  'lang.label': 'Language',
  'search.label': 'Search a first name',
  'search.placeholder': 'Type a first name…',
  'search.suggestions': 'Suggestions',
  'chart.total': 'Total',
  'chart.label': 'Births per year for the name {name}',
  'chart.tooltip': '{year}: {count} births',
  'sex.F': 'Girls',
  'sex.M': 'Boys',
  'color.F': 'pink',
  'color.M': 'blue',
  'figures.year': 'peak year',
  'figures.count': 'births that year',
  'share.button': 'Share card',
  'share.text': 'The name {name} in France since 1900',
  'error.notFound': 'No result for “{query}”. This name may be too rare to be published by INSEE.',
  'error.network': 'Could not load the data. Check your connection and try again.',
  'note.insee':
    'Years missing from the INSEE data (name too rare that year) are shown as 0. Counts rounded to the nearest 5 by INSEE.',
  source: 'Source: INSEE',
  'headline.flip': '{name} went from {from} to {to} in the {decade}s.',
  'headline.comeback': '{name} has been making a comeback since the {decade}s.',
  'headline.recent': '{name} first appeared in the {decade}s.',
  'headline.peak': '{name} peaked in {year}.',
};
