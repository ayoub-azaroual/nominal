import type { Sex } from './lib/types';

export const SOURCE_ID = 'insee-fr';

export const COLORS: Readonly<Record<Sex | 'total', string>> = {
  F: '#e8558f',
  M: '#4a8cf0',
  total: '#16161d',
};

/** Names with a good story, shown at random when the page opens without a name. */
export const FEATURED_NAMES: readonly string[] = ['Camille', 'Dominique', 'Claude', 'Louise', 'Léa', 'Kevin', 'Jean', 'Emma'];
