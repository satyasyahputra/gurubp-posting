import { LOGO_BEY_META } from '../assets/brand';
import type { CustomLibrary, PartMeta, ProjectState } from '../state/types';
import { contrast, mix, type DerivedPalette, type LockupPalette, type ThemeRegistry } from '../theme/colors';
import { resolveSponsorSrc, type ImageLoader } from '../utils/imageLoader';

export const W = 1080;
export const H = 1350;
export const EDGE = 44;
export const INNER = W - EDGE * 2;
export const SLOPE = Math.tan((-7 * Math.PI) / 180);
export const BAND_TOP = 1052;
export const SPONSOR_BAR = 1204;
export const LOGO_SCALE = 1.06;
export const LOGO_AT = { x: -570, y: 120 } as const;

export interface Point {
  x: number;
  y: number;
}

export interface RenderContext {
  state: ProjectState;
  library: CustomLibrary;
  partById: Map<string, PartMeta>;
  themes: ThemeRegistry;
  loader: ImageLoader;
  assetBaseUrl: string;
}

export interface RenderOptions {
  hints?: boolean;
}

export type FontFactory = (size: number) => string;

export const display: FontFactory = (size) => `900 ${size}px Tomorrow, Impact, sans-serif`;
export const label: FontFactory = (size) => `800 ${size}px Archivo, system-ui, sans-serif`;
export const up = (v: unknown): string => String(v ?? '').toUpperCase();

export function fitSize(
  ctx: CanvasRenderingContext2D,
  font: FontFactory,
  text: string,
  size: number,
  maxW: number,
  min: number,
): number {
  let s = size;
  ctx.font = font(s);
  while (s > min && ctx.measureText(text).width > maxW) {
    s -= 1;
    ctx.font = font(s);
  }
  return s;
}

export interface FittedLine {
  text: string;
  size: number;
  cap: number;
  dx: number;
}

export function fitWidth(
  ctx: CanvasRenderingContext2D,
  font: FontFactory,
  text: string,
  width: number,
  maxCap: number,
): FittedLine {
  ctx.font = font(100);
  const m = ctx.measureText(text);
  const cap = ctx.measureText('H').actualBoundingBoxAscent;
  const inkW = m.actualBoundingBoxLeft + m.actualBoundingBoxRight || 1;
  const size = 100 * Math.min(width / inkW, maxCap / (cap || 1));
  return {
    text,
    size,
    cap: (cap * size) / 100,
    dx: (m.actualBoundingBoxLeft * size) / 100,
  };
}

export function drawContain(
  ctx: CanvasRenderingContext2D,
  im: HTMLImageElement,
  x: number,
  y: number,
  w: number,
  h: number,
  alignX = 0.5,
): number {
  const r = Math.min(w / im.naturalWidth, h / im.naturalHeight);
  const dw = im.naturalWidth * r;
  const dh = im.naturalHeight * r;
  ctx.drawImage(im, x + (w - dw) * alignX, y + (h - dh) / 2, dw, dh);
  return dw;
}

export function chamfer(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  c: number,
): void {
  ctx.beginPath();
  ctx.moveTo(x + c, y);
  ctx.lineTo(x + w, y);
  ctx.lineTo(x + w, y + h - c);
  ctx.lineTo(x + w - c, y + h);
  ctx.lineTo(x, y + h);
  ctx.lineTo(x, y + c);
  ctx.closePath();
}

export const SWOOSH_EDGE =
  'M347 567C343 586 318 642 321 680C324 718 338 762 362 792C386 822 419 845 465 862C511 879 574 894 640 895C706 896 785 888 860 867C935 846 1021 812 1090 772C1159 732 1228 672 1275 628C1322 584 1353 544 1375 505C1397 466 1406 432 1405 395C1404 358 1376 302 1370 283';

let swooshPath: Path2D | null = null;
let swooshAbovePath: Path2D | null = null;

export function getSwooshPath(): Path2D {
  if (!swooshPath) {
    swooshPath = new Path2D(
      SWOOSH_EDGE +
        'C1373 298 1390 340 1387 370C1384 400 1374 433 1350 465C1326 497 1290 530 1245 562C1200 594 1139 629 1080 660C1021 691 953 724 890 746C827 768 755 787 700 795C645 803 606 800 560 792C514 784 459 765 425 745C391 725 370 689 355 670C340 651 339 647 338 630C337 613 346 578 347 567Z',
    );
  }
  return swooshPath;
}

export function getSwooshAbovePath(): Path2D {
  if (!swooshAbovePath) {
    swooshAbovePath = new Path2D(SWOOSH_EDGE + 'L1900 430V-400H200V567Z');
  }
  return swooshAbovePath;
}

export function toLogo(ctx: CanvasRenderingContext2D, at: Point = LOGO_AT): void {
  ctx.transform(LOGO_SCALE, 0, 0, LOGO_SCALE, at.x, at.y);
}

const tints = new Map<string, HTMLCanvasElement>();

export function drawBey(
  ctx: CanvasRenderingContext2D,
  loader: ImageLoader,
  color: string,
  place?: Point,
): void {
  const im = loader.get(LOGO_BEY_META.src);
  if (!im) return;
  let tinted = tints.get(color);
  if (!tinted) {
    if (tints.size > 12) tints.clear();
    const c = document.createElement('canvas');
    c.width = im.naturalWidth;
    c.height = im.naturalHeight;
    const x = c.getContext('2d');
    if (!x) return;
    x.drawImage(im, 0, 0);
    x.globalCompositeOperation = 'source-in';
    x.fillStyle = color;
    x.fillRect(0, 0, c.width, c.height);
    tints.set(color, c);
    tinted = c;
  }
  ctx.save();
  toLogo(ctx, place);
  ctx.drawImage(tinted, LOGO_BEY_META.x, LOGO_BEY_META.y, LOGO_BEY_META.w, LOGO_BEY_META.h);
  ctx.restore();
}

export function drawBackground(
  ctx: CanvasRenderingContext2D,
  st: { halftone: boolean; symbol: boolean },
  th: DerivedPalette,
  loader: ImageLoader,
  place?: Point,
): void {
  ctx.fillStyle = th.field;
  ctx.fillRect(0, 0, W, H);
  if (st.halftone) {
    ctx.fillStyle = mix(th.field, th.band, 0.22);
    const step = 22;
    for (let y = 0; y < H; y += step) {
      for (let x = (y / step) % 2 ? step / 2 : 0; x < W; x += step) {
        const rad = (1 - Math.min(Math.hypot(W - x, y) / 520, Math.hypot(x, 1060 - y) / 420)) * 7;
        if (rad > 0.8) {
          ctx.beginPath();
          ctx.arc(x, y, rad, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }
  if (st.symbol) drawBey(ctx, loader, th.symbol, place);
}

export function drawBand(ctx: CanvasRenderingContext2D, th: DerivedPalette): void {
  ctx.fillStyle = th.band;
  ctx.beginPath();
  ctx.moveTo(0, BAND_TOP);
  ctx.lineTo(W, BAND_TOP + W * SLOPE);
  ctx.lineTo(W, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fill();
}

export interface TitleFit {
  lines: FittedLine[];
  k: number;
  smallest: number;
}

export function titleLines(
  ctx: CanvasRenderingContext2D,
  title: string,
  gap: number,
  room: number,
  width: number,
): TitleFit {
  const fit = (texts: string[]): TitleFit => {
    const lines = texts.map((l) => fitWidth(ctx, display, l, width, texts.length === 1 ? room : 170));
    const totalCap = lines.reduce((h, l) => h + l.cap, 0) || 1;
    const k = Math.min(1, (room - gap * (lines.length - 1)) / totalCap);
    return { lines, k, smallest: Math.min(...lines.map((l) => l.cap)) * k };
  };
  const typed = title
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  if (typed.length !== 1) return fit(typed.length ? typed.slice(0, 3) : ['']);
  const words = typed[0].split(/\s+/);
  const join = (a: number, b?: number) => words.slice(a, b).join(' ');
  const tries: string[][] = [[typed[0]]];
  for (let a = 1; a < words.length; a++) {
    tries.push([join(0, a), join(a)]);
    for (let b = a + 1; b < words.length; b++) {
      tries.push([join(0, a), join(a, b), join(b)]);
    }
  }
  return tries.map(fit).reduce((best, f) => (f.smallest > best.smallest ? f : best));
}

export function drawTitle(
  ctx: CanvasRenderingContext2D,
  th: DerivedPalette,
  title: string,
  box: { x: number; top: number; width: number; room: number },
): void {
  const gap = 18;
  const { lines, k } = titleLines(ctx, up(title), gap, box.room, box.width);
  let y = box.top;
  ctx.save();
  ctx.fillStyle = th.name;
  ctx.textBaseline = 'alphabetic';
  for (const l of lines) {
    ctx.font = display(l.size * k);
    y += l.cap * k;
    ctx.fillText(l.text, box.x + l.dx * k, y);
    y += gap;
  }
  ctx.restore();
}

export interface LockupItem {
  text: string;
  font: string;
  x: number;
  y: number;
  fill: string;
  flat?: boolean;
}

export function drawLockup(
  ctx: CanvasRenderingContext2D,
  items: LockupItem[],
  colors: Pick<LockupPalette, 'deep'> & Partial<Pick<LockupPalette, 'line' | 'edge'>>,
  dims: { depth: number; inner: number; outer: number },
): void {
  const { depth, inner, outer } = dims;
  const at = (
    it: LockupItem,
    d: number,
    drawFn: (text: string, x: number, y: number) => void,
  ) => {
    ctx.font = it.font;
    drawFn(it.text, it.x - d * 0.6, it.y + d);
  };
  const outline = (color: string, width: number) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = width * 2;
    for (const it of items) {
      for (let d = 0; d <= (it.flat ? 0 : depth); d += 4) {
        at(it, d, (t, x, y) => ctx.strokeText(t, x, y));
      }
    }
  };
  ctx.save();
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round';
  if (outer && colors.edge) outline(colors.edge, inner + outer);
  if (inner && colors.line) outline(colors.line, inner);
  ctx.fillStyle = colors.deep;
  ctx.strokeStyle = colors.deep;
  ctx.lineWidth = 6;
  for (const it of items) {
    if (!it.flat) {
      for (let d = depth; d >= 0; d -= 1) {
        at(it, d, (t, x, y) => {
          ctx.fillText(t, x, y);
          if (d % 4 === 0) ctx.strokeText(t, x, y);
        });
      }
    }
  }
  for (const it of items) {
    ctx.fillStyle = it.fill;
    at(it, 0, (t, x, y) => ctx.fillText(t, x, y));
  }
  ctx.restore();
}

export function drawShadowTitle(
  ctx: CanvasRenderingContext2D,
  fill: string,
  title: string,
  box: { x: number; top: number; width: number; room: number },
): void {
  const gap = 20;
  if (!title.trim()) return;
  const mean = ({ lines, k }: TitleFit) => lines.reduce((n, l) => n + l.cap * k, 0) / lines.length;
  const depth = 0.17 * mean(titleLines(ctx, up(title), gap, box.room, box.width));
  const side = depth * 0.6;
  const { lines, k } = titleLines(ctx, up(title), gap, box.room - depth, box.width - side);
  const inked = Math.max(
    ...lines.map((l) => {
      ctx.font = display(l.size * k);
      return ctx.measureText(l.text).width;
    }),
  );
  const left = box.x + side + Math.max(0, box.width - side - inked) / 2;
  let y = box.top;
  drawLockup(
    ctx,
    lines.map((l) => {
      y += l.cap * k;
      const it: LockupItem = { text: l.text, font: display(l.size * k), x: left + l.dx * k, y, fill };
      y += gap;
      return it;
    }),
    { deep: '#000000' },
    { depth, inner: 0, outer: 0 },
  );
}

export function wrapTwo(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  if (ctx.measureText(text).width <= maxW) return [text];
  const words = text.split(/\s+/);
  let n = words.length - 1;
  while (n > 1 && ctx.measureText(words.slice(0, n).join(' ')).width > maxW) n--;
  return n ? [words.slice(0, n).join(' '), words.slice(n).join(' ')] : [text];
}

export function hasSponsors(state: ProjectState, where: 'announce' | 'report' = 'announce'): boolean {
  const enabled = where === 'report' ? state.style.sponsorReport : state.style.sponsorAnnounce;
  return enabled && state.sponsors.some((s) => s.on);
}

export function drawSponsorBar(
  ctx: CanvasRenderingContext2D,
  state: ProjectState,
  loader: ImageLoader,
): void {
  ctx.save();
  ctx.fillStyle = '#111111';
  ctx.beginPath();
  ctx.roundRect(0, SPONSOR_BAR, W, H - SPONSOR_BAR, [30, 30, 0, 0]);
  ctx.fill();
  ctx.restore();
  const ims = state.sponsors
    .filter((s) => s.on)
    .map(resolveSponsorSrc)
    .map((src) => loader.get(src))
    .filter((im): im is HTMLImageElement => im !== null);
  const gap = 24;
  if (!ims.length) return;
  const sizes = ims.map((im) => {
    const r = Math.min(190 / im.naturalWidth, 106 / im.naturalHeight);
    return [im.naturalWidth * r, im.naturalHeight * r] as const;
  });
  const total = sizes.reduce((n, [w]) => n + w, 0) + gap * (ims.length - 1);
  const k = Math.min(1, INNER / total);
  const cy = (SPONSOR_BAR + H) / 2;
  ims.reduce((x, im, i) => {
    const [w, h] = sizes[i];
    ctx.drawImage(im, x, cy - (h * k) / 2, w * k, h * k);
    return x + (w + gap) * k;
  }, (W - total * k) / 2);
}

export function textColorOn(bg: string, ink: string): string {
  return contrast(bg, '#ffffff') >= contrast(bg, ink) ? '#ffffff' : ink;
}
