import '@fontsource/archivo/400.css';
import '@fontsource/archivo/600.css';
import '@fontsource/archivo/700.css';
import '@fontsource/archivo/800.css';
import '@fontsource/tomorrow/900.css';

import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from 'react';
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
import { PosterStage } from './PosterStage';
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
      <div className={styles.app}>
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
          mainCanvasRef={mainCanvasRef}
          thumbCanvasRefs={thumbCanvasRefs}
          onUpdatePhoto={(patch) => dispatch({ type: 'update-slide', patch })}
          onSelectSlide={(index) => dispatch({ type: 'select-slide', index })}
          onSelectLayout={(layout) => dispatch({ type: 'set-announce', patch: { layout } })}
          onDownloadOne={handleDownloadOne}
          onDownloadAll={handleDownloadAll}
        />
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
