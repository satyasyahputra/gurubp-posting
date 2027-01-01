import { SPONSOR_NAMES, defaultMascot, isBuiltinSponsorId, isMascotId } from '../assets/brand';
import { RANKS, THEMES, type ThemeRegistry } from '../theme/colors';
import { MAX_COMBOS, MAX_PARTS, defaultState, uid } from './defaults';
import type { AnnounceState, CustomLibrary, ProjectState, Slide, SponsorItem } from './types';

export const DATA_IMG = /^data:image\/(png|webp|jpeg|gif);base64,[A-Za-z0-9+/=]+$/;

export const cleanImg = (v: unknown): string | null =>
  typeof v === 'string' && DATA_IMG.test(v) ? v : null;

const str = (v: unknown, d = ''): string => (typeof v === 'string' ? v : d);

const num = (v: unknown, d: number): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : d;
};

const isRank = (v: unknown): v is number =>
  typeof v === 'number' && Number.isInteger(v) && v >= 0 && v < RANKS.length;

export const LAYOUT_COUNT = 4;

export function normalize(
  raw: unknown,
  themes: ThemeRegistry = THEMES,
  defaultTheme = 'gurubp',
): ProjectState {
  const fallbackTheme = Object.hasOwn(themes, defaultTheme) ? defaultTheme : 'gurubp';
  const d = defaultState(fallbackTheme);
  if (!raw || typeof raw !== 'object') return d;
  const r = raw as Record<string, unknown>;
  if (!Array.isArray(r.slides) || !r.slides.length) return d;

  const ev = (r.event && typeof r.event === 'object' ? r.event : {}) as Record<string, unknown>;
  const st = (r.style && typeof r.style === 'object' ? r.style : {}) as Record<string, unknown>;
  const an = (r.announce && typeof r.announce === 'object' ? r.announce : {}) as Record<string, unknown>;
  const tk = (r.thanks && typeof r.thanks === 'object' ? r.thanks : {}) as Record<string, unknown>;
  const stV = num(st.v, 0);

  const rawSponsors = Array.isArray(r.sponsors) ? r.sponsors : [];
  const given = rawSponsors.map((s) =>
    typeof s === 'string' ? { src: s } : s && typeof s === 'object' ? (s as Record<string, unknown>) : {},
  );
  const toSponsor = (s: Record<string, unknown>): SponsorItem => {
    const src = str(s.src);
    const defaultName = isBuiltinSponsorId(src) ? SPONSOR_NAMES[src] : '';
    const name = s.name === '@cxp_team' ? SPONSOR_NAMES.cxp : str(s.name, defaultName);
    return { src, name, on: s.on !== false };
  };

  const sponsors: SponsorItem[] = [
    ...d.sponsors.map((own) => {
      const found = given.find((g) => g.src === own.src);
      return found ? toSponsor(found) : { ...own, on: !(stV === 8 || stV === 9) };
    }),
    ...given.filter((s) => cleanImg(s.src) !== null).map(toSponsor),
  ];

  const rawDate = an.date;
  const dateOk =
    typeof rawDate === 'string' &&
    (rawDate === '' || (/^\d{4}-\d\d-\d\d$/.test(rawDate) && !Number.isNaN(Date.parse(rawDate))));

  const announce: AnnounceState = {
    title: str(an.title, d.announce.title),
    label: str(an.label, d.announce.label),
    date: dateOk ? (rawDate as string) : d.announce.date,
    time: str(an.time, d.announce.time),
    timeNote: str(an.timeNote, d.announce.timeNote),
    venue: str(an.venue, d.announce.venue),
    address: str(an.address, d.announce.address),
    fee: str(an.fee, d.announce.fee),
    feeNote: str(an.feeNote, d.announce.feeNote),
    highlight: str(an.highlight, d.announce.highlight),
    footer: str(an.footer, d.announce.footer),
    mascot: typeof an.mascot === 'string' && isMascotId(an.mascot) ? an.mascot : d.announce.mascot,
    color: isRank(an.color) ? an.color : 0,
    layout:
      typeof an.layout === 'number' && Number.isInteger(an.layout) && an.layout >= 0 && an.layout < LAYOUT_COUNT
        ? an.layout
        : 0,
  };

  const themeKey = str(st.theme);
  const style = !(stV >= 2)
    ? d.style
    : {
        v: 10,
        theme: Object.hasOwn(themes, themeKey) ? themeKey : d.style.theme,
        symbol: st.symbol !== false,
        halftone: stV >= 4 && st.halftone === true,
        showPartNames: stV >= 3 ? st.showPartNames !== false : true,
        sponsorAnnounce: st.sponsorAnnounce !== false,
        sponsorReport: !(stV >= 9) || st.sponsorReport !== false,
      };

  const slides: Slide[] = r.slides.map((rawSlide, i) => {
    const s = (rawSlide && typeof rawSlide === 'object' ? rawSlide : {}) as Record<string, unknown>;
    const rawMascot = s.mascot;
    const mascot =
      rawMascot === ''
        ? ''
        : typeof rawMascot === 'string' && isMascotId(rawMascot)
          ? rawMascot
          : defaultMascot(i);
    const combos = (Array.isArray(s.combos) ? s.combos : [])
      .slice(0, MAX_COMBOS)
      .map((row) =>
        (Array.isArray(row) ? row : []).slice(0, MAX_PARTS).map((p) => str(p)),
      );
    return {
      id: uid(),
      place: str(s.place, 'Place'),
      name: str(s.name),
      note: str(s.note),
      photo: cleanImg(s.photo),
      fadeEdges: !!s.fadeEdges,
      mascot,
      color: stV >= 7 && isRank(s.color) ? s.color : Math.min(i, RANKS.length - 1),
      photoX: num(s.photoX, 290),
      photoY: num(s.photoY, 1240),
      photoScale: num(s.photoScale, 1),
      combos,
    };
  });

  return {
    mode: r.mode === 'announce' || r.mode === 'thanks' ? r.mode : 'report',
    thanks: {
      mascot: typeof tk.mascot === 'string' && isMascotId(tk.mascot) ? tk.mascot : d.thanks.mascot,
      color: isRank(tk.color) ? tk.color : 0,
    },
    announce,
    event: {
      name: str(ev.name, d.event.name),
      date: str(ev.date, d.event.date),
      corner: str(ev.corner, d.event.corner),
    },
    style,
    logo: r.logo === 'default' ? 'default' : cleanImg(r.logo),
    sponsors,
    slides,
    current: 0,
  };
}

export function mergeLibrary(base: CustomLibrary, raw: unknown): CustomLibrary {
  if (!raw || typeof raw !== 'object') return base;
  const next: CustomLibrary = { ...base };
  for (const v of Object.values(raw as Record<string, unknown>)) {
    if (!v || typeof v !== 'object') continue;
    const item = v as Record<string, unknown>;
    const src = cleanImg(item.src);
    const name = str(item.name).trim();
    if (src && name) next[name.toLowerCase()] = { name, src };
  }
  return next;
}
