// Bottom to top: a metal blade is an open ring, and the over blade sits inside it.
export const CX_STACK: readonly string[] = ['metal_blade', 'main_blade', 'over_blade'];

// True CX proportions, measured on Takara Tomy's assembled photos (CX-01, CX-13 to CX-20).
// Unit: the radius of a metal blade's hole. `unit` is the kind's hole in that unit, `hole` its usual share of the photo.
const RINGS: Record<string, { unit: number; hole: number }> = {
  metal_blade: { unit: 1, hole: 0.313 },
  over_blade: { unit: 0.516, hole: 0.174 },
  main_blade: { unit: 0.516, hole: 0.163 },
};

export const CHIP_UNIT = 0.685; // radius of a lock chip without its prongs
export const CX_WIDTH = 3.2; // width of a whole bey

export interface CxFit {
  cx: number;
  cy: number;
  unit: number;
}

const fits = new WeakMap<HTMLImageElement, CxFit>();

// Centre of the part's axis and the number of photo pixels in one unit.
export function cxFit(im: HTMLImageElement, kind: string): CxFit {
  const cached = fits.get(im);
  if (cached) return cached;

  const w = im.naturalWidth;
  const h = im.naturalHeight;
  const ring = RINGS[kind];
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const x = c.getContext('2d', { willReadFrequently: true });
  if (!x) return { cx: w / 2, cy: h / 2, unit: w / CX_WIDTH };
  x.drawImage(im, 0, 0);
  const d = x.getImageData(0, 0, w, h).data;
  const solid = (i: number) => d[i * 4 + 3] > 127;

  let n = 0;
  let sx = 0;
  let sy = 0;
  const add = (i: number) => {
    n++;
    sx += i % w;
    sy += Math.floor(i / w);
  };

  if (ring) {
    // Flood the centre hole.
    const seen = new Uint8Array(w * h);
    const stack = [(h >> 1) * w + (w >> 1)];
    while (stack.length) {
      const i = stack.pop()!;
      if (i < 0 || i >= w * h || seen[i] || solid(i)) continue;
      seen[i] = 1;
      add(i);
      if (i % w) stack.push(i - 1);
      if (i % w < w - 1) stack.push(i + 1);
      stack.push(i - w, i + w);
    }
  } else {
    for (let i = 0; i < w * h; i++) {
      if (solid(i)) add(i);
    }
  }

  let cx = n ? sx / n + 0.5 : w / 2;
  let cy = n ? sy / n + 0.5 : h / 2;
  let unit: number;

  if (ring) {
    let r = Math.sqrt(n / Math.PI);
    // Some photos already have a chip in the hole, and one blade has a wider opening.
    if (!n || Math.abs(r / w / ring.hole - 1) > 0.25) {
      r = ring.hole * w;
      cx = w / 2;
      cy = h / 2;
    }
    unit = r / ring.unit;
  } else {
    // The median reach over all directions skips the three prongs.
    const reach = Array.from({ length: 90 }, (_, a) => {
      const ux = Math.cos((a * Math.PI) / 45);
      const uy = Math.sin((a * Math.PI) / 45);
      let r = Math.hypot(w, h) / 2;
      for (; r > 0; r--) {
        const px = Math.floor(cx + ux * r);
        const py = Math.floor(cy + uy * r);
        if (px >= 0 && py >= 0 && px < w && py < h && solid(py * w + px)) break;
      }
      return r;
    }).sort((a, b) => a - b);
    unit = (reach[45] || w * 0.3) / CHIP_UNIT;
  }

  const fit: CxFit = { cx, cy, unit };
  fits.set(im, fit);
  return fit;
}
