import type { RefObject } from 'react';
import { ANNOUNCE_LAYOUTS } from '../canvas/renderAnnounce';
import { H, W } from '../canvas/shared';
import { usePhotoDrag } from '../hooks/usePhotoDrag';
import type { PosterMode, Slide } from '../state/types';
import { ThumbnailStrip } from './ThumbnailStrip';
import { getAnnounceLayoutLabel } from './uiLabels';
import styles from './TournamentReport.module.css';

export type MobileView = 'split' | 'edit' | 'preview';

interface PosterStageProps {
  mode: PosterMode;
  slides: Slide[];
  currentSlide: number;
  currentLayout: number;
  mobileView: MobileView;
  mainCanvasRef: RefObject<HTMLCanvasElement | null>;
  thumbCanvasRefs: RefObject<(HTMLCanvasElement | null)[]>;
  onUpdatePhoto: (patch: Partial<Pick<Slide, 'photoX' | 'photoY' | 'photoScale'>>) => void;
  onResetPhoto: () => void;
  onSelectSlide: (index: number) => void;
  onSelectLayout: (index: number) => void;
  onDownloadOne: () => void;
  onDownloadAll: () => void;
}

const clampScale = (value: number) => Math.min(3, Math.max(0.3, value));

export function PosterStage({
  mode,
  slides,
  currentSlide,
  currentLayout,
  mainCanvasRef,
  thumbCanvasRefs,
  onUpdatePhoto,
  onResetPhoto,
  onSelectSlide,
  onSelectLayout,
  onDownloadOne,
  onDownloadAll,
}: PosterStageProps) {
  const activeSlide = slides[currentSlide];
  const { dragging, canInteract, pointerHandlers } = usePhotoDrag(
    mainCanvasRef,
    mode === 'report',
    activeSlide,
    onUpdatePhoto,
  );

  const dlLabel =
    mode === 'announce'
      ? 'Download announcement'
      : mode === 'thanks'
        ? 'Download sponsor page'
        : 'Download slide';

  const hasPhoto = mode === 'report' && Boolean(activeSlide?.photo);
  const photoScale = activeSlide?.photoScale ?? 1;

  const isReport = mode === 'report';
  const isAnnounce = mode === 'announce';
  const itemCount = isReport ? slides.length : isAnnounce ? ANNOUNCE_LAYOUTS.length : 0;
  const itemIndex = isReport ? currentSlide : currentLayout;
  const itemLabel = isReport
    ? activeSlide?.place || `Slide ${currentSlide + 1}`
    : isAnnounce
      ? getAnnounceLayoutLabel(
          ANNOUNCE_LAYOUTS[currentLayout]?.id ?? '',
          ANNOUNCE_LAYOUTS[currentLayout]?.label ?? `Layout ${currentLayout + 1}`,
        )
      : '';

  const stepItem = (delta: -1 | 1) => {
    const next = Math.max(0, Math.min(itemCount - 1, itemIndex + delta));
    if (isReport) onSelectSlide(next);
    else if (isAnnounce) onSelectLayout(next);
  };

  return (
    <main className={styles.main}>
      <div className={styles.toolbar}>
        <button
          type="button"
          className={`${styles.btn} ${styles.primary}`}
          onClick={onDownloadOne}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="7 10 12 15 17 10" />
            <line x1="12" y1="15" x2="12" y2="3" />
          </svg>
          {dlLabel}
        </button>
        {isReport ? (
          <button
            type="button"
            className={`${styles.btn} ${styles.toolbarBtn}`}
            onClick={onDownloadAll}
          >
            Download all
          </button>
        ) : null}
      </div>

      <div className={styles.stageWrap}>
        <div className={styles.stage}>
          <canvas
            ref={mainCanvasRef}
            className={`${styles.mainCanvas} ${canInteract ? styles.interactiveCanvas : styles.staticCanvas} ${dragging ? styles.dragging : ''}`}
            width={W}
            height={H}
            aria-label="Poster preview"
            {...pointerHandlers}
          />
        </div>

        {itemCount > 1 ? (
          <div className={styles.mobileStepper}>
            <button
              type="button"
              className={styles.stepperBtn}
              aria-label={isReport ? 'Previous slide' : 'Previous layout'}
              disabled={itemIndex === 0}
              onClick={() => stepItem(-1)}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polyline points="15 18 9 12 15 6" />
              </svg>
            </button>
            <span className={styles.stepperLabel}>
              <strong>
                {itemIndex + 1} / {itemCount}
              </strong>{' '}
              · {itemLabel}
            </span>
            <button
              type="button"
              className={styles.stepperBtn}
              aria-label={isReport ? 'Next slide' : 'Next layout'}
              disabled={itemIndex === itemCount - 1}
              onClick={() => stepItem(1)}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
          </div>
        ) : null}
      </div>

      {hasPhoto ? (
        <div className={styles.zoomBar} role="group" aria-label="Photo zoom controls">
          <button
            type="button"
            className={styles.zoomBtn}
            aria-label="Zoom out photo"
            disabled={photoScale <= 0.305}
            onClick={() => onUpdatePhoto({ photoScale: clampScale(photoScale / 1.1) })}
          >
            −
          </button>
          <button
            type="button"
            className={styles.zoomResetBtn}
            aria-label="Reset photo position and zoom"
            onClick={onResetPhoto}
          >
            {Math.round(photoScale * 100)}% · Reset
          </button>
          <button
            type="button"
            className={styles.zoomBtn}
            aria-label="Zoom in photo"
            disabled={photoScale >= 2.995}
            onClick={() => onUpdatePhoto({ photoScale: clampScale(photoScale * 1.1) })}
          >
            +
          </button>
        </div>
      ) : null}

      {isReport ? (
        <p className={styles.hint}>
          {hasPhoto
            ? 'Drag to reposition · Scroll or pinch to zoom'
            : 'Upload a player photo in the editor to reposition and zoom.'}
        </p>
      ) : null}

      <ThumbnailStrip
        mode={mode}
        slides={slides}
        currentSlide={currentSlide}
        currentLayout={currentLayout}
        thumbCanvasRefs={thumbCanvasRefs}
        onSelectSlide={onSelectSlide}
        onSelectLayout={onSelectLayout}
      />
    </main>
  );
}
