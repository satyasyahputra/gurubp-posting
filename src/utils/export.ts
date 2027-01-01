import { LOGO_BEY_META } from '../assets/brand';
import { renderAnnounce, type RenderContext } from '../canvas/renderAnnounce';
import { renderReport } from '../canvas/renderReport';
import { renderThanks } from '../canvas/renderThanks';
import { H, W } from '../canvas/shared';
import { mergeLibrary, normalize } from '../state/normalize';
import type { CustomLibrary, ProjectState } from '../state/types';
import type { ThemeRegistry } from '../theme/colors';
import {
  ensurePosterFonts,
  resolveLogoSrc,
  resolveMascotSrc,
  resolvePartSrc,
  resolveSponsorSrc,
} from './imageLoader';

export type ExportPngCallback = (blob: Blob, filename: string) => void;

export const slug = (v: unknown): string =>
  String(v ?? '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

function buildFilename(parts: ReadonlyArray<string>): string {
  return `${parts.map(slug).filter(Boolean).join('_')}.png`;
}

async function exportCanvasPng(
  render: (ctx: CanvasRenderingContext2D) => void,
  srcs: ReadonlyArray<string | null | undefined>,
  rc: RenderContext,
  nameParts: ReadonlyArray<string>,
  onExportPng?: ExportPngCallback,
): Promise<void> {
  await rc.loader.preload(srcs);
  await ensurePosterFonts();
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const ctx = c.getContext('2d');
  if (!ctx) return;
  render(ctx);
  const blob = await new Promise<Blob | null>((res) => c.toBlob(res, 'image/png'));
  if (!blob) {
    alert('Failed to generate PNG.');
    return;
  }
  const filename = buildFilename(nameParts);
  if (onExportPng) {
    onExportPng(blob, filename);
    return;
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}

export async function exportReportSlide(
  index: number,
  rc: RenderContext,
  onExportPng?: ExportPngCallback,
): Promise<void> {
  const s = rc.state.slides[index];
  if (!s) return;
  const activeSponsorSrcs = rc.state.sponsors.filter((sp) => sp.on).map(resolveSponsorSrc);
  const partSrcs = s.combos
    .flat()
    .map((v) => resolvePartSrc(v, rc.partById, rc.library, rc.assetBaseUrl));
  const srcs = [
    s.photo,
    resolveMascotSrc(s.mascot),
    LOGO_BEY_META.src,
    resolveLogoSrc(rc.state.logo),
    ...activeSponsorSrcs,
    ...partSrcs,
  ];
  await exportCanvasPng(
    (ctx) => renderReport(ctx, s, rc),
    srcs,
    rc,
    [rc.state.event.name, String(index + 1).padStart(2, '0'), s.place, s.name],
    onExportPng,
  );
}

export async function exportAllReportSlides(
  rc: RenderContext,
  onExportPng?: ExportPngCallback,
): Promise<void> {
  for (let k = 0; k < rc.state.slides.length; k++) {
    await exportReportSlide(k, rc, onExportPng);
    if (k < rc.state.slides.length - 1) {
      await new Promise((r) => setTimeout(r, 350));
    }
  }
}

export async function exportAnnouncePoster(
  rc: RenderContext,
  onExportPng?: ExportPngCallback,
): Promise<void> {
  const a = rc.state.announce;
  const activeSponsorSrcs = rc.state.sponsors.filter((sp) => sp.on).map(resolveSponsorSrc);
  const srcs = [
    resolveMascotSrc(a.mascot),
    resolveMascotSrc('bstn'),
    resolveMascotSrc('laugh'),
    LOGO_BEY_META.src,
    resolveLogoSrc(rc.state.logo),
    ...activeSponsorSrcs,
  ];
  await exportCanvasPng(
    (ctx) => renderAnnounce(ctx, rc, a.layout),
    srcs,
    rc,
    ['announcement', a.title, a.date],
    onExportPng,
  );
}

export async function exportThanksPoster(
  rc: RenderContext,
  onExportPng?: ExportPngCallback,
): Promise<void> {
  const activeSponsorSrcs = rc.state.sponsors.filter((sp) => sp.on).map(resolveSponsorSrc);
  const srcs = [
    resolveMascotSrc(rc.state.thanks.mascot),
    LOGO_BEY_META.src,
    ...activeSponsorSrcs,
  ];
  await exportCanvasPng(
    (ctx) => renderThanks(ctx, rc),
    srcs,
    rc,
    ['thanks-to-sponsors', rc.state.event.name, rc.state.event.date],
    onExportPng,
  );
}

export function exportProjectJson(state: ProjectState, library: CustomLibrary): void {
  const used = new Set(
    state.slides
      .flatMap((s) => s.combos.flat())
      .map((p) => p.trim().toLowerCase())
      .filter(Boolean),
  );
  const prunedLib = Object.fromEntries(
    Object.entries(library).filter(([k]) => used.has(k)),
  );
  const blob = new Blob(
    [JSON.stringify({ app: 'gurubp-report', version: 1, state, library: prunedLib })],
    { type: 'application/json' },
  );
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `report_${slug(state.event.name)}_${slug(state.event.date)}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
}

export async function importProjectJson(
  file: File,
  themes: ThemeRegistry,
  defaultTheme: string,
): Promise<{ state: ProjectState; library: CustomLibrary } | null> {
  let data: unknown;
  try {
    data = JSON.parse(await file.text());
  } catch {
    alert('This file is not a valid project JSON.');
    return null;
  }
  const obj = data && typeof data === 'object' ? (data as Record<string, unknown>) : null;
  const rawState = obj?.state && typeof obj.state === 'object' ? (obj.state as Record<string, unknown>) : null;
  if (obj?.app !== 'gurubp-report' || !Array.isArray(rawState?.slides)) {
    alert('This file is not a Tournament Report project.');
    return null;
  }
  return {
    state: normalize(obj.state, themes, defaultTheme),
    library: mergeLibrary({}, obj.library),
  };
}
