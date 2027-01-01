import { contrast, faintSymbol, getRankTuple, palette, rgbGap } from '../theme/colors';
import { resolveMascotSrc, resolveSponsorSrc } from '../utils/imageLoader';
import {
  EDGE,
  H,
  INNER,
  W,
  chamfer,
  display,
  drawBackground,
  drawBand,
  drawContain,
  drawTitle,
  fitSize,
  fitWidth,
  label,
  titleLines,
  up,
  type RenderContext,
  type RenderOptions,
} from './shared';

const THANKS_TITLE = 'Our Sponsor';
const THANKS_LINE = 'Terima kasih atas dukungannya!';
const THANKS = { x: 70, y: 120, w: 940, bottom: 1070, top: 196 } as const;

// Rows of at most three (four from 13 logos up). Extras are balanced so no logo ends up alone: 7 -> 2-3-2, 8 -> 3-2-3.
export function sponsorRows(n: number): number[] {
  const cols = n > 12 ? 4 : 3;
  const rows = Math.ceil(n / cols);
  const extra = n % rows;
  const mid = (rows - 1) / 2;
  const first = Array.from({ length: rows }, (_, i) => i);
  if (extra % 2 === 0) first.sort((a, b) => Math.abs(b - mid) - Math.abs(a - mid));
  else if (rows % 2) first.sort((a, b) => Math.abs(a - mid) - Math.abs(b - mid));
  return first.map((_, i) => Math.floor(n / rows) + (first.indexOf(i) < extra ? 1 : 0));
}

function nameHalves(ctx: CanvasRenderingContext2D, name: string, maxW: number): string[] {
  ctx.font = label(27);
  const wide = (l: string) => ctx.measureText(l).width;
  const cuts = [...name.matchAll(/[._ ]/g)].map((m) => m.index ?? 0).filter((i) => i > 1);
  if (wide(name) <= maxW || !cuts.length) return [name];
  return cuts
    .map((i) => [name.slice(0, i), name.slice(i).trim()])
    .reduce((a, b) => (Math.max(...b.map(wide)) < Math.max(...a.map(wide)) ? b : a));
}

export function renderThanks(
  ctx: CanvasRenderingContext2D,
  rc: RenderContext,
  opt: RenderOptions = {},
): void {
  const t = rc.state.thanks;
  const st = rc.state.style;
  const th = palette(getRankTuple(rc.themes, st.theme, t.color));
  const { x, y, w, bottom, top } = THANKS;
  const list = rc.state.sponsors.filter((s) => s.on);

  ctx.save();
  ctx.clearRect(0, 0, W, H);
  drawBackground(ctx, st, faintSymbol(th), rc.loader);
  drawBand(ctx, th);
  chamfer(ctx, x, y, w, bottom - y, 30);
  ctx.fillStyle = '#ffffff';
  ctx.fill();

  // The title bar has to stand out from both the background and the white card.
  const firstRankField = getRankTuple(rc.themes, st.theme, 0)[0];
  const bar =
    [th.band, th.tag, firstRankField].find((c) => rgbGap(c, th.field) > 90 && rgbGap(c, '#ffffff') > 90) ??
    th.ink;
  chamfer(ctx, EDGE, 50, INNER, 116, 26);
  ctx.fillStyle = bar;
  ctx.fill();
  const l = fitWidth(ctx, display, up(THANKS_TITLE), INNER - 88, 60);
  ctx.font = display(l.size);
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.fillStyle = contrast(bar, '#ffffff') >= contrast(bar, th.ink) ? '#ffffff' : th.ink;
  const inked = ctx.measureText(l.text);
  ctx.fillText(l.text, W / 2 - (inked.actualBoundingBoxRight - inked.actualBoundingBoxLeft) / 2, 108 + l.cap / 2);

  const counts = list.length ? sponsorRows(list.length) : [];
  const cellW = (w - 40) / Math.max(2, ...counts);
  const rowH = (bottom - 20 - top) / Math.max(counts.length, 2);
  const names = list.map((s) => nameHalves(ctx, s.name.trim(), cellW - 20));
  const under = names.some((lines) => lines.length > 1) ? 76 : 46;
  const size = Math.min(rowH - under - 26, cellW - 50, 290);
  const first = top + (bottom - 20 - top - rowH * counts.length) / 2;

  ctx.fillStyle = th.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  let n = 0;
  counts.forEach((count, r) => {
    for (let c = 0; c < count; c++) {
      const s = list[n++];
      const im = rc.loader.get(resolveSponsorSrc(s));
      const cx = W / 2 + (c - (count - 1) / 2) * cellW;
      const cy = first + r * rowH + (rowH - size - under) / 2;
      const lines = names[n - 1];
      if (im) drawContain(ctx, im, cx - size / 2, cy, size, size);
      ctx.font = label(Math.min(...lines.map((line) => fitSize(ctx, label, line, 27, cellW - 20, 14))));
      lines.forEach((line, k) => ctx.fillText(line, cx, cy + size + 40 + k * 28, cellW - 20));
    }
  });
  if (!list.length && opt.hints) {
    ctx.font = label(30);
    ctx.fillText('Nyalakan sponsor di panel kiri', W / 2, (top + bottom) / 2);
  }

  const im = rc.loader.get(resolveMascotSrc(t.mascot));
  let right = W - EDGE;
  if (im) {
    const h = H - 14 - bottom + 24;
    const mw = (h * im.naturalWidth) / im.naturalHeight;
    right = W - 26 - mw;
    ctx.drawImage(im, right, H - 14 - h, mw, h);
    right -= 24;
  }
  const box = { x: EDGE, width: right - EDGE, room: 150 };
  const { lines, k } = titleLines(ctx, up(THANKS_LINE), 18, box.room, box.width);
  const tall = lines.reduce((sum, line) => sum + line.cap * k, 18 * (lines.length - 1));
  ctx.textAlign = 'left';
  drawTitle(ctx, th, THANKS_LINE, { ...box, top: (bottom + H - tall) / 2 });
  ctx.restore();
}
