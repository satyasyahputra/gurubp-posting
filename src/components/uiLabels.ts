import type { MascotId } from '../assets/brand';

export const RANK_LABELS: readonly string[] = [
  '1st Place',
  '2nd Place',
  '3rd Place',
  '4th–8th',
];

export const THEME_LABELS: Record<string, string> = {
  gurubp: 'GURU BP',
  podium: 'Gold Silver Bronze',
  red: 'Red & Black',
  yellow: 'Yellow & Black',
  green: 'Neon Green',
  orange: 'Orange',
  purple: 'Purple & Pink',
  teal: 'Teal & Cream',
  pink: 'Pink & Maroon',
  mono: 'Black & White',
};

export function getThemeLabel(id: string, fallback: string): string {
  return Object.hasOwn(THEME_LABELS, id) ? THEME_LABELS[id] : fallback;
}

export const MASCOT_LABELS: Record<MascotId, string> = {
  laugh: 'Laugh',
  glasses: 'Cool',
  think: 'Think',
  angry: 'Fierce',
  dizzy: 'Dizzy',
  bstn: 'BSTN',
};

export const ANNOUNCE_LAYOUT_LABELS: Record<string, string> = {
  ring: 'Ring',
  'big-date': 'Big Date',
  ticket: 'Ticket',
  'close-up': 'Close-up',
};

export function getAnnounceLayoutLabel(id: string, fallback: string): string {
  return Object.hasOwn(ANNOUNCE_LAYOUT_LABELS, id) ? ANNOUNCE_LAYOUT_LABELS[id] : fallback;
}
