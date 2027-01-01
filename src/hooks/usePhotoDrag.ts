import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject } from 'react';
import { W } from '../canvas/shared';
import type { Slide } from '../state/types';

export function usePhotoDrag(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  active: boolean,
  slide: Slide | undefined,
  onChange: (patch: Partial<Pick<Slide, 'photoX' | 'photoY' | 'photoScale'>>) => void,
) {
  const [dragging, setDragging] = useState(false);
  const dragRef = useRef<{ x: number; y: number; px: number; py: number; k: number } | null>(null);
  const slideRef = useRef(slide);
  slideRef.current = slide;
  const activeRef = useRef(active);
  activeRef.current = active;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const onPointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const s = slideRef.current;
    const canvas = canvasRef.current;
    if (!activeRef.current || !s?.photo || !canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (!rect.width) return;
    dragRef.current = {
      x: e.clientX,
      y: e.clientY,
      px: s.photoX,
      py: s.photoY,
      k: W / rect.width,
    };
    canvas.setPointerCapture(e.pointerId);
    setDragging(true);
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    onChangeRef.current({
      photoX: Math.round(drag.px + (e.clientX - drag.x) * drag.k),
      photoY: Math.round(drag.py + (e.clientY - drag.y) * drag.k),
    });
  };

  const endDrag = () => {
    dragRef.current = null;
    setDragging(false);
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // React's synthetic onWheel is passive; attach a native non-passive listener so preventDefault blocks page scrolling.
    const handleWheel = (e: WheelEvent) => {
      const s = slideRef.current;
      if (!activeRef.current || !s?.photo) return;
      e.preventDefault();
      const nextScale = Math.min(3, Math.max(0.3, s.photoScale * (e.deltaY < 0 ? 1.04 : 1 / 1.04)));
      onChangeRef.current({ photoScale: nextScale });
    };
    canvas.addEventListener('wheel', handleWheel, { passive: false });
    return () => canvas.removeEventListener('wheel', handleWheel);
  }, [canvasRef]);

  return {
    dragging,
    pointerHandlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: endDrag,
      onPointerCancel: endDrag,
    },
  };
}
