import { BUILTIN_SPONSOR_IDS, SPONSOR_NAMES, defaultMascot } from '../assets/brand';
import type { AnnounceState, PartKind, PartMeta, ProjectState, Slide, SponsorItem, StyleState, ThanksState } from './types';

export const KINDS: readonly (readonly [PartKind, string])[] = [
  ['blade', 'Blade'],
  ['ratchet', 'Ratchet'],
  ['bit', 'Bit'],
  ['lock_chip', 'Lock Chip'],
  ['main_blade', 'Main Blade'],
  ['assist_blade', 'Assist Blade'],
  ['over_blade', 'Over Blade'],
  ['metal_blade', 'Metal Blade'],
];

export const KIND_SIZE: Record<string, number> = {
  blade: 210,
  main_blade: 190,
  over_blade: 180,
  metal_blade: 180,
  assist_blade: 150,
  lock_chip: 110,
  ratchet: 160,
  bit: 130,
};

export const FALLBACK_SIZE: readonly number[] = [200, 150, 120, 120, 120, 120];

export const COMBO_TYPES: Record<3 | 5 | 6, { label: string; slots: readonly PartKind[] }> = {
  3: { label: 'BX / UX (3 parts)', slots: ['blade', 'ratchet', 'bit'] },
  5: { label: 'CX (5 parts)', slots: ['lock_chip', 'main_blade', 'assist_blade', 'ratchet', 'bit'] },
  6: { label: 'CX (6 parts)', slots: ['lock_chip', 'over_blade', 'metal_blade', 'assist_blade', 'ratchet', 'bit'] },
};

export const MAX_PARTS = 6;
export const PLACES = 8;
export const MAX_COMBOS = 3;

export const bhId = (v: string): string | null => (typeof v === 'string' && v.startsWith('bh:') ? v.slice(3) : null);

export const comboType = (row: readonly string[]): 3 | 5 | 6 =>
  row.length >= 6 ? 6 : row.length === 5 ? 5 : 3;

export const slotKind = (row: readonly string[], j: number): PartKind | undefined =>
  COMBO_TYPES[comboType(row)].slots[j];

export const kindLabel = (k: string | undefined): string =>
  KINDS.find(([key]) => key === k)?.[1] ?? 'Part';

export function retype(row: readonly string[], n: 3 | 5 | 6, partById: Map<string, PartMeta>): string[] {
  const byKind = new Map<string, string>(
    row.map((v, j) => {
      const id = bhId(v);
      const info = id ? partById.get(id) : undefined;
      return [info?.k ?? slotKind(row, j) ?? '', v];
    }),
  );
  return COMBO_TYPES[n].slots.map((k) => byKind.get(k) ?? '');
}

export const uid = (): string => Math.random().toString(36).slice(2, 9);

export const today = (): string => {
  const d = new Date();
  return `${[d.getDate(), d.getMonth() + 1].map((n) => String(n).padStart(2, '0')).join('.')}.${d.getFullYear()}`;
};

export const nextSunday = (): string => {
  const d = new Date();
  d.setDate(d.getDate() + ((7 - d.getDay()) % 7));
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
};

export const placeLabel = (n: number): string => `${n}${['st', 'nd', 'rd'][n - 1] ?? 'th'} Place`;

export const newSlide = (place: string, i: number): Slide => ({
  id: uid(),
  place,
  mascot: defaultMascot(i),
  color: Math.min(i, 3),
  name: '',
  note: '',
  photo: null,
  fadeEdges: false,
  photoX: 290,
  photoY: 1240,
  photoScale: 1,
  combos: [
    ['', '', ''],
    ['', '', ''],
    ['', '', ''],
  ],
});

export const defaultSlides = (): Slide[] =>
  Array.from({ length: PLACES }, (_, i) => newSlide(placeLabel(i + 1), i));

export const defaultStyle = (defaultTheme = 'gurubp'): StyleState => ({
  v: 10,
  theme: defaultTheme,
  symbol: true,
  halftone: false,
  showPartNames: true,
  sponsorAnnounce: true,
  sponsorReport: true,
});

export const defaultAnnounce = (): AnnounceState => ({
  title: 'Weekly\nGathering',
  label: 'Beyblade X',
  date: nextSunday(),
  time: '14.00',
  timeNote: 'until drop',
  venue: 'Oto Bento Purwokerto',
  address: '',
  fee: '',
  feeNote: '',
  highlight: '',
  footer: 'Guyub Rukun Beyblade Purwokerto',
  layout: 0,
  mascot: 'laugh',
  color: 0,
});

export const defaultThanks = (): ThanksState => ({ mascot: 'laugh', color: 0 });

export const defaultSponsors = (): SponsorItem[] =>
  BUILTIN_SPONSOR_IDS.map((src) => ({ src, name: SPONSOR_NAMES[src], on: true }));

export const defaultState = (defaultTheme = 'gurubp'): ProjectState => ({
  mode: 'report',
  announce: defaultAnnounce(),
  thanks: defaultThanks(),
  event: { name: 'GURU BP Weekly Gathering', date: today(), corner: 'Winning\nCombo' },
  style: defaultStyle(defaultTheme),
  logo: 'default',
  sponsors: defaultSponsors(),
  slides: defaultSlides(),
  current: 0,
});
