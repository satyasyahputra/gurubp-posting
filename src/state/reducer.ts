import {
  defaultSlides,
  newSlide,
  placeLabel,
  retype,
  today,
} from './defaults';
import type {
  AnnounceState,
  CustomLibrary,
  CustomPart,
  EventState,
  PartMeta,
  PosterMode,
  ProjectState,
  Slide,
  SponsorItem,
  StyleState,
  ThanksState,
} from './types';

export interface AppData {
  state: ProjectState;
  library: CustomLibrary;
}

export type AppAction =
  | { type: 'set-mode'; mode: PosterMode }
  | { type: 'set-announce'; patch: Partial<AnnounceState> }
  | { type: 'set-thanks'; patch: Partial<ThanksState> }
  | { type: 'set-event'; patch: Partial<EventState> }
  | { type: 'set-style'; patch: Partial<StyleState> }
  | { type: 'set-logo'; logo: string | null }
  | { type: 'select-slide'; index: number }
  | { type: 'add-slide' }
  | { type: 'delete-slide' }
  | { type: 'move-slide'; delta: -1 | 1 }
  | { type: 'update-slide'; patch: Partial<Slide> }
  | { type: 'reset-photo' }
  | { type: 'delete-photo' }
  | { type: 'add-combo' }
  | { type: 'delete-combo'; comboIndex: number }
  | { type: 'set-combo-type'; comboIndex: number; count: 3 | 5 | 6; partById: Map<string, PartMeta> }
  | { type: 'set-part'; comboIndex: number; slotIndex: number; value: string }
  | { type: 'add-sponsors'; items: SponsorItem[] }
  | { type: 'update-sponsor'; index: number; patch: Partial<SponsorItem> }
  | { type: 'delete-sponsor'; index: number }
  | { type: 'add-library-parts'; items: CustomPart[] }
  | { type: 'delete-library-part'; key: string }
  | { type: 'new-gathering' }
  | { type: 'load-project'; state: ProjectState; library?: CustomLibrary };

function updateCurrentSlide(state: ProjectState, fn: (slide: Slide) => Slide): ProjectState {
  const slides = state.slides.map((s, idx) => (idx === state.current ? fn(s) : s));
  return { ...state, slides };
}

export function appReducer(data: AppData, action: AppAction): AppData {
  const { state, library } = data;
  switch (action.type) {
    case 'set-mode':
      return { ...data, state: { ...state, mode: action.mode } };
    case 'set-announce':
      return { ...data, state: { ...state, announce: { ...state.announce, ...action.patch } } };
    case 'set-thanks':
      return { ...data, state: { ...state, thanks: { ...state.thanks, ...action.patch } } };
    case 'set-event':
      return { ...data, state: { ...state, event: { ...state.event, ...action.patch } } };
    case 'set-style':
      return { ...data, state: { ...state, style: { ...state.style, ...action.patch } } };
    case 'set-logo':
      return { ...data, state: { ...state, logo: action.logo } };
    case 'select-slide': {
      const index = Math.max(0, Math.min(state.slides.length - 1, action.index));
      return { ...data, state: { ...state, current: index } };
    }
    case 'add-slide': {
      const n = state.slides.length + 1;
      const slides = [...state.slides, newSlide(placeLabel(n), n - 1)];
      return { ...data, state: { ...state, slides, current: slides.length - 1 } };
    }
    case 'delete-slide': {
      if (state.slides.length <= 1) return data;
      const slides = state.slides.filter((_, idx) => idx !== state.current);
      const current = Math.max(0, state.current - 1);
      return { ...data, state: { ...state, slides, current } };
    }
    case 'move-slide': {
      const to = state.current + action.delta;
      if (to < 0 || to >= state.slides.length) return data;
      const slides = [...state.slides];
      [slides[state.current], slides[to]] = [slides[to], slides[state.current]];
      return { ...data, state: { ...state, slides, current: to } };
    }
    case 'update-slide':
      return { ...data, state: updateCurrentSlide(state, (s) => ({ ...s, ...action.patch })) };
    case 'reset-photo':
      return {
        ...data,
        state: updateCurrentSlide(state, (s) => ({ ...s, photoX: 290, photoY: 1240, photoScale: 1 })),
      };
    case 'delete-photo':
      return { ...data, state: updateCurrentSlide(state, (s) => ({ ...s, photo: null })) };
    case 'add-combo':
      return {
        ...data,
        state: updateCurrentSlide(state, (s) => ({
          ...s,
          combos: [...s.combos, ['', '', '']],
        })),
      };
    case 'delete-combo':
      return {
        ...data,
        state: updateCurrentSlide(state, (s) => ({
          ...s,
          combos: s.combos.filter((_, idx) => idx !== action.comboIndex),
        })),
      };
    case 'set-combo-type':
      return {
        ...data,
        state: updateCurrentSlide(state, (s) => ({
          ...s,
          combos: s.combos.map((row, idx) =>
            idx === action.comboIndex ? retype(row, action.count, action.partById) : row,
          ),
        })),
      };
    case 'set-part':
      return {
        ...data,
        state: updateCurrentSlide(state, (s) => ({
          ...s,
          combos: s.combos.map((row, idx) =>
            idx === action.comboIndex
              ? row.map((v, j) => (j === action.slotIndex ? action.value : v))
              : row,
          ),
        })),
      };
    case 'add-sponsors':
      return { ...data, state: { ...state, sponsors: [...state.sponsors, ...action.items] } };
    case 'update-sponsor':
      return {
        ...data,
        state: {
          ...state,
          sponsors: state.sponsors.map((sp, idx) =>
            idx === action.index ? { ...sp, ...action.patch } : sp,
          ),
        },
      };
    case 'delete-sponsor':
      return {
        ...data,
        state: {
          ...state,
          sponsors: state.sponsors.filter((_, idx) => idx !== action.index),
        },
      };
    case 'add-library-parts': {
      const next = { ...library };
      for (const item of action.items) {
        next[item.name.toLowerCase()] = item;
      }
      return { ...data, library: next };
    }
    case 'delete-library-part': {
      const next = { ...library };
      delete next[action.key];
      return { ...data, library: next };
    }
    case 'new-gathering':
      return {
        ...data,
        state: {
          ...state,
          slides: defaultSlides(),
          current: 0,
          event: { ...state.event, date: today() },
        },
      };
    case 'load-project':
      return {
        state: action.state,
        library: action.library ?? library,
      };
  }
}
