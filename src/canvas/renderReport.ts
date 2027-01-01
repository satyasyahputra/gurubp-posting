import { FALLBACK_SIZE, KIND_SIZE, bhId } from '../state/defaults';
import type { EventState, Slide, StyleState } from '../state/types';
import { getRankTuple, mix, palette, type DerivedPalette } from '../theme/colors';
import { resolveLogoSrc, resolveMascotSrc, resolvePartLabel, resolvePartSrc } from '../utils/imageLoader';
import { CX_STACK, CX_WIDTH, cxFit } from './cxFit';
import {
  BAND_TOP,
  H,
  LOGO_AT,
  SLOPE,
  SPONSOR_BAR,
  W,
  chamfer,
  display,
  drawBackground,
  drawBand,
  drawContain,
  drawSponsorBar,
  fitSize,
  getSwooshAbovePath,
  getSwooshPath,
  hasSponsors,
  label,
  toLogo,
  up,
  type RenderContext,
  type RenderOptions,
} from './shared';

export const PANEL = { x: 536, y: 184, w: 500, head: 58, rowMax: 290, bottom: 966 } as const;
const COMBO_CX = PANEL.x + PANEL.w / 2;
const COMBO_W = 446;

function drawHeader(ctx: CanvasRenderingContext2D, th: DerivedPalette, ev: EventState): void {
  ctx.save();
  ctx.fillStyle = th.on;
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'right';
  ctx.font = label(26);
  const dw = ctx.measureText(ev.date).width;
  ctx.fillText(ev.date, W - 44, 104);
  ctx.textAlign = 'left';
  fitSize(ctx, display, up(ev.name), 50, W - 88 - dw - 40, 22);
  ctx.fillText(up(ev.name), 44, 106);
  ctx.restore();
}

interface PanelLayout {
  rows: { y: number; h: number }[];
  bottom: number;
}

function panelLayout(rows: number): PanelLayout {
  const n = Math.max(rows, 1);
  const top = PANEL.y + PANEL.head;
  const rowH = Math.min(PANEL.rowMax, (PANEL.bottom - top) / n);
  return {
    rows: Array.from({ length: n }, (_, i) => ({ y: top + i * rowH, h: rowH })),
    bottom: top + n * rowH,
  };
}

function drawPanel(
  ctx: CanvasRenderingContext2D,
  th: DerivedPalette,
  lay: PanelLayout,
  title: string,
): void {
  const { x, y, w, head } = PANEL;
  ctx.save();
  chamfer(ctx, x, y, w, lay.bottom - y, 30);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.clip();
  ctx.fillStyle = th.head;
  ctx.fillRect(x, y, w, head);
  ctx.fillStyle = '#ffffff';
  ctx.textBaseline = 'middle';
  fitSize(ctx, label, title, 32, w - 72, 14);
  ctx.fillText(title, x + 36, y + head / 2 + 2);
  ctx.fillStyle = mix('#ffffff', th.ink, 0.16);
  for (const r of lay.rows.slice(1)) ctx.fillRect(x + 28, r.y - 1, w - 56, 2);
  ctx.restore();
}

interface ComboItem {
  label: string[];
  cx?: boolean;
  layers: string[];
  size: number;
}

function comboItems(row: string[], rc: RenderContext): ComboItem[] {
  const kind = (v: string) => {
    const id = bhId(v);
    return id ? rc.partById.get(id)?.k : undefined;
  };
  const items: ComboItem[] = [];
  for (let j = 0; j < row.length; j++) {
    const k = kind(row[j]);
    const body: string[] = [];
    if (k === 'lock_chip') {
      while (true) {
        const nextVal = row[j + 1 + body.length];
        const nextKind = nextVal ? kind(nextVal) : undefined;
        if (nextKind && CX_STACK.includes(nextKind)) body.push(nextVal);
        else break;
      }
    }
    if (body.length) {
      const layers = [...body].sort(
        (a, b) => CX_STACK.indexOf(kind(a) ?? '') - CX_STACK.indexOf(kind(b) ?? ''),
      );
      const chip = resolvePartLabel(row[j], rc.partById);
      const names = body.map((v) => resolvePartLabel(v, rc.partById));
      const stacked = body.length > 1;
      items.push({
        label: stacked ? [chip, names.join(' ')] : [chip + names[0]],
        cx: true,
        layers: [...layers, row[j]],
        size: stacked ? 270 : KIND_SIZE.blade,
      });
      j += body.length;
    } else {
      items.push({
        label: [resolvePartLabel(row[j], rc.partById)],
        layers: [row[j]],
        size: (k && KIND_SIZE[k]) || FALLBACK_SIZE[j] || 120,
      });
    }
  }
  return items;
}

function partName(
  ctx: CanvasRenderingContext2D,
  th: DerivedPalette,
  lines: string[],
  cx: number,
  y: number,
  maxW: number,
): void {
  ctx.font = label(20);
  let resolved = lines;
  if (resolved.length === 1 && ctx.measureText(resolved[0]).width > maxW) {
    resolved = resolved[0].split(/ (.*)/).filter(Boolean);
  }
  const size = Math.min(...resolved.map((l) => fitSize(ctx, label, l, 20, maxW, 12)));
  ctx.font = label(size);
  ctx.fillStyle = th.ink;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  resolved.forEach((l, i) => ctx.fillText(l, cx, y + 14 + (size + 3) * i, maxW));
}

function drawCombo(
  ctx: CanvasRenderingContext2D,
  row: string[],
  cy: number,
  st: StyleState,
  th: DerivedPalette,
  rc: RenderContext,
): void {
  const gap = 20;
  const items = comboItems(row, rc);
  const banners = st.showPartNames;
  const gaps = gap * (items.length - 1);
  const sum = items.reduce((a, it) => a + it.size, 0);
  const k = Math.min(1, (COMBO_W - gaps) / sum);
  const total = sum * k + gaps;
  const sizes = items.map((it) => it.size * k);
  const maxSz = Math.max(...sizes);
  const imgCy = banners ? cy - 19 : cy;
  let x = COMBO_CX - total / 2;
  items.forEach((it, j) => {
    const sz = sizes[j];
    const ims = it.layers.map((v) =>
      rc.loader.get(resolvePartSrc(v, rc.partById, rc.library, rc.assetBaseUrl)),
    );
    if (ims[0]) {
      if (!it.cx) {
        drawContain(ctx, ims[0], x, imgCy - sz / 2, sz, sz);
      } else {
        ims.forEach((im, n) => {
          if (!im) return;
          const id = bhId(it.layers[n]);
          const partKind = (id && rc.partById.get(id)?.k) || '';
          const f = cxFit(im, partKind);
          const z = sz / CX_WIDTH / f.unit;
          ctx.drawImage(im, x + sz / 2 - f.cx * z, imgCy - f.cy * z, im.naturalWidth * z, im.naturalHeight * z);
        });
      }
    } else {
      ctx.save();
      ctx.strokeStyle = th.ink;
      ctx.setLineDash([8, 8]);
      ctx.lineWidth = 3;
      ctx.beginPath();
      if (j === 0) ctx.arc(x + sz / 2, imgCy, sz / 2 - 2, 0, Math.PI * 2);
      else ctx.roundRect(x + 1, imgCy - sz / 2 + 1, sz - 2, sz - 2, 14);
      ctx.stroke();
      ctx.restore();
    }
    if (banners || !ims[0]) {
      ctx.save();
      partName(ctx, th, it.label, x + sz / 2, banners ? imgCy + maxSz / 2 + 6 : imgCy - 15, sz + gap - 6);
      ctx.restore();
    }
    x += sz + gap;
  });
}

let photoLayer: HTMLCanvasElement | null = null;

function drawPhoto(ctx: CanvasRenderingContext2D, s: Slide, ph: HTMLImageElement): void {
  const h = 1050 * s.photoScale;
  const w = (ph.naturalWidth * h) / ph.naturalHeight;
  const x = s.photoX - w / 2;
  const y = s.photoY - h;
  if (!s.fadeEdges) {
    ctx.drawImage(ph, x, y, w, h);
    return;
  }
  if (!photoLayer) {
    photoLayer = document.createElement('canvas');
    photoLayer.width = W;
    photoLayer.height = H;
  }
  const o = photoLayer.getContext('2d');
  if (!o) {
    ctx.drawImage(ph, x, y, w, h);
    return;
  }
  o.globalCompositeOperation = 'source-over';
  o.clearRect(0, 0, W, H);
  o.drawImage(ph, x, y, w, h);
  o.globalCompositeOperation = 'destination-in';
  let g = o.createLinearGradient(x, 0, x + w, 0);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(0.2, '#000');
  g.addColorStop(0.8, '#000');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  o.fillStyle = g;
  o.fillRect(0, 0, W, H);
  g = o.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(0.18, '#000');
  o.fillStyle = g;
  o.fillRect(0, 0, W, H);
  ctx.drawImage(photoLayer, 0, 0);
}

function nameLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxW: number,
  cap: number,
): { lines: string[]; size: number } {
  const fit = (lines: string[], c: number) =>
    Math.min(...lines.map((l) => fitSize(ctx, display, l, c, maxW, 20)));
  const one = { lines: [text], size: fit([text], cap) };
  const words = text.split(/\s+/);
  let best = one;
  for (let i = 1; i < words.length; i++) {
    const lines = [words.slice(0, i).join(' '), words.slice(i).join(' ')];
    const size = fit(lines, 70);
    if (size > best.size * 1.15) best = { lines, size };
  }
  return best;
}

function drawName(
  ctx: CanvasRenderingContext2D,
  th: DerivedPalette,
  s: Slide,
  hints: boolean,
  right: number,
  rc: RenderContext,
): void {
  const X = 44;
  ctx.save();
  ctx.transform(1, SLOPE, 0, 1, 0, BAND_TOP);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  const chip = (x: number, text: string, font: string, bg: string, fg: string) => {
    ctx.font = font;
    const w = Math.min(ctx.measureText(text).width, right - x - 44) + 44;
    chamfer(ctx, x, -36, w, 72, 16);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.fillStyle = fg;
    ctx.fillText(text, x + 22, 3, w - 44);
    return x + w;
  };
  let x = X;
  if (s.place.trim()) x = chip(x, up(s.place.trim()), display(40), th.tag, th.tagText);
  if (s.note.trim()) chip(x, s.note.trim(), label(30), th.ink, '#ffffff');
  const text = up(s.name).trim() || (hints ? 'NAMA BLADER' : '');
  if (text) {
    const { lines, size } = nameLines(
      ctx,
      text,
      right - X,
      hasSponsors(rc.state, 'report') ? 156 : 168,
    );
    ctx.font = display(size);
    const m = ctx.measureText('H');
    const cap = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = th.name;
    ctx.globalAlpha = s.name ? 1 : 0.45;
    lines.forEach((l, i) => ctx.fillText(l, X, 58 + cap + i * (cap + 12)));
  }
  ctx.restore();
}

function mascotBox(
  s: Slide,
  im: HTMLImageElement,
  panelBottom: number,
  floor: number,
): [number, number, number, number] {
  const ratio = im.naturalWidth / im.naturalHeight;
  if (s.photo) {
    const h = Math.min(430, floor - panelBottom + 24);
    return [W - 26 - h * ratio, floor - h, h * ratio, h];
  }
  const h = 760;
  return [300 - (h * ratio) / 2, 1080 - h, h * ratio, h];
}

function drawFooter(
  ctx: CanvasRenderingContext2D,
  th: DerivedPalette,
  right: number,
  rc: RenderContext,
): void {
  const logo = rc.loader.get(resolveLogoSrc(rc.state.logo));
  const cy = 1284;
  let x = 44;
  if (logo) x += drawContain(ctx, logo, x, cy - 50, 300, 100, 0) + 24;
  const width = Math.min(270, right - x);
  const gap = 11;
  ctx.save();
  ctx.fillStyle = th.name;
  ctx.textBaseline = 'alphabetic';
  const lines = ['BEYBLADE X', 'PURWOKERTO'].map((text) => {
    ctx.font = label(100);
    const m = ctx.measureText(text);
    const k = width / (m.actualBoundingBoxLeft + m.actualBoundingBoxRight || 1);
    return {
      text,
      font: label(100 * k),
      dx: m.actualBoundingBoxLeft * k,
      cap: ctx.measureText('E').actualBoundingBoxAscent * k,
    };
  });
  let y = cy - (lines[0].cap + gap + lines[1].cap) / 2;
  for (const l of lines) {
    ctx.font = l.font;
    ctx.fillText(l.text, x + l.dx, (y += l.cap));
    y += gap;
  }
  ctx.restore();
}

export function renderReport(
  ctx: CanvasRenderingContext2D,
  s: Slide,
  rc: RenderContext,
  opt: RenderOptions = {},
): void {
  const st = rc.state.style;
  const ev = rc.state.event;
  const th = palette(getRankTuple(rc.themes, st.theme, s.color));
  ctx.save();
  ctx.clearRect(0, 0, W, H);
  const sponsors = hasSponsors(rc.state, 'report');
  const lift = sponsors ? 48 : 0;
  drawBackground(ctx, st, th, rc.loader, { x: LOGO_AT.x, y: LOGO_AT.y - lift });
  ctx.save();
  ctx.translate(0, -lift / 2);
  drawHeader(ctx, th, ev);
  ctx.restore();
  ctx.save();
  ctx.translate(0, -lift);

  const rows = s.combos.map((r) => r.map((p) => p.trim()).filter(Boolean)).filter((r) => r.length);
  const lay = panelLayout(rows.length);
  const ph = rc.loader.get(s.photo);
  const mascot = s.mascot ? rc.loader.get(resolveMascotSrc(s.mascot)) : null;
  const box = mascot ? mascotBox(s, mascot, lay.bottom, sponsors ? SPONSOR_BAR + lift + 6 : H - 14) : null;
  const corner = !!(box && s.photo);

  ctx.save();
  if (st.symbol) {
    const m = ctx.getTransform();
    toLogo(ctx);
    ctx.clip(getSwooshAbovePath());
    ctx.setTransform(m);
  }
  if (ph) drawPhoto(ctx, s, ph);
  if (box && !corner && mascot) ctx.drawImage(mascot, ...box);
  ctx.restore();

  if (st.symbol) {
    ctx.save();
    toLogo(ctx);
    ctx.fillStyle = th.band;
    ctx.fill(getSwooshPath());
    ctx.restore();
  }
  drawBand(ctx, th);

  drawPanel(ctx, th, lay, up(String(ev.corner || '').replace(/\s*\n\s*/g, ' ').trim()));
  rows.forEach((row, i) => drawCombo(ctx, row, lay.rows[i].y + lay.rows[i].h / 2, st, th, rc));
  if (!rows.length && opt.hints) {
    partName(ctx, th, ['Pilih combo dulu'], COMBO_CX, lay.rows[0].y + lay.rows[0].h / 2 - 14, 400);
  }

  if (corner && box && mascot) ctx.drawImage(mascot, ...box);
  const right = corner && box ? box[0] - 16 : W - 44;
  drawName(ctx, th, s, !!opt.hints, right, rc);
  if (!sponsors) drawFooter(ctx, th, right, rc);
  ctx.restore();
  if (sponsors) drawSponsorBar(ctx, rc.state, rc.loader);
  ctx.restore();
}
