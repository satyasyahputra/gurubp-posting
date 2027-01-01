import '@fontsource/archivo/400.css';
import '@fontsource/archivo/600.css';
import '@fontsource/archivo/700.css';
import '@fontsource/archivo/800.css';
import '@fontsource/tomorrow/900.css';

import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import { DEFAULT_LOGO_SRC, MASCOT_SRCS } from '../assets/brand';
import { usePartCatalog } from '../hooks/usePartCatalog';
import { usePersistedProject } from '../hooks/usePersistedProject';
import { usePosterCanvas } from '../hooks/usePosterCanvas';
import { defaultState } from '../state/defaults';
import { normalize } from '../state/normalize';
import { appReducer } from '../state/reducer';
import type { PartPickerTarget, ProjectState } from '../state/types';
import { THEMES, type ThemeRegistry } from '../theme/colors';
import {
  exportAllReportSlides,
  exportAnnouncePoster,
  exportProjectJson,
  exportReportSlide,
  exportThanksPoster,
  importProjectJson,
  type ExportPngCallback,
} from '../utils/export';
import { ImageLoader } from '../utils/imageLoader';
import { EditorSidebar } from './EditorSidebar';
import { PartPicker } from './PartPicker';
import { PosterStage, type MobileView } from './PosterStage';
import styles from './TournamentReport.module.css';

export interface TournamentReportProps {
  initialState?: Partial<ProjectState>;
  /** IndexedDB database key; defaults to 'gurubp-report'. Pass null to disable auto-save when host-managed. */
  storageKey?: string | null;
  /** Base URL for parts/ catalog (e.g. import.meta.env.BASE_URL or CDN URL). */
  assetBaseUrl?: string;
  /** Optional theme registry override or extension from the host app. */
  themes?: ThemeRegistry;
  defaultTheme?: string;
  onStateChange?: (state: ProjectState) => void;
  /** Override default <a download> when the host app handles uploads or saving. */
  onExportPng?: ExportPngCallback;
  className?: string;
}

const MOBILE_VIEWS: readonly (readonly [MobileView, string])[] = [
  ['edit', 'Edit'],
  ['split', 'Split'],
  ['preview', 'Preview'],
];

export function TournamentReport({
  initialState,
  storageKey = 'gurubp-report',
  assetBaseUrl = import.meta.env.BASE_URL,
  themes,
  defaultTheme = 'gurubp',
  onStateChange,
  onExportPng,
  className,
}: TournamentReportProps) {
  const mergedThemes = useMemo<ThemeRegistry>(
    () => (themes ? { ...THEMES, ...themes } : THEMES),
    [themes],
  );
  const resolvedDefaultTheme = Object.hasOwn(mergedThemes, defaultTheme) ? defaultTheme : 'gurubp';

  const [{ state, library }, dispatch] = useReducer(appReducer, undefined, () => {
    const base = defaultState(resolvedDefaultTheme);
    const merged = initialState ? normalize({ ...base, ...initialState }, mergedThemes, resolvedDefaultTheme) : base;
    return { state: merged, library: {} };
  });

  const loader = useMemo(() => new ImageLoader(), []);
  const { parts, partById } = usePartCatalog(assetBaseUrl);

  const handleHydrate = useCallback((nextState: ProjectState, nextLibrary: typeof library) => {
    dispatch({ type: 'load-project', state: nextState, library: nextLibrary });
  }, []);

  const persisted = usePersistedProject(
    storageKey,
    state,
    library,
    mergedThemes,
    resolvedDefaultTheme,
    handleHydrate,
  );

  const onStateChangeRef = useRef(onStateChange);
  onStateChangeRef.current = onStateChange;
  useEffect(() => {
    onStateChangeRef.current?.(state);
  }, [state]);

  const mainCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const thumbCanvasRefs = useRef<(HTMLCanvasElement | null)[]>([]);

  const renderContext = useMemo(
    () => ({
      state,
      library,
      partById,
      themes: mergedThemes,
      loader,
      assetBaseUrl,
    }),
    [state, library, partById, mergedThemes, loader, assetBaseUrl],
  );

  usePosterCanvas(mainCanvasRef, thumbCanvasRefs, renderContext);

  const [mobileView, setMobileView] = useState<MobileView>('split');
  const [activePicker, setActivePicker] = useState<PartPickerTarget | null>(null);

  const handleClosePicker = useCallback((refocus = true) => {
    setActivePicker((prev) => {
      if (refocus && prev?.anchor.isConnected) {
        prev.anchor.focus();
      }
      return null;
    });
  }, []);

  const handleOpenPicker = useCallback((ci: number, j: number, anchor: HTMLButtonElement) => {
    setActivePicker({ ci, j, anchor });
  }, []);

  const handlePickPart = useCallback(
    (value: string) => {
      if (!activePicker) return;
      const { ci, j, anchor } = activePicker;
      dispatch({ type: 'set-part', comboIndex: ci, slotIndex: j, value });
      setActivePicker(null);
      if (anchor.isConnected) anchor.focus();
    },
    [activePicker],
  );

  const handleDownloadOne = useCallback(() => {
    if (state.mode === 'announce') {
      void exportAnnouncePoster(renderContext, onExportPng);
    } else if (state.mode === 'thanks') {
      void exportThanksPoster(renderContext, onExportPng);
    } else {
      void exportReportSlide(state.current, renderContext, onExportPng);
    }
  }, [state.mode, state.current, renderContext, onExportPng]);

  const handleDownloadAll = useCallback(() => {
    void exportAllReportSlides(renderContext, onExportPng);
  }, [renderContext, onExportPng]);

  const handleSaveJson = useCallback(() => {
    exportProjectJson(state, library);
  }, [state, library]);

  const handleLoadJson = useCallback(
    async (file: File) => {
      const loaded = await importProjectJson(file, mergedThemes, resolvedDefaultTheme);
      if (loaded) {
        dispatch({ type: 'load-project', state: loaded.state, library: loaded.library });
      }
    },
    [mergedThemes, resolvedDefaultTheme],
  );

  const currentSlide = state.slides[state.current];
  const pickerRow = activePicker ? currentSlide?.combos[activePicker.ci] : undefined;

  return (
    <div className={`${styles.themeVars} ${styles.host}${className ? ` ${className}` : ''}`}>
      <div className={styles.app} data-mobile-view={mobileView}>
        <header className={styles.mobileTopBar}>
          <div className={styles.mobileBrand}>
            <img src={MASCOT_SRCS.face || DEFAULT_LOGO_SRC} alt="" />
            <div className={styles.mobileBrandText}>
              <span className={styles.mobileTitle}>Tournament Report</span>
              {persisted.text ? (
                <span
                  className={`${styles.statusPill} ${persisted.error ? styles.statusPillErr : ''}`}
                  role="status"
                >
                  {persisted.text}
                </span>
              ) : null}
            </div>
          </div>
          <button
            type="button"
            className={`${styles.btn} ${styles.primary} ${styles.mobileExportBtn}`}
            onClick={handleDownloadOne}
          >
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            Export
          </button>
        </header>

        <EditorSidebar
          state={state}
          library={library}
          parts={parts}
          partById={partById}
          themes={mergedThemes}
          assetBaseUrl={assetBaseUrl}
          statusText={persisted.text}
          statusError={persisted.error}
          dispatch={dispatch}
          activePicker={activePicker}
          onOpenPicker={handleOpenPicker}
          onClosePicker={handleClosePicker}
          onSaveJson={handleSaveJson}
          onLoadJson={(file) => void handleLoadJson(file)}
        />

        <PosterStage
          mode={state.mode}
          slides={state.slides}
          currentSlide={state.current}
          currentLayout={state.announce.layout}
          mobileView={mobileView}
          mainCanvasRef={mainCanvasRef}
          thumbCanvasRefs={thumbCanvasRefs}
          onUpdatePhoto={(patch) => dispatch({ type: 'update-slide', patch })}
          onResetPhoto={() => dispatch({ type: 'reset-photo' })}
          onSelectSlide={(index) => dispatch({ type: 'select-slide', index })}
          onSelectLayout={(layout) => dispatch({ type: 'set-announce', patch: { layout } })}
          onDownloadOne={handleDownloadOne}
          onDownloadAll={handleDownloadAll}
        />

        <nav className={styles.mobileNav} aria-label="Workspace view">
          <div className={styles.mobileSegmented} role="group" aria-label="Switch mobile view">
            {MOBILE_VIEWS.map(([view, label]) => (
              <button
                key={view}
                type="button"
                className={styles.mobileNavBtn}
                aria-pressed={mobileView === view}
                onClick={() => setMobileView(view)}
              >
                {view === 'edit' ? (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <line x1="4" y1="21" x2="4" y2="14" />
                    <line x1="4" y1="10" x2="4" y2="3" />
                    <line x1="12" y1="21" x2="12" y2="12" />
                    <line x1="12" y1="8" x2="12" y2="3" />
                    <line x1="20" y1="21" x2="20" y2="16" />
                    <line x1="20" y1="12" x2="20" y2="3" />
                    <line x1="2" y1="14" x2="6" y2="14" />
                    <line x1="10" y1="8" x2="14" y2="8" />
                    <line x1="18" y1="16" x2="22" y2="16" />
                  </svg>
                ) : view === 'split' ? (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <rect x="3" y="3" width="18" height="18" rx="2" />
                    <line x1="3" y1="11" x2="21" y2="11" />
                  </svg>
                ) : (
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                )}
                <span>{label}</span>
              </button>
            ))}
          </div>
        </nav>
      </div>
      {activePicker && pickerRow ? (
        <PartPicker
          target={activePicker}
          row={pickerRow}
          parts={parts}
          partById={partById}
          library={library}
          assetBaseUrl={assetBaseUrl}
          onSelect={handlePickPart}
          onClose={handleClosePicker}
        />
      ) : null}
    </div>
  );
}
