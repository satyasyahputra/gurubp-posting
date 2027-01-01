import type { RefObject } from 'react';
import { ANNOUNCE_LAYOUTS } from '../canvas/renderAnnounce';
import type { PosterMode, Slide } from '../state/types';
import { getAnnounceLayoutLabel } from './uiLabels';
import styles from './TournamentReport.module.css';

interface ThumbnailStripProps {
  mode: PosterMode;
  slides: Slide[];
  currentSlide: number;
  currentLayout: number;
  thumbCanvasRefs: RefObject<(HTMLCanvasElement | null)[]>;
  onSelectSlide: (index: number) => void;
  onSelectLayout: (index: number) => void;
}

export function ThumbnailStrip({
  mode,
  slides,
  currentSlide,
  currentLayout,
  thumbCanvasRefs,
  onSelectSlide,
  onSelectLayout,
}: ThumbnailStripProps) {
  if (mode === 'thanks') return null;

  if (mode === 'announce') {
    return (
      <div
        className={styles.strip}
        role="region"
        tabIndex={0}
        aria-label="Announcement layouts"
      >
        {ANNOUNCE_LAYOUTS.map((layout, i) => (
          <button
            key={layout.id}
            type="button"
            className={styles.stripBtn}
            aria-pressed={i === currentLayout}
            onClick={() => onSelectLayout(i)}
          >
            <canvas
              ref={(el) => {
                thumbCanvasRefs.current[i] = el;
              }}
              width={192}
              height={240}
            />
            <span>
              {i + 1}. {getAnnounceLayoutLabel(layout.id, layout.label)}
            </span>
          </button>
        ))}
      </div>
    );
  }

  return (
    <div
      className={styles.strip}
      role="region"
      tabIndex={0}
      aria-label="Poster slides"
    >
      {slides.map((s, i) => (
        <button
          key={s.id}
          type="button"
          className={styles.stripBtn}
          aria-current={i === currentSlide}
          aria-label={`Slide ${i + 1}: ${s.place} ${s.name}`}
          onClick={() => onSelectSlide(i)}
        >
          <canvas
            ref={(el) => {
              thumbCanvasRefs.current[i] = el;
            }}
            width={192}
            height={240}
          />
          <span>
            {i + 1}. {s.name || s.place}
          </span>
        </button>
      ))}
    </div>
  );
}
