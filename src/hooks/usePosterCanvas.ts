import { useEffect, useRef, type RefObject } from 'react';
import { renderAnnounce, type RenderContext } from '../canvas/renderAnnounce';
import { renderReport } from '../canvas/renderReport';
import { renderThanks } from '../canvas/renderThanks';
import { H, W } from '../canvas/shared';
import { ensurePosterFonts } from '../utils/imageLoader';

export function usePosterCanvas(
  mainCanvasRef: RefObject<HTMLCanvasElement | null>,
  thumbCanvasRefs: RefObject<(HTMLCanvasElement | null)[]>,
  rc: RenderContext,
): void {
  const rcRef = useRef(rc);
  rcRef.current = rc;

  const workCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const rafRef = useRef<number>(0);
  const thumbTimerRef = useRef<number>(0);

  const scheduleRef = useRef<() => void>(() => undefined);

  scheduleRef.current = () => {
    if (!rafRef.current) {
      rafRef.current = requestAnimationFrame(() => {
        rafRef.current = 0;
        const canvas = mainCanvasRef.current;
        const ctx = canvas?.getContext('2d');
        if (!ctx) return;
        const current = rcRef.current;
        const mode = current.state.mode;
        if (mode === 'announce') {
          renderAnnounce(ctx, current);
        } else if (mode === 'thanks') {
          renderThanks(ctx, current, { hints: true });
        } else {
          const slide = current.state.slides[current.state.current];
          if (slide) renderReport(ctx, slide, current, { hints: true });
        }
      });
    }

    window.clearTimeout(thumbTimerRef.current);
    const mode = rcRef.current.state.mode;
    if (mode === 'thanks') return;

    thumbTimerRef.current = window.setTimeout(() => {
      const current = rcRef.current;
      if (current.state.mode === 'thanks') return;
      if (!workCanvasRef.current) {
        const c = document.createElement('canvas');
        c.width = W;
        c.height = H;
        workCanvasRef.current = c;
      }
      const wctx = workCanvasRef.current.getContext('2d');
      if (!wctx) return;

      const list = thumbCanvasRefs.current;
      list.forEach((canvas, i) => {
        if (!canvas) return;
        if (current.state.mode === 'announce') {
          renderAnnounce(wctx, current, i);
        } else {
          const slide = current.state.slides[i];
          if (!slide) return;
          renderReport(wctx, slide, current, { hints: true });
        }
        const tctx = canvas.getContext('2d');
        if (tctx) {
          tctx.clearRect(0, 0, canvas.width, canvas.height);
          tctx.drawImage(workCanvasRef.current!, 0, 0, canvas.width, canvas.height);
        }
      });
    }, 250);
  };

  useEffect(() => {
    const unsubscribe = rc.loader.subscribe(() => scheduleRef.current());
    void ensurePosterFonts().then(() => scheduleRef.current());
    return () => {
      unsubscribe();
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
      window.clearTimeout(thumbTimerRef.current);
    };
  }, [rc.loader]);

  useEffect(() => {
    scheduleRef.current();
  });
}
