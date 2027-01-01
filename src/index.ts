export { TournamentReport, type TournamentReportProps } from './components/TournamentReport';
export { ThemeSwatch } from './components/ThemeSwatch';
export {
  RANKS,
  THEMES,
  STICKERS,
  palette,
  stickerColors,
  lockupColors,
  chipOnWhite,
  faintSymbol,
  contrast,
  rgbGap,
  mix,
  type RankTuple,
  type ThemeDefinition,
  type ThemeRegistry,
  type DerivedPalette,
} from './theme/colors';
export {
  type PosterMode,
  type PartKind,
  type PartMeta,
  type Slide,
  type AnnounceState,
  type ThanksState,
  type EventState,
  type StyleState,
  type SponsorItem,
  type CustomPart,
  type CustomLibrary,
  type ProjectState,
  type ProjectFile,
} from './state/types';
export { defaultState, defaultSlides, defaultAnnounce, defaultThanks, defaultSponsors } from './state/defaults';
export { normalize, mergeLibrary } from './state/normalize';
export { renderReport } from './canvas/renderReport';
export { renderAnnounce, ANNOUNCE_LAYOUTS } from './canvas/renderAnnounce';
export { renderThanks, sponsorRows } from './canvas/renderThanks';
