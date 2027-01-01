import { useEffect, useRef, type ChangeEvent, type Dispatch } from 'react';
import {
  DEFAULT_LOGO_SRC,
  MASCOT_OPTIONS,
  MASCOT_SRCS,
  isBuiltinSponsorId,
  type MascotId,
} from '../assets/brand';
import {
  COMBO_TYPES,
  MAX_COMBOS,
  bhId,
  comboType,
  kindLabel,
  slotKind,
} from '../state/defaults';
import type { AppAction } from '../state/reducer';
import type {
  CustomLibrary,
  PartMeta,
  PartPickerTarget,
  PosterMode,
  ProjectState,
} from '../state/types';
import { RANKS, getRankTuple, type ThemeRegistry } from '../theme/colors';
import { readImage, resolvePartLabel, resolvePartSrc, resolveSponsorSrc } from '../utils/imageLoader';
import { ThemeSwatch } from './ThemeSwatch';
import { MASCOT_LABELS, RANK_LABELS, getThemeLabel } from './uiLabels';
import styles from './TournamentReport.module.css';

interface EditorSidebarProps {
  state: ProjectState;
  library: CustomLibrary;
  parts: PartMeta[];
  partById: Map<string, PartMeta>;
  themes: ThemeRegistry;
  assetBaseUrl: string;
  statusText: string;
  statusError: boolean;
  dispatch: Dispatch<AppAction>;
  activePicker: PartPickerTarget | null;
  onOpenPicker: (ci: number, j: number, anchor: HTMLButtonElement) => void;
  onClosePicker: (refocus?: boolean) => void;
  onSaveJson: () => void;
  onLoadJson: (file: File) => void;
}

export function EditorSidebar({
  state,
  library,
  parts,
  partById,
  themes,
  assetBaseUrl,
  statusText,
  statusError,
  dispatch,
  activePicker,
  onOpenPicker,
  onClosePicker,
  onSaveJson,
  onLoadJson,
}: EditorSidebarProps) {
  const asideRef = useRef<HTMLElement | null>(null);
  const focusSponsorIdxRef = useRef<number | null>(null);
  const sponsorNameRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (focusSponsorIdxRef.current !== null) {
      const idx = focusSponsorIdxRef.current;
      focusSponsorIdxRef.current = null;
      sponsorNameRefs.current[idx]?.focus();
    }
  }, [state.sponsors.length]);

  const slide = state.slides[state.current];
  const slideIdx = state.current;
  const slideCount = state.slides.length;
  const logoPreviewUrl = state.logo ? (state.logo === 'default' ? DEFAULT_LOGO_SRC : state.logo) : '';

  const handleFile = async (
    e: ChangeEvent<HTMLInputElement>,
    kind: 'json' | 'photo' | 'logo' | 'sponsor' | 'lib',
  ) => {
    const files = e.target.files ? [...e.target.files] : [];
    e.target.value = '';
    if (!files.length) return;
    try {
      if (kind === 'json') {
        onLoadJson(files[0]);
      } else if (kind === 'photo') {
        const photo = await readImage(files[0], 1600);
        dispatch({ type: 'update-slide', patch: { photo } });
      } else if (kind === 'logo') {
        const logo = await readImage(files[0], 600);
        dispatch({ type: 'set-logo', logo });
      } else if (kind === 'sponsor') {
        const firstIdx = state.sponsors.length;
        const items = [];
        for (const f of files) {
          items.push({ src: await readImage(f, 500), name: '', on: true });
        }
        focusSponsorIdxRef.current = firstIdx;
        dispatch({ type: 'add-sponsors', items });
      } else if (kind === 'lib') {
        const items = [];
        for (const f of files) {
          const name = f.name.replace(/\.[^.]+$/, '').trim();
          items.push({ name, src: await readImage(f, 500) });
        }
        dispatch({ type: 'add-library-parts', items });
      }
    } catch (err) {
      alert(err instanceof Error ? err.message : String(err));
    }
  };

  const renderPosterStyle = (
    prefix: string,
    color: number,
    mascot: MascotId,
    onColor: (c: number) => void,
    onMascot: (m: MascotId) => void,
  ) => (
    <>
      <span className={styles.lbl} id={`${prefix}ColorLbl`}>
        Poster palette
      </span>
      <div className={styles.sets} role="group" aria-labelledby={`${prefix}ColorLbl`}>
        {RANKS.map((_, k) => (
          <button
            key={k}
            type="button"
            className={`${styles.btn} ${styles.swatchBtn}`}
            aria-pressed={color === k}
            onClick={() => onColor(k)}
          >
            <ThemeSwatch sets={[getRankTuple(themes, state.style.theme, k)]} />
            <span>Color {k + 1}</span>
          </button>
        ))}
      </div>
      <span className={styles.lbl} id={`${prefix}MascotLbl`}>
        Mascot
      </span>
      <div className={`${styles.mascots} ${styles.mascotsNoMargin}`} role="group" aria-labelledby={`${prefix}MascotLbl`}>
        {MASCOT_OPTIONS.map(([id]) => (
          <button
            key={id}
            type="button"
            className={`${styles.btn} ${styles.mascotBtn}`}
            aria-pressed={mascot === id}
            onClick={() => onMascot(id)}
          >
            <img src={MASCOT_SRCS[id]} alt="" />
            <span>{MASCOT_LABELS[id]}</span>
          </button>
        ))}
      </div>
    </>
  );

  const sortedLib = Object.entries(library).sort((a, b) => a[1].name.localeCompare(b[1].name));
  const modes: readonly (readonly [PosterMode, string])[] = [
    ['announce', 'Announcement'],
    ['report', 'Winner report'],
    ['thanks', 'Sponsor thanks'],
  ];

  return (
    <aside ref={asideRef} className={styles.aside}>
      <header className={styles.brand}>
        <img src={MASCOT_SRCS.face || DEFAULT_LOGO_SRC} alt="" />
        <div className={styles.brandCopy}>
          <div className={styles.brandRow}>
            <h1 className={styles.title}>Tournament Report</h1>
            {statusText ? (
              <span
                className={`${styles.statusPill} ${statusError ? styles.statusPillErr : ''}`}
                role="status"
              >
                {statusText}
              </span>
            ) : null}
          </div>
          <p className={styles.sub}>1080×1350 PNG, autosaved in this browser.</p>
        </div>
      </header>

      <div className={styles.sidebarBody}>
        <section className={styles.card}>
          <h2 className={styles.heading} id="gbp-mode-lbl">
            Poster type
          </h2>
          <div className={`${styles.segmented} ${styles.modes}`} role="group" aria-labelledby="gbp-mode-lbl">
            {modes.map(([m, label]) => (
              <button
                key={m}
                type="button"
                className={styles.segBtn}
                aria-pressed={state.mode === m}
                onClick={() => {
                  onClosePicker(false);
                  dispatch({ type: 'set-mode', mode: m });
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </section>

        <section className={styles.card}>
          <h2 className={styles.heading}>Project</h2>
          <div className={styles.row}>
            {state.mode === 'report' ? (
              <button
                type="button"
                className={styles.btn}
                onClick={() => {
                  if (
                    window.confirm(
                      'Start a new gathering? Names, photos, and combos on all slides will be cleared. Announcement, sponsor page, logo, sponsors, style, and custom parts will be kept.',
                    )
                  ) {
                    dispatch({ type: 'new-gathering' });
                  }
                }}
              >
                New gathering
              </button>
            ) : null}
            <button type="button" className={styles.btn} onClick={onSaveJson}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z" />
                <polyline points="17 21 17 13 7 13 7 21" />
                <polyline points="7 3 7 8 15 8" />
              </svg>
              Save project
            </button>
            <label className={styles.btnLabel}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="17 8 12 3 7 8" />
                <line x1="12" y1="3" x2="12" y2="15" />
              </svg>
              Open project
              <input
                type="file"
                className={styles.fileInput}
                accept="application/json,.json"
                onChange={(e) => void handleFile(e, 'json')}
              />
            </label>
          </div>
        </section>

        {state.mode === 'announce' ? (
          <section className={styles.card}>
            <h2 className={styles.heading}>Announcement details</h2>
            <label className={styles.field}>
              <span>Title (press Enter to break lines manually)</span>
              <textarea
                className={styles.input}
                rows={2}
                value={state.announce.title}
                onChange={(e) => dispatch({ type: 'set-announce', patch: { title: e.target.value } })}
              />
            </label>
            <div className={styles.grid2}>
              <label className={styles.field}>
                <span>Date</span>
                <input
                  type="date"
                  className={styles.input}
                  value={state.announce.date}
                  onChange={(e) => dispatch({ type: 'set-announce', patch: { date: e.target.value } })}
                />
              </label>
              <label className={styles.field}>
                <span>Top label</span>
                <input
                  className={styles.input}
                  value={state.announce.label}
                  onChange={(e) => dispatch({ type: 'set-announce', patch: { label: e.target.value } })}
                />
              </label>
              <label className={styles.field}>
                <span>Start time</span>
                <input
                  className={styles.input}
                  value={state.announce.time}
                  onChange={(e) => dispatch({ type: 'set-announce', patch: { time: e.target.value } })}
                />
              </label>
              <label className={styles.field}>
                <span>Time note</span>
                <input
                  className={styles.input}
                  value={state.announce.timeNote}
                  onChange={(e) => dispatch({ type: 'set-announce', patch: { timeNote: e.target.value } })}
                />
              </label>
              <label className={styles.field}>
                <span>Venue</span>
                <input
                  className={styles.input}
                  value={state.announce.venue}
                  onChange={(e) => dispatch({ type: 'set-announce', patch: { venue: e.target.value } })}
                />
              </label>
              <label className={styles.field}>
                <span>Address (optional)</span>
                <input
                  className={styles.input}
                  placeholder="e.g. Jl. ..., Purwokerto"
                  value={state.announce.address}
                  onChange={(e) => dispatch({ type: 'set-announce', patch: { address: e.target.value } })}
                />
              </label>
              <label className={styles.field}>
                <span>Entry fee (optional)</span>
                <input
                  className={styles.input}
                  placeholder="e.g. 25k"
                  value={state.announce.fee}
                  onChange={(e) => dispatch({ type: 'set-announce', patch: { fee: e.target.value } })}
                />
              </label>
              <label className={styles.field}>
                <span>Fee note</span>
                <input
                  className={styles.input}
                  placeholder="e.g. pay at venue"
                  value={state.announce.feeNote}
                  onChange={(e) => dispatch({ type: 'set-announce', patch: { feeNote: e.target.value } })}
                />
              </label>
              <label className={styles.field}>
                <span>Highlight (optional)</span>
                <input
                  className={styles.input}
                  placeholder="e.g. Prizes for top 8"
                  value={state.announce.highlight}
                  onChange={(e) => dispatch({ type: 'set-announce', patch: { highlight: e.target.value } })}
                />
              </label>
              <label className={styles.field}>
                <span>Footer text</span>
                <input
                  className={styles.input}
                  value={state.announce.footer}
                  onChange={(e) => dispatch({ type: 'set-announce', patch: { footer: e.target.value } })}
                />
              </label>
            </div>
            <div className={styles.divider} />
            {renderPosterStyle(
              'gbp-a',
              state.announce.color,
              state.announce.mascot,
              (color) => dispatch({ type: 'set-announce', patch: { color } }),
              (mascot) => dispatch({ type: 'set-announce', patch: { mascot } }),
            )}
          </section>
        ) : null}

        {state.mode === 'thanks' ? (
          <section className={styles.card}>
            <h2 className={styles.heading}>Sponsor page</h2>
            {renderPosterStyle(
              'gbp-t',
              state.thanks.color,
              state.thanks.mascot,
              (color) => dispatch({ type: 'set-thanks', patch: { color } }),
              (mascot) => dispatch({ type: 'set-thanks', patch: { mascot } }),
            )}
          </section>
        ) : null}

        {state.mode === 'report' ? (
          <section className={styles.card}>
            <h2 className={styles.heading}>Event</h2>
            <label className={styles.field}>
              <span>Event name</span>
              <input
                className={styles.input}
                value={state.event.name}
                onChange={(e) => dispatch({ type: 'set-event', patch: { name: e.target.value } })}
              />
            </label>
            <div className={styles.grid2}>
              <label className={styles.field}>
                <span>Date</span>
                <input
                  className={styles.input}
                  value={state.event.date}
                  onChange={(e) => dispatch({ type: 'set-event', patch: { date: e.target.value } })}
                />
              </label>
              <label className={styles.field}>
                <span>Combo panel title</span>
                <textarea
                  className={styles.input}
                  rows={2}
                  value={state.event.corner}
                  onChange={(e) => dispatch({ type: 'set-event', patch: { corner: e.target.value } })}
                />
              </label>
            </div>
          </section>
        ) : null}

        <section className={styles.card}>
          <h2 className={styles.heading} id="gbp-theme-lbl">
            Color theme
          </h2>
          <div className={`${styles.sets} ${styles.themes}`} role="group" aria-labelledby="gbp-theme-lbl">
            {Object.entries(themes).map(([id, [rawName, ...sets]]) => (
              <button
                key={id}
                type="button"
                className={`${styles.btn} ${styles.swatchBtn}`}
                aria-pressed={id === state.style.theme}
                onClick={() => dispatch({ type: 'set-style', patch: { theme: id } })}
              >
                <ThemeSwatch sets={sets} />
                <span>{getThemeLabel(id, rawName)}</span>
              </button>
            ))}
          </div>
        </section>

        {state.mode === 'report' && slide ? (
          <section className={styles.card}>
            <div className={styles.cardHead}>
              <h2 className={styles.heading}>Slide</h2>
              <span className={styles.countBadge}>
                {slideIdx + 1} / {slideCount}
              </span>
            </div>
            <div className={styles.slideTabs}>
              {state.slides.map((s, i) => (
                <button
                  key={s.id}
                  type="button"
                  className={styles.tabPill}
                  aria-pressed={i === slideIdx}
                  onClick={() => {
                    onClosePicker(false);
                    dispatch({ type: 'select-slide', index: i });
                  }}
                >
                  {s.place || `Slide ${i + 1}`}
                </button>
              ))}
              <button
                type="button"
                className={`${styles.tabPill} ${styles.tabPillAdd}`}
                onClick={() => {
                  onClosePicker(false);
                  dispatch({ type: 'add-slide' });
                }}
              >
                + Slide
              </button>
            </div>

            <div className={styles.grid2}>
              <label className={styles.field}>
                <span>Rank label</span>
                <input
                  className={styles.input}
                  value={slide.place}
                  onChange={(e) => dispatch({ type: 'update-slide', patch: { place: e.target.value } })}
                />
              </label>
              <label className={styles.field}>
                <span>Blader name</span>
                <input
                  className={styles.input}
                  value={slide.name}
                  onChange={(e) => dispatch({ type: 'update-slide', patch: { name: e.target.value } })}
                />
              </label>
            </div>

            <label className={styles.field}>
              <span>Note under name (optional)</span>
              <input
                className={styles.input}
                placeholder="e.g. ft. Team Name"
                value={slide.note}
                onChange={(e) => dispatch({ type: 'update-slide', patch: { note: e.target.value } })}
              />
            </label>

            <div className={styles.imgRow}>
              <div
                className={styles.imgPrev}
                style={slide.photo ? { backgroundImage: `url("${slide.photo}")` } : undefined}
              />
              <div className={styles.row}>
                <label className={styles.btnLabel}>
                  {slide.photo ? 'Replace photo' : 'Upload photo'}
                  <input
                    type="file"
                    className={styles.fileInput}
                    accept="image/*"
                    onChange={(e) => void handleFile(e, 'photo')}
                  />
                </label>
                {slide.photo ? (
                  <>
                    <button
                      type="button"
                      className={styles.btn}
                      onClick={() => dispatch({ type: 'reset-photo' })}
                    >
                      Reset position
                    </button>
                    <button
                      type="button"
                      className={`${styles.btn} ${styles.ghost}`}
                      onClick={() => dispatch({ type: 'delete-photo' })}
                    >
                      Remove
                    </button>
                  </>
                ) : null}
              </div>
            </div>

            {slide.photo ? (
              <div className={styles.photoControls}>
                <label className={styles.check}>
                  <input
                    type="checkbox"
                    checked={slide.fadeEdges}
                    onChange={(e) => dispatch({ type: 'update-slide', patch: { fadeEdges: e.target.checked } })}
                  />
                  <span>Photo is not a cutout (fade edges)</span>
                </label>
                <div className={styles.range}>
                  <span>Zoom</span>
                  <input
                    type="range"
                    min="0.3"
                    max="3"
                    step="0.01"
                    value={slide.photoScale}
                    onChange={(e) => dispatch({ type: 'update-slide', patch: { photoScale: +e.target.value } })}
                  />
                </div>
                <div className={styles.range}>
                  <span>Horizontal</span>
                  <input
                    type="range"
                    min="-300"
                    max="1380"
                    step="1"
                    value={slide.photoX}
                    onChange={(e) => dispatch({ type: 'update-slide', patch: { photoX: +e.target.value } })}
                  />
                </div>
                <div className={styles.range}>
                  <span>Vertical</span>
                  <input
                    type="range"
                    min="400"
                    max="2400"
                    step="1"
                    value={slide.photoY}
                    onChange={(e) => dispatch({ type: 'update-slide', patch: { photoY: +e.target.value } })}
                  />
                </div>
              </div>
            ) : null}

            <p className={styles.hintText}>
              Tip: use a PNG with the background removed. Without a photo, the mascot becomes the hero image.
            </p>

            <div className={styles.divider} />

            <span className={styles.lbl} id="gbp-color-lbl">
              Slide color
            </span>
            <div className={styles.sets} role="group" aria-labelledby="gbp-color-lbl">
              {RANK_LABELS.map((rankName, k) => (
                <button
                  key={rankName}
                  type="button"
                  className={`${styles.btn} ${styles.swatchBtn}`}
                  aria-pressed={slide.color === k}
                  onClick={() => dispatch({ type: 'update-slide', patch: { color: k } })}
                >
                  <ThemeSwatch sets={[getRankTuple(themes, state.style.theme, k)]} />
                  <span>{rankName}</span>
                </button>
              ))}
            </div>

            <div className={styles.mascotHead}>
              <span className={styles.lbl} id="gbp-mascot-lbl">
                Slide mascot
              </span>
              {slide.mascot ? (
                <button
                  type="button"
                  className={`${styles.btn} ${styles.ghost}`}
                  onClick={() => dispatch({ type: 'update-slide', patch: { mascot: '' } })}
                >
                  Remove
                </button>
              ) : null}
            </div>
            <div className={styles.mascots} role="group" aria-labelledby="gbp-mascot-lbl">
              {MASCOT_OPTIONS.map(([id]) => (
                <button
                  key={id}
                  type="button"
                  className={`${styles.btn} ${styles.mascotBtn}`}
                  aria-pressed={slide.mascot === id}
                  onClick={() => dispatch({ type: 'update-slide', patch: { mascot: id } })}
                >
                  <img src={MASCOT_SRCS[id]} alt="" />
                  <span>{MASCOT_LABELS[id]}</span>
                </button>
              ))}
            </div>

            <div className={styles.divider} />

            {slide.combos.map((row, ci) => (
              <div key={ci} className={styles.combo}>
                <div className={styles.comboHead}>
                  <span>Combo {ci + 1}</span>
                  <select
                    className={`${styles.input} ${styles.comboSelect}`}
                    aria-label={`Combo ${ci + 1} type`}
                    value={comboType(row)}
                    onChange={(e) =>
                      dispatch({
                        type: 'set-combo-type',
                        comboIndex: ci,
                        count: Number(e.target.value) as 3 | 5 | 6,
                        partById,
                      })
                    }
                  >
                    {Object.entries(COMBO_TYPES).map(([n, c]) => (
                      <option key={n} value={n}>
                        {c.label}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    className={`${styles.btn} ${styles.ghost}`}
                    onClick={() => {
                      onClosePicker(false);
                      dispatch({ type: 'delete-combo', comboIndex: ci });
                    }}
                  >
                    Delete
                  </button>
                </div>
                {row.map((v, j) => {
                  const id = bhId(v);
                  const info = id ? partById.get(id) : undefined;
                  const hint = kindLabel(info?.k ?? slotKind(row, j));
                  const thumb = resolvePartSrc(v, partById, library, assetBaseUrl);
                  const partLbl = v ? resolvePartLabel(v, partById) : '';
                  const code = info?.c && info.c !== info.n ? info.c : '';
                  const isOpen = activePicker?.ci === ci && activePicker?.j === j;
                  return (
                    <div key={j} className={styles.slot}>
                      <button
                        type="button"
                        className={`${styles.btn} ${styles.pick}`}
                        aria-expanded={isOpen}
                        aria-label={`Combo ${ci + 1}, ${hint}: ${v ? partLbl : 'empty'}`}
                        onClick={(e) => {
                          if (isOpen) onClosePicker(true);
                          else onOpenPicker(ci, j, e.currentTarget);
                        }}
                      >
                        <span
                          className={styles.thumb}
                          style={thumb ? { backgroundImage: `url("${thumb}")` } : undefined}
                        />
                        <span className={styles.pickLabel}>
                          {v ? partLbl : <span className={styles.muted}>Select {hint}</span>}
                        </span>
                        {code ? <span className={styles.codeBadge}>{code}</span> : null}
                      </button>
                      <button
                        type="button"
                        className={`${styles.btn} ${styles.ghost} ${styles.iconBtn}`}
                        aria-label={`Clear ${hint} slot`}
                        disabled={!v}
                        onClick={() => dispatch({ type: 'set-part', comboIndex: ci, slotIndex: j, value: '' })}
                      >
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <line x1="18" y1="6" x2="6" y2="18" />
                          <line x1="6" y1="6" x2="18" y2="18" />
                        </svg>
                      </button>
                    </div>
                  );
                })}
              </div>
            ))}

            <div className={styles.row}>
              {slide.combos.length < MAX_COMBOS ? (
                <button
                  type="button"
                  className={styles.btn}
                  onClick={() => dispatch({ type: 'add-combo' })}
                >
                  + Combo
                </button>
              ) : null}
              <button
                type="button"
                className={styles.btn}
                disabled={slideIdx === 0}
                onClick={() => dispatch({ type: 'move-slide', delta: -1 })}
              >
                ← Move left
              </button>
              <button
                type="button"
                className={styles.btn}
                disabled={slideIdx === slideCount - 1}
                onClick={() => dispatch({ type: 'move-slide', delta: 1 })}
              >
                Move right →
              </button>
              <button
                type="button"
                className={`${styles.btn} ${styles.ghost}`}
                disabled={slideCount === 1}
                onClick={() => {
                  if (window.confirm(`Delete slide "${slide.place} ${slide.name}"?`)) {
                    dispatch({ type: 'delete-slide' });
                  }
                }}
              >
                Delete slide
              </button>
            </div>
          </section>
        ) : null}

        <section className={styles.card}>
          <h2 className={styles.heading}>Sponsors</h2>
          {state.sponsors.map((s, i) => {
            const who = s.name || `sponsor ${i + 1}`;
            return (
              <div key={`${s.src.slice(0, 24)}-${i}`} className={styles.sponsor}>
                <div
                  className={styles.imgPrev}
                  style={{ backgroundImage: `url("${resolveSponsorSrc(s)}")` }}
                />
                <input
                  ref={(el) => {
                    sponsorNameRefs.current[i] = el;
                  }}
                  className={styles.input}
                  value={s.name}
                  placeholder="@instagram_handle"
                  aria-label={`Sponsor ${i + 1} handle`}
                  onChange={(e) =>
                    dispatch({ type: 'update-sponsor', index: i, patch: { name: e.target.value } })
                  }
                />
                {!isBuiltinSponsorId(s.src) ? (
                  <button
                    type="button"
                    className={`${styles.btn} ${styles.ghost}`}
                    aria-label={`Remove ${who}`}
                    onClick={() => {
                      if (window.confirm(`Remove ${s.name || 'this sponsor'}?`)) {
                        dispatch({ type: 'delete-sponsor', index: i });
                      }
                    }}
                  >
                    Remove
                  </button>
                ) : null}
                <input
                  type="checkbox"
                  className={`${styles.switch} ${styles.sponsorSwitch}`}
                  role="switch"
                  checked={s.on}
                  aria-label={`Show ${who}`}
                  onChange={(e) =>
                    dispatch({ type: 'update-sponsor', index: i, patch: { on: e.target.checked } })
                  }
                />
              </div>
            );
          })}
          <label className={`${styles.btnLabel} ${styles.sponsorAddBtn}`}>
            + Add sponsor
            <input
              type="file"
              className={styles.fileInput}
              accept="image/*"
              multiple
              onChange={(e) => void handleFile(e, 'sponsor')}
            />
          </label>
          {state.mode === 'announce' ? (
            <label className={styles.check}>
              <input
                type="checkbox"
                checked={state.style.sponsorAnnounce}
                onChange={(e) =>
                  dispatch({ type: 'set-style', patch: { sponsorAnnounce: e.target.checked } })
                }
              />
              <span>Show sponsor bar on announcements</span>
            </label>
          ) : null}
          {state.mode === 'report' ? (
            <label className={styles.check}>
              <input
                type="checkbox"
                checked={state.style.sponsorReport}
                onChange={(e) =>
                  dispatch({ type: 'set-style', patch: { sponsorReport: e.target.checked } })
                }
              />
              <span>Show sponsor bar on winner reports</span>
            </label>
          ) : null}
        </section>

        <section className={styles.card}>
          <h2 className={styles.heading}>Branding &amp; style</h2>
          <div className={styles.imgRow}>
            <div
              className={`${styles.imgPrev} ${styles.logoPrev}`}
              style={{ backgroundImage: logoPreviewUrl ? `url("${logoPreviewUrl}")` : 'none' }}
            />
            <div className={styles.row}>
              <label className={styles.btnLabel}>
                Replace logo
                <input
                  type="file"
                  className={styles.fileInput}
                  accept="image/*"
                  onChange={(e) => void handleFile(e, 'logo')}
                />
              </label>
              <button
                type="button"
                className={styles.btn}
                onClick={() => dispatch({ type: 'set-logo', logo: 'default' })}
              >
                GURU BP logo
              </button>
              <button
                type="button"
                className={`${styles.btn} ${styles.ghost}`}
                onClick={() => dispatch({ type: 'set-logo', logo: null })}
              >
                Remove
              </button>
            </div>
          </div>
          <label className={styles.check}>
            <input
              type="checkbox"
              checked={state.style.symbol}
              onChange={(e) => dispatch({ type: 'set-style', patch: { symbol: e.target.checked } })}
            />
            <span>Bey symbol behind player</span>
          </label>
          <label className={styles.check}>
            <input
              type="checkbox"
              checked={state.style.halftone}
              onChange={(e) => dispatch({ type: 'set-style', patch: { halftone: e.target.checked } })}
            />
            <span>Background halftone pattern</span>
          </label>
          {state.mode === 'report' ? (
            <label className={styles.check}>
              <input
                type="checkbox"
                checked={state.style.showPartNames}
                onChange={(e) =>
                  dispatch({ type: 'set-style', patch: { showPartNames: e.target.checked } })
                }
              />
              <span>Show part names under images</span>
            </label>
          ) : null}
        </section>

        {state.mode === 'report' ? (
          <section className={styles.card}>
            <h2 className={styles.heading}>Part library</h2>
            <p className={`${styles.hintText} ${styles.hintTextNoTop}`}>
              {parts.length
                ? `${parts.length} parts from beybladehub.app are bundled locally in parts/. `
                : 'Parts database is missing: run tools/fetch_parts.py. '}
              Upload custom parts as transparent PNGs (filename becomes the part name). They appear in the Custom tab.
            </p>
            <label className={`${styles.btnLabel} ${styles.libUploadBtn}`}>
              + Upload parts
              <input
                type="file"
                className={styles.fileInput}
                accept="image/*"
                multiple
                onChange={(e) => void handleFile(e, 'lib')}
              />
            </label>
            <div className={styles.lib}>
              {sortedLib.length ? (
                sortedLib.map(([key, item]) => (
                  <figure key={key}>
                    <div
                      className={styles.imgPrev}
                      style={{ backgroundImage: `url("${item.src}")` }}
                    />
                    <figcaption>{item.name}</figcaption>
                    <button
                      type="button"
                      className={`${styles.btn} ${styles.ghost} ${styles.libDelBtn}`}
                      aria-label={`Remove ${item.name}`}
                      onClick={() => dispatch({ type: 'delete-library-part', key })}
                    >
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <line x1="18" y1="6" x2="6" y2="18" />
                        <line x1="6" y1="6" x2="18" y2="18" />
                      </svg>
                    </button>
                  </figure>
                ))
              ) : (
                <p className={styles.empty}>No custom parts uploaded yet.</p>
              )}
            </div>
          </section>
        ) : null}
      </div>
    </aside>
  );
}
