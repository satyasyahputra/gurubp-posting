export type RankTuple = readonly [field: string, band: string, symbol: string, tag: string];

export type ThemeDefinition = readonly [
  label: string,
  rank1: RankTuple,
  rank2: RankTuple,
  rank3: RankTuple,
  rank4to8: RankTuple,
];

export type ThemeRegistry = Record<string, ThemeDefinition>;

export type StickerRegistry = Record<string, readonly string[]>;

export interface DerivedPalette {
  field: string;
  band: string;
  symbol: string;
  tag: string;
  ink: string;
  on: string;
  name: string;
  tagText: string;
  head: string;
}

export interface LockupPalette {
  fill: string;
  line: string;
  deep: string;
  edge: string;
  text: string;
  venue: string;
}

export const RANKS = ['Juara 1', 'Juara 2', 'Juara 3', 'Juara 4–8'] as const;

export const THEMES: ThemeRegistry = {
  gurubp: ['GuruBp color theme', ['#00c0fc', '#000c60', '#ffffff', '#ffffff'], ['#e4e6ec', '#000c60', '#00c0fc', '#00c0fc'], ['#000c60', '#00c0fc', '#293379', '#ffffff'], ['#000c60', '#e4e6ec', '#293379', '#00c0fc']],
  podium: ['Emas perak perunggu', ['#f2b829', '#1a1408', '#ffdd7a', '#ffffff'], ['#c9ced6', '#1b1e24', '#e9ecf1', '#ffffff'], ['#c77b43', '#23140a', '#e0a376', '#ffffff'], ['#1b1d22', '#3a3e47', '#2f3238', '#f2b829']],
  red: ['Merah hitam', ['#d4122a', '#14060a', '#f0566a', '#ffd23f'], ['#f3ece8', '#d4122a', '#f5bfc0', '#14060a'], ['#14060a', '#d4122a', '#3a1a20', '#ffd23f'], ['#14060a', '#f3ece8', '#3a1a20', '#d4122a']],
  yellow: ['Kuning hitam', ['#ffd21f', '#111111', '#ffffff', '#ffffff'], ['#f5f1e4', '#111111', '#ffe27a', '#ffd21f'], ['#111111', '#ffd21f', '#2e2d26', '#111111'], ['#111111', '#f5f1e4', '#2e2d26', '#111111']],
  green: ['Hijau neon', ['#7bd321', '#101418', '#b4ec74', '#ffffff'], ['#eef3e6', '#101418', '#c0e690', '#7bd321'], ['#101418', '#7bd321', '#2b3a2f', '#ffffff'], ['#101418', '#eef3e6', '#2b3a2f', '#7bd321']],
  orange: ['Oranye', ['#ff5a1f', '#23130d', '#ff9468', '#ffffff'], ['#f4f4f4', '#ff5a1f', '#ffc4ad', '#23130d'], ['#23130d', '#ff5a1f', '#45291d', '#ffffff'], ['#23130d', '#f4f4f4', '#45291d', '#ff5a1f']],
  purple: ['Ungu pink', ['#6b2fd6', '#ff8ad8', '#8f5bea', '#ffffff'], ['#ff8ad8', '#1c0b45', '#ffb3e6', '#ffffff'], ['#1c0b45', '#6b2fd6', '#34206a', '#ff8ad8'], ['#1c0b45', '#f0e6ff', '#34206a', '#ff8ad8']],
  teal: ['Hijau krem', ['#0e7c66', '#f5e6c8', '#1b9a80', '#0e7c66'], ['#f5e6c8', '#0e7c66', '#e3cfa4', '#f2b134'], ['#0a3129', '#0e7c66', '#1d4a40', '#f2b134'], ['#0a3129', '#f5e6c8', '#1d4a40', '#0e7c66']],
  pink: ['Pink marun', ['#ff5c8a', '#3a0d22', '#ff93b1', '#ffffff'], ['#ffe9ee', '#ff5c8a', '#ffc9d6', '#3a0d22'], ['#3a0d22', '#ff5c8a', '#5a2440', '#ffffff'], ['#3a0d22', '#ffe9ee', '#5a2440', '#ff5c8a']],
  mono: ['Hitam putih', ['#f2f2f2', '#111111', '#d0d0d0', '#ffffff'], ['#b9bcc2', '#111111', '#d3d5da', '#ffffff'], ['#4a4d54', '#f2f2f2', '#5e626a', '#111111'], ['#17181b', '#b9bcc2', '#2f3136', '#ffffff']],
};

export const STICKERS: StickerRegistry = {
  gurubp: ['#ffd23f', '#ffffff', '#ff5a4f', '#00c0fc', '#000c60'],
  podium: ['#ffffff', '#f2b829', '#e0482e', '#c9ced6', '#1a1408'],
  red: ['#ffd23f', '#ffffff', '#5fd0e0', '#14060a', '#d4122a'],
  yellow: ['#ff5a1f', '#ffffff', '#3fb6e8', '#111111', '#ffd21f'],
  green: ['#ffd23f', '#ffffff', '#ff5fa2', '#101418', '#7bd321'],
  orange: ['#ffd23f', '#ffffff', '#5fd0e0', '#23130d', '#ff5a1f'],
  purple: ['#ffd23f', '#ffffff', '#5fe0d0', '#ff8ad8', '#1c0b45'],
  teal: ['#f2b134', '#ffffff', '#e8593a', '#0a3129', '#0e7c66'],
  pink: ['#ffd23f', '#ffffff', '#5fd0e0', '#3a0d22', '#ff5c8a'],
  mono: ['#ffffff', '#8d929b', '#111111', '#b5b9c0', '#4a4d54'],
};

const DEFAULT_STICKER_CANDIDATES: readonly string[] = ['#ffd23f', '#ffffff', '#ff5a4f', '#00c0fc', '#111111'];

function rgb(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function mix(a: string, b: string, t: number): string {
  const A = rgb(a);
  const B = rgb(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('');
}

export function luminance(hex: string): number {
  const [r, g, b] = rgb(hex).map((c) => {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

export function rgbGap(a: string, b: string): number {
  const A = rgb(a);
  const B = rgb(b);
  return Math.hypot(A[0] - B[0], A[1] - B[1], A[2] - B[2]);
}

export function palette([field, band, symbol, tag]: RankTuple): DerivedPalette {
  const base = contrast(field, '#ffffff') > contrast(band, '#ffffff') ? field : band;
  let ink = base;
  let t = 0.42;
  do {
    ink = mix(base, '#000000', t);
    t += 0.05;
  } while (contrast(ink, '#ffffff') < 16);
  const text = (bg: string) => (contrast(bg, '#ffffff') >= contrast(bg, ink) ? '#ffffff' : ink);
  return {
    field,
    band,
    symbol,
    tag,
    ink,
    on: text(field),
    name: text(band),
    tagText: text(tag),
    head: contrast(band, '#ffffff') >= 4.5 ? band : ink,
  };
}

export function getRankTuple(themes: ThemeRegistry, themeId: string, colorIndex: number): RankTuple {
  const def = themes[themeId] ?? themes.gurubp ?? Object.values(THEMES)[0];
  const idx = Math.max(0, Math.min(3, colorIndex));
  return def[idx + 1] as RankTuple;
}

export function stickerColors(
  themeId: string,
  th: DerivedPalette,
  stickersMap: StickerRegistry = STICKERS,
): [string, string, string] {
  const candidates = stickersMap[themeId] ?? DEFAULT_STICKER_CANDIDATES;
  const picked: string[] = [];
  for (const min of [110, 80, 50, 0]) {
    for (const c of candidates) {
      if (
        picked.length < 3 &&
        !picked.includes(c) &&
        [th.band, th.field, ...picked].every((o) => rgbGap(c, o) >= min)
      ) {
        picked.push(c);
      }
    }
  }
  while (picked.length < 3) picked.push('#ffffff');
  return [picked[0], picked[1], picked[2]];
}

export function lockupColors(
  themeId: string,
  th: DerivedPalette,
  themesMap: ThemeRegistry = THEMES,
): LockupPalette {
  const def = themesMap[themeId] ?? themesMap.gurubp ?? THEMES.gurubp;
  const line =
    def
      .slice(1)
      .map((tuple) => (tuple as RankTuple)[0])
      .find((c) => rgbGap(c, '#ffffff') > 60) ?? th.field;
  return {
    fill: '#ffffff',
    line,
    deep: th.ink,
    edge: '#ffffff',
    text: contrast(line, th.ink) >= contrast(line, '#ffffff') ? th.ink : '#ffffff',
    venue: contrast(line, th.ink) >= 4.5 ? line : '#ffffff',
  };
}

export function chipOnWhite(th: DerivedPalette): Pick<DerivedPalette, 'tag' | 'tagText'> {
  return contrast(th.tag, '#ffffff') < 1.5 ? { tag: th.field, tagText: th.on } : { tag: th.tag, tagText: th.tagText };
}

export function faintSymbol(th: DerivedPalette): DerivedPalette {
  return { ...th, symbol: mix(th.symbol, th.field, 0.72) };
}
