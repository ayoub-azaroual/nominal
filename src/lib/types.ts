export type Sex = 'F' | 'M';
export type Lang = 'fr' | 'en';
export type YearCount = readonly [year: number, count: number];

/** One row of a source file, after the source adapter has parsed it. */
export interface RawRecord {
  name: string;
  sex: Sex;
  year: number;
  count: number;
}

/** A first name as published: years absent from the source are not listed. */
export interface NameEntry {
  name: string;
  F?: YearCount[];
  M?: YearCount[];
}

export type Shard = NameEntry[];

export interface SourceMeta {
  id: string;
  firstYear: number;
  lastYear: number;
  sourceLabel: string;
  sourceUrl: string;
  noteKey: string;
  shards: string[];
}

/** Dense series over every year of the source; absent years are 0. */
export interface Series {
  years: number[];
  F: number[];
  M: number[];
  total: number[];
}

export type ChartMode = 'split' | 'total';

export interface Figures {
  year: number;
  count: number;
  color: Sex | 'total';
}

export type Headline =
  | { kind: 'flip'; from: Sex; to: Sex; decade: number }
  | { kind: 'comeback'; decade: number }
  | { kind: 'recent'; decade: number }
  | { kind: 'peak'; year: number };
