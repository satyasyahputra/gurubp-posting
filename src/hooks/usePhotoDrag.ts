import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type RefObject } from 'react';
import { W } from '../canvas/shared';
import type { Slide } from '../state/types';

interface Point {
  x: number;
  y: number;
}

type Gesture =
  | { kind: 'drag'; startX: number; startY: number; baseX: number; baseY: number; k: number }
  | {
      kind: 'pinch';
      startDist: number;
      startMidX: number;
      startMidY: number;
      baseX: number;
      baseY: number;
      baseScale: number;
      k: number;
    };

const clampScale = (value: number) => Math.min(3, Math.max(0.3, value));

function pinchMetrics(a: Point, b: Point) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return {
    dist: Math.max(10, Math.hypot(dx, dy)),
    midX: (a.x + b.x) / 2,
    midY: (a.y + b.y) / 2,
  };
}

export function usePhotoDrag(
  canvasRef: RefObject<HTMLCanvasElement | null>,
  active: boolean,
  slide: Slide | undefined,
  onChange: (patch: Partial<Pick<Slide, 'photoX' | 'photoY' | 'photoScale'>>) => void,
) {
  const [dragging, setDragging] = useState(false);
  const pointersRef = useRef<Map<number, Point>>(new Map());
  const gestureRef = useRef<Gesture | null>(null);
  const slideRef = useRef(slide);
  slideRef.current = slide;
  const activeRef = useRef(active);
  activeRef.current = active;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const canInteract = active && Boolean(slide?.photo);

  const beginGestureFromPointers = (canvas: HTMLCanvasElement, s: Slide) => {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width) return;
    const k = W / rect.width;
    const pts = [...pointersRef.current.values()];
    if (pts.length >= 2) {
      const { dist, midX, midY } = pinchMetrics(pts[0], pts[1]);
      gestureRef.current = {
        kind: 'pinch',
        startDist: dist,
        startMidX: midX,
        startMidY: midY,
        baseX: s.photoX,
        baseY: s.photoY,
        baseScale: s.photoScale,
        k,
      };
    } else if (pts.length === 1) {
      gestureRef.current = {
        kind: 'drag',
        startX: pts[0].x,
        startY: pts[0].y,
        baseX: s.photoX,
        baseY: s.photoY,
        k,
      };
    } else {
      gestureRef.current = null;
    }
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    const s = slideRef.current;
    const canvas = canvasRef.current;
    if (!activeRef.current || !s?.photo || !canvas) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic pointers that cannot be captured
    }
    beginGestureFromPointers(canvas, s);
    setDragging(true);
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const gesture = gestureRef.current;
    if (!gesture) return;

    const pts = [...pointersRef.current.values()];
    if (gesture.kind === 'pinch' && pts.length >= 2) {
      const { dist, midX, midY } = pinchMetrics(pts[0], pts[1]);
      onChangeRef.current({
        photoX: Math.round(gesture.baseX + (midX - gesture.startMidX) * gesture.k),
        photoY: Math.round(gesture.baseY + (midY - gesture.startMidY) * gesture.k),
        photoScale: clampScale(gesture.baseScale * (dist / gesture.startDist)),
      });
    } else if (gesture.kind === 'drag' && pts.length >= 1) {
      const pt = pts[0];
      onChangeRef.current({
        photoX: Math.round(gesture.baseX + (pt.x - gesture.startX) * gesture.k),
        photoY: Math.round(gesture.baseY + (pt.y - gesture.startY) * gesture.k),
      });
    }
  };

  const endPointer = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (!pointersRef.current.has(e.pointerId)) return;
    pointersRef.current.delete(e.pointerId);
    const canvas = canvasRef.current;
    const s = slideRef.current;
    if (pointersRef.current.size > 0 && canvas && s && activeRef.current && s.photo) {
      // Rebase cleanly onto remaining pointer(s) so lifting one finger never causes a jump.
      beginGestureFromPointers(canvas, s);
    } else {
      pointersRef.current.clear();
      gestureRef.current = null;
      setDragging(false);
    }
  };

  useEffect(() => {
    if (!canInteract) {
      pointersRef.current.clear();
      gestureRef.current = null;
      setDragging(false);
    }
  }, [canInteract]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    // React's synthetic onWheel is passive; attach a native non-passive listener so preventDefault blocks page scrolling.
    const handleWheel = (e: WheelEvent) => {
      const s = slideRef.current;
      if (!activeRef.current || !s?.photo) return;
      e.preventDefault();
      const nextScale = clampScale(s.photoScale * (e.deltaY < 0 ? 1.04 : 1 / 1.04));
      onChangeRef.current({ photoScale: nextScale });
    };
    canvas.addEventListener('wheel', handleWheel, { passive: false });
    return () => canvas.removeEventListener('wheel', handleWheel);
  }, [canvasRef]);

  return {
    dragging,
    canInteract,
    pointerHandlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp: endPointer,
      onPointerCancel: endPointer,
      onLostPointerCapture: endPointer,
    },
  };
}
