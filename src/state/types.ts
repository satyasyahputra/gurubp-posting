import type { MascotId } from '../assets/brand';

export type PosterMode = 'announce' | 'report' | 'thanks';

export type PartKind =
  | 'blade'
  | 'ratchet'
  | 'bit'
  | 'lock_chip'
  | 'main_blade'
  | 'assist_blade'
  | 'over_blade'
  | 'metal_blade';

export interface PartMeta {
  id: string;
  k: PartKind | string;
  n: string;
  c: string;
  t: string;
  s: string;
  f: string;
}

export interface Slide {
  id: string;
  place: string;
  mascot: MascotId | '';
  color: number;
  name: string;
  note: string;
  photo: string | null;
  fadeEdges: boolean;
  photoX: number;
  photoY: number;
  photoScale: number;
  combos: string[][];
}

export interface AnnounceState {
  title: string;
  label: string;
  date: string;
  time: string;
  timeNote: string;
  venue: string;
  address: string;
  fee: string;
  feeNote: string;
  highlight: string;
  footer: string;
  layout: number;
  mascot: MascotId;
  color: number;
}

export interface ThanksState {
  mascot: MascotId;
  color: number;
}

export interface EventState {
  name: string;
  date: string;
  corner: string;
}

export interface StyleState {
  v: number;
  theme: string;
  symbol: boolean;
  halftone: boolean;
  showPartNames: boolean;
  sponsorAnnounce: boolean;
  sponsorReport: boolean;
}

export interface SponsorItem {
  src: string;
  name: string;
  on: boolean;
}

export interface CustomPart {
  name: string;
  src: string;
}

export type CustomLibrary = Record<string, CustomPart>;

export interface ProjectState {
  mode: PosterMode;
  announce: AnnounceState;
  thanks: ThanksState;
  event: EventState;
  style: StyleState;
  logo: string | null;
  sponsors: SponsorItem[];
  slides: Slide[];
  current: number;
}

export interface ProjectFile {
  app: 'gurubp-report';
  version: number;
  state: ProjectState;
  library: CustomLibrary;
}

export interface PartPickerTarget {
  ci: number;
  j: number;
  anchor: HTMLButtonElement;
}
