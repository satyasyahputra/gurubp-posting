import {
  BUILTIN_SPONSOR_SRCS,
  DEFAULT_LOGO_SRC,
  MASCOT_SRCS,
  isBuiltinSponsorId,
  isMascotId,
} from '../assets/brand';
import { bhId } from '../state/defaults';
import type { CustomLibrary, PartMeta, SponsorItem } from '../state/types';

export interface ImageEntry {
  im: HTMLImageElement;
  ok: boolean;
  p: Promise<void>;
}

export class ImageLoader {
  private cache = new Map<string, ImageEntry>();
  private listeners = new Set<() => void>();

  subscribe(cb: () => void): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  private notify(): void {
    for (const cb of this.listeners) cb();
  }

  entry(src: string | null | undefined): ImageEntry | null {
    if (!src) return null;
    const resolved = src === 'default' ? DEFAULT_LOGO_SRC : src;
    let e = this.cache.get(resolved);
    if (!e) {
      const im = new Image();
      if (!resolved.startsWith('data:') && !resolved.startsWith('blob:')) {
        im.crossOrigin = 'anonymous';
      }
      const entry: ImageEntry = {
        im,
        ok: false,
        p: Promise.resolve(),
      };
      entry.p = new Promise<void>((res) => {
        im.onload = () => {
          entry.ok = true;
          res();
          this.notify();
        };
        im.onerror = () => res();
      });
      im.src = resolved;
      this.cache.set(resolved, entry);
      e = entry;
    }
    return e;
  }

  get(src: string | null | undefined): HTMLImageElement | null {
    const e = this.entry(src);
    return e && e.ok ? e.im : null;
  }

  async preload(srcs: ReadonlyArray<string | null | undefined>): Promise<void> {
    await Promise.all(srcs.map((s) => this.entry(s)?.p));
  }
}

export function normalizeBaseUrl(baseUrl: string | undefined): string {
  const raw = baseUrl ?? import.meta.env.BASE_URL ?? './';
  return raw.endsWith('/') ? raw : `${raw}/`;
}

export const resolveLogoSrc = (logo: string | null): string | null =>
  logo === 'default' ? DEFAULT_LOGO_SRC : logo;

export const resolveSponsorSrc = (sponsor: SponsorItem): string =>
  isBuiltinSponsorId(sponsor.src) ? BUILTIN_SPONSOR_SRCS[sponsor.src] : sponsor.src;

export const resolveMascotSrc = (id: string): string | null =>
  isMascotId(id) || id === 'face' ? MASCOT_SRCS[id] : null;

export function resolvePartSrc(
  value: string,
  partById: Map<string, PartMeta>,
  library: CustomLibrary,
  assetBaseUrl: string,
): string | null {
  const id = bhId(value);
  if (id) {
    const part = partById.get(id);
    return part ? `${normalizeBaseUrl(assetBaseUrl)}parts/img/${part.f}` : null;
  }
  return library[String(value).trim().toLowerCase()]?.src ?? null;
}

export function resolvePartLabel(value: string, partById: Map<string, PartMeta>): string {
  const id = bhId(value);
  return id ? partById.get(id)?.n ?? '' : String(value);
}

export function readImage(file: File, max: number): Promise<string> {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file);
    const im = new Image();
    im.onload = () => {
      const s = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
      const c = document.createElement('canvas');
      c.width = Math.round(im.naturalWidth * s);
      c.height = Math.round(im.naturalHeight * s);
      const ctx = c.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(url);
        rej(new Error('Canvas context tidak tersedia'));
        return;
      }
      ctx.drawImage(im, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      let d = c.toDataURL('image/webp', 0.92);
      if (!d.startsWith('data:image/webp')) d = c.toDataURL('image/png');
      res(d);
    };
    im.onerror = () => {
      URL.revokeObjectURL(url);
      rej(new Error(`${file.name} tidak bisa dibaca sebagai gambar`));
    };
    im.src = url;
  });
}

let fontsPromise: Promise<void> | null = null;

export function ensurePosterFonts(): Promise<void> {
  if (!fontsPromise) {
    fontsPromise = Promise.all([
      document.fonts.load('900 40px Tomorrow'),
      document.fonts.load('800 20px Archivo'),
    ])
      .then(() => undefined)
      .catch(() => undefined);
  }
  return fontsPromise;
}
