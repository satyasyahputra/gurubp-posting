import { LOGO_BEY_META } from '../assets/brand';
import type { AnnounceState, StyleState } from '../state/types';
import {
  chipOnWhite,
  contrast,
  faintSymbol,
  getRankTuple,
  lockupColors,
  mix,
  palette,
  rgbGap,
  stickerColors,
  type DerivedPalette,
} from '../theme/colors';
import { resolveLogoSrc, resolveMascotSrc } from '../utils/imageLoader';
import {
  EDGE,
  H,
  INNER,
  LOGO_SCALE,
  SLOPE,
  W,
  chamfer,
  display,
  drawBackground,
  drawBey,
  drawContain,
  drawLockup,
  drawShadowTitle,
  drawSponsorBar,
  drawTitle,
  fitSize,
  fitWidth,
  hasSponsors,
  label,
  titleLines,
  up,
  wrapTwo,
  type LockupItem,
  type RenderContext,
} from './shared';

export type { RenderContext } from './shared';

const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

function dateParts(iso: string) {
  if (!iso) return null;
  const d = new Date(`${iso}T00:00`);
  if (Number.isNaN(d.getTime())) return null;
  return {
    weekday: WEEKDAYS[d.getDay()],
    day: String(d.getDate()).padStart(2, '0'),
    month: MONTHS[d.getMonth()],
    year: String(d.getFullYear()),
  };
}

function drawAnnounceHeader(
  ctx: CanvasRenderingContext2D,
  th: Pick<DerivedPalette, 'on'>,
  a: AnnounceState,
  rc: RenderContext,
  labelRight = false,
): void {
  const logo = rc.loader.get(resolveLogoSrc(rc.state.logo));
  let x = EDGE;
  if (logo) x += drawContain(ctx, logo, x, 44, 300, 112, 0) + 20;
  if (!a.label.trim()) return;
  ctx.save();
  ctx.fillStyle = th.on;
  ctx.textBaseline = 'middle';
  ctx.textAlign = labelRight ? 'right' : 'left';
  fitSize(ctx, display, up(a.label), 36, labelRight ? 310 : 470 - x, 16);
  ctx.fillText(up(a.label), labelRight ? W - EDGE : x, 102);
  ctx.restore();
}

function drawHighlight(
  ctx: CanvasRenderingContext2D,
  th: Pick<DerivedPalette, 'tag' | 'tagText'>,
  raw: string,
  right: number,
  cy: number,
): void {
  const text = up(raw.trim());
  if (!text) return;
  ctx.save();
  const size = fitSize(ctx, display, text, 34, 400, 14);
  const w = Math.min(400, ctx.measureText(text).width) + 48;
  const x = right - w;
  chamfer(ctx, x, cy - 32, w, 64, 15);
  ctx.fillStyle = th.tag;
  ctx.fill();
  ctx.font = display(size);
  ctx.fillStyle = th.tagText;
  ctx.textBaseline = 'middle';
  ctx.fillText(text, x + 24, cy + 3, 400);
  ctx.restore();
}

type InfoCellTuple = readonly [head: string, value: string, note: string, share: number];

function infoCell(
  ctx: CanvasRenderingContext2D,
  [head, value, note]: InfoCellTuple,
  x: number,
  y: number,
  inner: number,
  ink: string,
  muted: string,
): void {
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = muted;
  ctx.font = label(22);
  ctx.fillText(head, x, y + 43);
  ctx.fillStyle = ink;
  fitSize(ctx, label, value, 42, inner, 20);
  ctx.fillText(value, x, y + 87, inner);
  ctx.font = label(23);
  wrapTwo(ctx, note, inner).forEach((l, n) => ctx.fillText(l, x, y + 117 + n * 25, inner));
}

function infoRow(
  ctx: CanvasRenderingContext2D,
  cells: InfoCellTuple[],
  x: number,
  y: number,
  w: number,
  pad: number,
  ink: string,
  paper: string,
): number {
  const visible = cells.filter(([, value, note]) => value.trim() || note.trim());
  if (!visible.length) return 0;
  const unit = w / visible.reduce((n, c) => n + c[3], 0);
  visible.forEach((cell, i) => {
    const cw = cell[3] * unit;
    if (i) {
      ctx.fillStyle = mix(paper, ink, 0.2);
      ctx.fillRect(x - 1, y + 26, 2, 106);
    }
    infoCell(ctx, cell, x + pad, y, cw - pad * 2, ink, mix(ink, paper, 0.3));
    x += cw;
  });
  return visible.length;
}

const timeCell = (a: AnnounceState, share: number): InfoCellTuple => ['Time', a.time, a.timeNote, share];
const venueCell = (a: AnnounceState, share: number): InfoCellTuple => ['Venue', a.venue, a.address, share];
const feeCell = (a: AnnounceState, share: number): InfoCellTuple => ['Entry fee', a.fee, a.feeNote, share];

function drawAnnounceFooter(
  ctx: CanvasRenderingContext2D,
  color: string,
  a: AnnounceState,
  rc: RenderContext,
  centred = false,
): void {
  if (hasSponsors(rc.state)) return;
  ctx.save();
  ctx.fillStyle = color;
  ctx.textBaseline = 'middle';
  ctx.textAlign = centred ? 'center' : 'left';
  fitSize(ctx, label, a.footer, 26, INNER, 16);
  ctx.fillText(a.footer, centred ? W / 2 : EDGE, 1290, INNER);
  ctx.restore();
}

function makeRoom(ctx: CanvasRenderingContext2D, top: number, k: number, rc: RenderContext): void {
  if (hasSponsors(rc.state)) {
    ctx.translate(W / 2, top);
    ctx.scale(k, k);
    ctx.translate(-W / 2, -top);
  }
}

function drawAnnounceMascot(
  ctx: CanvasRenderingContext2D,
  rc: RenderContext,
  id: string,
  cx: number,
  bottom: number,
  h: number,
): void {
  const im = rc.loader.get(resolveMascotSrc(id));
  if (im) {
    const w = (h * im.naturalWidth) / im.naturalHeight;
    ctx.drawImage(im, cx - w / 2, bottom - h, w, h);
  }
}

const RING = { x: W / 2, y: 568, outer: 468, tooth: 24, inner: 324, teeth: 9 } as const;

function arcText(
  ctx: CanvasRenderingContext2D,
  text: string,
  r: number,
  maxCap: number,
  arc: number,
  bottom: boolean,
): number {
  ctx.font = display(100);
  const cap100 = ctx.measureText('H').actualBoundingBoxAscent || 70;
  // Add extra space per word break because space advance collapses visually around convex circles.
  const wide = (s: string) => ctx.measureText(s).width + 30 * (s.split(' ').length - 1);
  const fullW = wide(text) || 1;
  const size = 100 * Math.min(maxCap / cap100, (arc * r) / fullW);
  const k = size / 100;
  const cap = cap100 * k;
  const total = fullW * k;
  const dir = bottom ? -1 : 1;
  const chars = [...text];
  const mids = chars.map((ch, i) => (wide(text.slice(0, i)) + ctx.measureText(ch).width / 2) * k - total / 2);
  ctx.font = display(size);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  chars.forEach((ch, i) => {
    ctx.save();
    ctx.rotate((dir * mids[i]) / r);
    ctx.translate(0, -dir * r);
    ctx.fillText(ch, 0, cap / 2);
    ctx.restore();
  });
  return total / r;
}

type StickerShape = 'burst' | 'watch' | 'ticket';

const STICKER_SHAPES: Record<StickerShape, (r: number) => Path2D> = {
  burst(r) {
    const p = new Path2D();
    for (let i = 0; i < 32; i++) {
      const a = (i * Math.PI) / 16;
      const d = i % 2 ? r * 0.87 : r;
      p.lineTo(Math.cos(a) * d, Math.sin(a) * d);
    }
    p.closePath();
    return p;
  },
  watch(r) {
    const p = new Path2D();
    p.arc(0, 0, r * 0.93, 0, 2 * Math.PI);
    p.rect(-r * 0.09, -r * 1.06, r * 0.18, r * 0.16);
    p.rect(-r * 0.19, -r * 1.2, r * 0.38, r * 0.16);
    const knob = new Path2D();
    knob.rect(-r * 0.1, -r * 1.08, r * 0.2, r * 0.2);
    p.addPath(knob, new DOMMatrix().rotate(-48));
    return p;
  },
  ticket(r) {
    const p = new Path2D();
    const w = r * 0.96;
    const h = r * 0.76;
    const c = r * 0.16;
    const n = r * 0.14;
    p.moveTo(-w + c, -h);
    p.lineTo(w, -h);
    p.lineTo(w, -n);
    p.arc(w, 0, n, -Math.PI / 2, Math.PI / 2, true);
    p.lineTo(w, h - c);
    p.lineTo(w - c, h);
    p.lineTo(-w, h);
    p.lineTo(-w, n);
    p.arc(-w, 0, n, Math.PI / 2, -Math.PI / 2, true);
    p.lineTo(-w, -h + c);
    p.closePath();
    return p;
  },
};

function drawSticker(
  ctx: CanvasRenderingContext2D,
  th: DerivedPalette,
  shape: StickerShape,
  color: string,
  content: { head?: string; value?: string; note?: string },
  x: number,
  y: number,
  r: number,
  tilt: number,
): void {
  const { head = '', value = '', note = '' } = content;
  const gap = r * 0.08;
  const small = (text: string) => {
    if (!text.trim()) return [];
    let size = Math.round(r * 0.2);
    let lines: string[];
    do {
      ctx.font = label(size);
      lines = wrapTwo(ctx, text.trim(), r * 1.25);
    } while (lines.some((l) => ctx.measureText(l).width > r * 1.25) && --size > 13);
    return lines.map((l) => ({ text: l, font: label(size), cap: size * 0.72 }));
  };
  const above = small(head);
  const below = small(note);
  const others = [...above, ...below].reduce((h, l) => h + l.cap + gap, 0);
  const fit = value.trim()
    ? titleLines(ctx, up(value.trim()), gap, Math.min(r * 1.05, r * 1.4 - others), r * 1.3)
    : null;
  const set = fit
    ? fit.lines.map((l) => {
        const k = Math.min(fit.k, (1.6 * fit.smallest) / (l.cap || 1));
        return { text: l.text, font: display(l.size * k), cap: l.cap * k };
      })
    : [];
  const rows = [...above, ...set, ...below];
  if (!rows.length) return;

  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  const path = STICKER_SHAPES[shape](r);
  const text = contrast(color, '#ffffff') >= contrast(color, th.ink) ? '#ffffff' : th.ink;
  ctx.lineJoin = 'round';
  ctx.lineWidth = 20;
  ctx.strokeStyle = th.band;
  ctx.stroke(path);
  ctx.fillStyle = color;
  ctx.fill(path);
  ctx.fillStyle = text;
  if (shape === 'watch') {
    for (let i = 0; i < 12; i++) {
      ctx.save();
      ctx.rotate((i * Math.PI) / 6);
      ctx.globalAlpha = 0.45;
      ctx.fillRect(-2, -r * 0.87, 4, r * (i % 3 ? 0.06 : 0.11));
      ctx.restore();
    }
  }
  let top = -(rows.reduce((h, l) => h + l.cap, 0) + gap * (rows.length - 1)) / 2;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  for (const l of rows) {
    ctx.font = l.font;
    top += l.cap;
    ctx.fillText(l.text, 0, top, r * 1.5);
    top += gap;
  }
  ctx.restore();
}

function drawRingVenue(
  ctx: CanvasRenderingContext2D,
  th: DerivedPalette,
  a: AnnounceState,
  top: number,
  bottom: number,
): void {
  const venue = a.venue.trim();
  const address = a.address.trim();
  const k = 1.2;
  const big = 48 * k;
  const small = 20 * k;
  const gap = 20;
  let y = (top + bottom - (venue ? big : 0) - (address ? small : 0) - (venue && address ? gap : 0)) / 2;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = th.name;
  if (venue) {
    let font = display;
    let line = fitWidth(ctx, font, up(venue), INNER, big);
    if (line.cap < 30) {
      font = label;
      line = fitWidth(ctx, font, venue, INNER, big);
    }
    ctx.font = font(line.size);
    ctx.fillText(line.text, W / 2, y + (big + line.cap) / 2);
    y += big + gap;
  }
  if (address) {
    fitSize(ctx, label, address, 27 * k, INNER, 18);
    ctx.fillText(address, W / 2, y + small, INNER);
  }
  ctx.restore();
}

function layoutRing(
  ctx: CanvasRenderingContext2D,
  st: StyleState,
  th: DerivedPalette,
  a: AnnounceState,
  rc: RenderContext,
): void {
  const { x, y, outer, tooth, inner, teeth } = RING;
  const d = dateParts(a.date);
  const mid = (inner + outer) / 2;
  ctx.fillStyle = th.band;
  ctx.fillRect(0, 0, W, H);
  drawAnnounceHeader(ctx, { on: th.name }, a, rc, true);

  ctx.save();
  makeRoom(ctx, 76, 0.93, rc);
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  for (let i = 0; i < teeth; i++) {
    for (let n = 0; n <= 24; n++) {
      const at = ((i + n / 24) * 2 * Math.PI) / teeth;
      const r = outer + tooth * (n / 24) ** 2;
      ctx.lineTo(Math.sin(at) * r, -Math.cos(at) * r);
    }
  }
  ctx.closePath();
  ctx.fillStyle = th.field;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, inner, 0, 2 * Math.PI);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = 12;
  ctx.strokeStyle = th.band;
  ctx.stroke();
  ctx.restore();

  if (st.symbol) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, inner - 6, 0, 2 * Math.PI);
    ctx.clip();
    drawBey(ctx, rc.loader, mix(th.field, '#ffffff', 0.62), {
      x: x - (LOGO_BEY_META.x + LOGO_BEY_META.w / 2) * LOGO_SCALE,
      y: y - (LOGO_BEY_META.y + LOGO_BEY_META.h / 2) * LOGO_SCALE,
    });
    ctx.restore();
  }

  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = th.on;
  const title = up(a.title.trim().replace(/\s+/g, ' '));
  const arc = 2.75;
  const spans = [
    arcText(ctx, title, mid, 84, arc, false),
    arcText(ctx, d ? up(`${d.weekday} ${+d.day} ${d.month}`) : title, mid, 84, arc, true),
  ];
  const side = Math.PI / 2 + (spans[0] - spans[1]) / 4;
  for (const at of [side, -side]) {
    ctx.save();
    ctx.rotate(at);
    ctx.translate(0, -mid);
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-13, -13, 26, 26);
    ctx.restore();
  }
  ctx.restore();

  drawAnnounceMascot(ctx, rc, a.mascot, x, y + 301, 602);
  const hasFee = !!(a.fee.trim() || a.feeNote.trim());
  const [prize, time, fee] = stickerColors(st.theme, th);
  if (a.time.trim() || a.timeNote.trim()) {
    drawSticker(ctx, th, 'watch', time, { head: 'Time', value: a.time, note: a.timeNote }, 140, 984, 122, 0.06);
  }
  if (hasFee) {
    drawSticker(ctx, th, 'ticket', fee, { head: 'Entry fee', value: a.fee, note: a.feeNote }, 934, 988, 122, -0.14);
  }
  const burstAt: [number, number, number, number] = hasFee
    ? [962, 224, 96, 0.14]
    : [934, 970, 122, -0.14];
  drawSticker(ctx, th, 'burst', prize, { value: a.highlight }, ...burstAt);
  ctx.restore();

  const [vTop, vBottom] = hasSponsors(rc.state) ? [1044, 1196] : [1112, a.footer.trim() ? 1262 : 1310];
  drawRingVenue(ctx, th, a, vTop, vBottom);
  drawAnnounceFooter(ctx, th.name, a, rc, true);
}

function layoutBigDate(
  ctx: CanvasRenderingContext2D,
  st: StyleState,
  th: DerivedPalette,
  a: AnnounceState,
  rc: RenderContext,
): void {
  const lift = hasSponsors(rc.state) ? 62 : 0;
  const edge = 790 - lift;
  const d = dateParts(a.date);
  drawBackground(ctx, { ...st, symbol: false }, th, rc.loader);
  ctx.fillStyle = th.band;
  ctx.fillRect(0, edge, W, H - edge);
  drawAnnounceHeader(ctx, th, a, rc);
  drawHighlight(
    ctx,
    contrast(th.tag, th.field) < 1.5 ? { tag: th.band, tagText: th.name } : th,
    a.highlight,
    W - EDGE,
    100,
  );
  if (d) {
    ctx.save();
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = th.band;
    const day = fitWidth(ctx, display, d.day, INNER, 470 - lift);
    ctx.font = display(day.size);
    ctx.fillText(d.day[0], EDGE + ctx.measureText(d.day[0]).actualBoundingBoxLeft, 184 + day.cap);
    ctx.fillText(d.day[1], W - EDGE - ctx.measureText(d.day[1]).actualBoundingBoxRight, 184 + day.cap);
    ctx.fillStyle = th.on;
    const put = (text: string, x: number, y: number, cap: number, align: CanvasTextAlign) => {
      ctx.textAlign = align;
      ctx.font = display(fitWidth(ctx, display, up(text), 250, cap).size);
      ctx.fillText(up(text), x, y);
    };
    put(d.weekday, EDGE, edge - 36, 60, 'left');
    put(d.month, W - EDGE, edge - 85, 36, 'right');
    put(d.year, W - EDGE, edge - 36, 36, 'right');
    ctx.restore();
  }
  drawAnnounceMascot(ctx, rc, a.mascot, W / 2, edge + 18, 540 - lift);
  drawTitle(ctx, th, a.title, { x: EDGE, top: edge + 38, width: INNER, room: 272 });
  infoRow(
    ctx,
    [timeCell(a, 1), venueCell(a, 2.1), feeCell(a, 1)],
    EDGE - 24,
    edge + 316 - lift * 0.1,
    INNER + 48,
    24,
    th.name,
    th.band,
  );
  drawAnnounceFooter(ctx, th.name, a, rc);
}

const TICKET = { x: 100, y: 240, w: 880, h: 974, tear: 884, notch: 28, tilt: (-4 * Math.PI) / 180 } as const;

function ticketPath(ctx: CanvasRenderingContext2D): void {
  const { x, y, w, h, tear, notch } = TICKET;
  const c = 34;
  const r = x + w;
  const b = y + h;
  ctx.beginPath();
  ctx.moveTo(x + c, y);
  ctx.lineTo(r, y);
  ctx.lineTo(r, tear - notch);
  ctx.arc(r, tear, notch, -Math.PI / 2, Math.PI / 2, true);
  ctx.lineTo(r, b - c);
  ctx.lineTo(r - c, b);
  ctx.lineTo(x, b);
  ctx.lineTo(x, tear + notch);
  ctx.arc(x, tear, notch, Math.PI / 2, -Math.PI / 2, true);
  ctx.lineTo(x, y + c);
  ctx.closePath();
}

function layoutTicket(
  ctx: CanvasRenderingContext2D,
  st: StyleState,
  th: DerivedPalette,
  a: AnnounceState,
  rc: RenderContext,
): void {
  const { x, y, w, h, tear, notch, tilt } = TICKET;
  const d = dateParts(a.date);
  const ink = th.ink;
  drawBackground(ctx, st, faintSymbol(th), rc.loader, { x: -350, y: 30 });
  drawAnnounceHeader(ctx, th, a, rc, true);

  ctx.save();
  makeRoom(ctx, 64, 0.93, rc);
  ctx.save();
  ctx.translate(W / 2, y + h / 2);
  ctx.rotate(tilt);
  ctx.translate(-W / 2, -(y + h / 2));

  ctx.save();
  ctx.translate(16, 16);
  ticketPath(ctx);
  ctx.fillStyle = '#000000';
  ctx.fill();
  ctx.restore();

  ctx.save();
  ticketPath(ctx);
  ctx.clip();
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = th.band;
  ctx.fillRect(x, y, w, tear - y);
  ctx.restore();

  ctx.strokeStyle = mix('#ffffff', ink, 0.45);
  ctx.lineWidth = 4;
  ctx.setLineDash([14, 12]);
  ctx.beginPath();
  ctx.moveTo(x + notch + 12, tear + 2);
  ctx.lineTo(x + w - notch - 12, tear + 2);
  ctx.stroke();
  ctx.setLineDash([]);

  drawShadowTitle(
    ctx,
    rgbGap(th.band, '#ffffff') < 70 ? lockupColors(st.theme, th, rc.themes).line : '#ffffff',
    a.title,
    { x: x + 40, top: 614, width: w - 80, room: 226 },
  );

  const rows: InfoCellTuple[][] = (
    [
      [['Date', d ? `${+d.day} ${d.month} ${d.year}` : '', d?.weekday ?? '', 1.7], timeCell(a, 1)],
      [venueCell(a, 1.7), feeCell(a, 1)],
    ] as InfoCellTuple[][]
  ).filter((row) => row.some(([, value, note]) => value.trim() || note.trim()));

  rows.forEach((row, i) =>
    infoRow(
      ctx,
      row,
      x + 8,
      (tear + y + h - rows.length * 152) / 2 + 9 + i * 152,
      w - 16,
      32,
      ink,
      '#ffffff',
    ),
  );
  drawHighlight(ctx, chipOnWhite(th), a.highlight, x + w - 40, tear);
  ctx.restore();

  drawAnnounceMascot(ctx, rc, a.mascot, W / 2, 614, 550);
  ctx.restore();
  drawAnnounceFooter(ctx, th.on, a, rc);
}

function layoutCloseUp(
  ctx: CanvasRenderingContext2D,
  st: StyleState,
  th: DerivedPalette,
  a: AnnounceState,
  rc: RenderContext,
): void {
  const d = dateParts(a.date);
  const c = lockupColors(st.theme, th, rc.themes);
  const lift = hasSponsors(rc.state) ? 36 : 0;
  const strip = 1136 - lift;
  const clean = (v: string) => up(v.trim().replace(/\s+/g, ' '));

  drawBackground(ctx, { ...st, halftone: false }, faintSymbol(th), rc.loader, { x: -310, y: 10 });
  ctx.imageSmoothingQuality = 'high';
  if (a.mascot === 'bstn') drawAnnounceMascot(ctx, rc, 'laugh', 940, 1130, 860);
  else drawAnnounceMascot(ctx, rc, 'bstn', 1082, 1210, 960);
  drawAnnounceMascot(ctx, rc, a.mascot, 472, 1262, 1120);

  ctx.fillStyle = th.ink;
  ctx.globalAlpha = 0.1;
  ctx.beginPath();
  for (let y = 4, row = 0; y < strip; y += 6, row++) {
    for (let x = row % 2 ? 3 : 6; x < W; x += 12) {
      ctx.moveTo(x + 2, y);
      ctx.arc(x, y, 2, 0, 2 * Math.PI);
    }
  }
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = th.band;
  ctx.fillRect(0, strip, W, H - strip);

  const logo = rc.loader.get(resolveLogoSrc(rc.state.logo));
  const right = W - EDGE - (logo ? drawContain(ctx, logo, W - EDGE - 300, 38, 300, 128, 1) + 22 : 0);
  if (a.label.trim()) {
    const words = clean(a.label).split(' ');
    const n = Math.ceil(words.length / 2);
    const halves = [words.slice(0, n).join(' '), words.slice(n).join(' ')];
    const lines = halves.every((l) => l.length > 3) ? halves : [clean(a.label)];
    const fits = lines.map((l) => fitWidth(ctx, display, l, 310, 40));
    const { size, cap } = fits.reduce((x, y) => (y.size < x.size ? y : x));
    const step = cap + 14;
    ctx.save();
    ctx.textAlign = 'right';
    ctx.textBaseline = 'alphabetic';
    ctx.font = display(size);
    ctx.fillStyle = th.on;
    lines.forEach((l, i) => ctx.fillText(l, right, 102 + cap / 2 + (i - (lines.length - 1) / 2) * step));
    ctx.restore();
  }

  const [prize, time, fee] = stickerColors(st.theme, th);
  const hasPrize = !!a.highlight.trim();
  if (hasPrize) drawSticker(ctx, th, 'burst', prize, { value: a.highlight }, 172, 176, 136, -0.14);
  if (a.time.trim() || a.timeNote.trim()) {
    const watchAt: [number, number, number, number] = hasPrize
      ? [132, 480, 106, -0.08]
      : [168, 200, 126, -0.08];
    drawSticker(ctx, th, 'watch', time, { head: 'Start', value: a.time, note: a.timeNote }, ...watchAt);
  }
  if (a.fee.trim() || a.feeNote.trim()) {
    drawSticker(ctx, th, 'ticket', fee, { head: 'Entry fee', value: a.fee, note: a.feeNote }, 938, 632 - lift, 112, 0.1);
  }

  ctx.save();
  ctx.transform(1, SLOPE, 0, 1, 0, 0);
  const width = 930;
  const left = 82;
  const top = 930 - lift;
  const gap = 20;
  const items: LockupItem[] = [];
  const { lines, k } = titleLines(ctx, up(a.title), gap, 268, width);
  let y = top;
  for (const l of lines) {
    y += l.cap * k;
    items.push({ text: l.text, font: display(l.size * k), x: left + l.dx * k, y, fill: c.fill });
    y += gap;
  }
  if (d) {
    const date = fitWidth(ctx, display, up(`${d.weekday} ${+d.day} ${d.month}`), 560, 38);
    const end =
      left +
      Math.max(
        0,
        ...lines.map((l) => {
          ctx.font = display(l.size * k);
          return ctx.measureText(l.text).width;
        }),
      );
    ctx.font = display(date.size);
    items.push({
      text: date.text,
      font: display(date.size),
      x: Math.max(left, end - ctx.measureText(date.text).width),
      y: top - 22,
      fill: c.text,
      flat: true,
    });
  }
  drawLockup(ctx, items, c, { depth: 24, inner: 17, outer: 9 });
  if (a.venue.trim()) {
    let font = display;
    let v = fitWidth(ctx, font, clean(a.venue), 680, 38);
    if (v.cap < 24) {
      font = label;
      v = fitWidth(ctx, font, a.venue.trim(), 680, 38);
    }
    ctx.font = font(v.size);
    drawLockup(
      ctx,
      [{ text: v.text, font: font(v.size), x: W - 56 - ctx.measureText(v.text).width, y: y + 56, fill: c.venue, flat: true }],
      { ...c, line: th.ink },
      { depth: 0, inner: 12, outer: 0 },
    );
  }
  ctx.restore();

  drawAnnounceFooter(ctx, th.name, a, rc, true);
}

export interface AnnounceLayoutEntry {
  id: string;
  label: string;
  draw: (
    ctx: CanvasRenderingContext2D,
    st: StyleState,
    th: DerivedPalette,
    a: AnnounceState,
    rc: RenderContext,
  ) => void;
}

export const ANNOUNCE_LAYOUTS: readonly AnnounceLayoutEntry[] = [
  { id: 'ring', label: 'Lingkaran', draw: layoutRing },
  { id: 'big-date', label: 'Tanggal besar', draw: layoutBigDate },
  { id: 'ticket', label: 'Tiket', draw: layoutTicket },
  { id: 'close-up', label: 'Close-up', draw: layoutCloseUp },
];

export function renderAnnounce(
  ctx: CanvasRenderingContext2D,
  rc: RenderContext,
  layoutIndex = rc.state.announce.layout,
): void {
  const a = rc.state.announce;
  const st = rc.state.style;
  const layout = ANNOUNCE_LAYOUTS[layoutIndex] ?? ANNOUNCE_LAYOUTS[0];
  ctx.save();
  ctx.clearRect(0, 0, W, H);
  layout.draw(ctx, st, palette(getRankTuple(rc.themes, st.theme, a.color)), a, rc);
  if (hasSponsors(rc.state)) drawSponsorBar(ctx, rc.state, rc.loader);
  ctx.restore();
}
