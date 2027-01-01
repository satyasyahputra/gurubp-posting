import type { RefObject } from 'react';
import { H, W } from '../canvas/shared';
import { usePhotoDrag } from '../hooks/usePhotoDrag';
import type { PosterMode, Slide } from '../state/types';
import { ThumbnailStrip } from './ThumbnailStrip';
import styles from './TournamentReport.module.css';

interface PosterStageProps {
  mode: PosterMode;
  slides: Slide[];
  currentSlide: number;
  currentLayout: number;
  mainCanvasRef: RefObject<HTMLCanvasElement | null>;
  thumbCanvasRefs: RefObject<(HTMLCanvasElement | null)[]>;
  onUpdatePhoto: (patch: Partial<Pick<Slide, 'photoX' | 'photoY' | 'photoScale'>>) => void;
  onSelectSlide: (index: number) => void;
  onSelectLayout: (index: number) => void;
  onDownloadOne: () => void;
  onDownloadAll: () => void;
}

export function PosterStage({
  mode,
  slides,
  currentSlide,
  currentLayout,
  mainCanvasRef,
  thumbCanvasRefs,
  onUpdatePhoto,
  onSelectSlide,
  onSelectLayout,
  onDownloadOne,
  onDownloadAll,
}: PosterStageProps) {
  const activeSlide = slides[currentSlide];
  const { dragging, pointerHandlers } = usePhotoDrag(
    mainCanvasRef,
    mode === 'report',
    activeSlide,
    onUpdatePhoto,
  );

  const dlLabel =
    mode === 'announce'
      ? 'Download announcement'
      : mode === 'thanks'
        ? 'Download halaman sponsor'
        : 'Download slide ini';

  return (
    <main className={styles.main}>
      <div className={styles.toolbar}>
        <button
          type="button"
          className={`${styles.btn} ${styles.toolbarBtn} ${styles.primary}`}
          onClick={onDownloadOne}
        >
          {dlLabel}
        </button>
        {mode === 'report' ? (
          <button
            type="button"
            className={`${styles.btn} ${styles.toolbarBtn}`}
            onClick={onDownloadAll}
          >
            Download semua
          </button>
        ) : null}
      </div>
      <div className={styles.stage}>
        <canvas
          ref={mainCanvasRef}
          className={`${styles.mainCanvas} ${dragging ? styles.dragging : ''}`}
          width={W}
          height={H}
          aria-label="Preview slide"
          {...pointerHandlers}
        />
      </div>
      {mode === 'report' ? (
        <p className={styles.hint}>Geser foto pemain langsung di preview, scroll untuk zoom.</p>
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
