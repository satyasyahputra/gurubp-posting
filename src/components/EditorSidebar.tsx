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
        Warna poster
      </span>
      <div className={styles.sets} role="group" aria-labelledby={`${prefix}ColorLbl`}>
        {RANKS.map((_, k) => (
          <button
            key={k}
            type="button"
            className={styles.btn}
            aria-pressed={color === k}
            onClick={() => onColor(k)}
          >
            <ThemeSwatch sets={[getRankTuple(themes, state.style.theme, k)]} />
            Warna {k + 1}
          </button>
        ))}
      </div>
      <span className={styles.lbl} id={`${prefix}MascotLbl`}>
        Maskot
      </span>
      <div className={`${styles.mascots} ${styles.mascotsNoMargin}`} role="group" aria-labelledby={`${prefix}MascotLbl`}>
        {MASCOT_OPTIONS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            className={styles.btn}
            aria-pressed={mascot === id}
            onClick={() => onMascot(id)}
          >
            <img src={MASCOT_SRCS[id]} alt="" />
            {label}
          </button>
        ))}
      </div>
    </>
  );

  const sortedLib = Object.entries(library).sort((a, b) => a[1].name.localeCompare(b[1].name));
  const modes: readonly (readonly [PosterMode, string])[] = [
    ['announce', 'Announcement'],
    ['report', 'Report juara'],
    ['thanks', 'Thanks sponsor'],
  ];

  return (
    <aside
      ref={asideRef}
      className={styles.aside}
      onScroll={() => {
        if (activePicker) onClosePicker(false);
      }}
    >
      <header className={styles.brand}>
        <img src={MASCOT_SRCS.face || DEFAULT_LOGO_SRC} alt="" />
        <div>
          <h1 className={styles.title}>Report Turnamen</h1>
          <p className={styles.sub}>
            PNG 1080×1350, tersimpan otomatis di browser ini.{' '}
            <span className={statusError ? styles.statusErr : undefined} role="status">
              {statusText}
            </span>
          </p>
        </div>
      </header>

      <section className={styles.section}>
        <h2 className={styles.heading} id="gbp-mode-lbl">
          Jenis poster
        </h2>
        <div className={`${styles.tabs} ${styles.modes}`} role="group" aria-labelledby="gbp-mode-lbl">
          {modes.map(([m, label]) => (
            <button
              key={m}
              type="button"
              className={styles.btn}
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

      <section className={styles.section}>
        <h2 className={styles.heading}>Project</h2>
        <div className={styles.row}>
          {state.mode === 'report' ? (
            <button
              type="button"
              className={styles.btn}
              onClick={() => {
                if (
                  window.confirm(
                    'Mulai gathering baru? Nama, foto, dan combo semua slide dikosongkan. Announcement, halaman sponsor, logo, sponsor, style, dan library part tetap.',
                  )
                ) {
                  dispatch({ type: 'new-gathering' });
                }
              }}
            >
              Gathering baru
            </button>
          ) : null}
          <button type="button" className={styles.btn} onClick={onSaveJson}>
            Simpan project
          </button>
          <label className={styles.btnLabel}>
            Buka project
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
        <section className={styles.section}>
          <h2 className={styles.heading}>Isi announcement</h2>
          <label className={styles.field}>
            <span>Judul (Enter untuk atur baris sendiri)</span>
            <textarea
              className={styles.input}
              rows={2}
              value={state.announce.title}
              onChange={(e) => dispatch({ type: 'set-announce', patch: { title: e.target.value } })}
            />
          </label>
          <div className={styles.grid2}>
            <label className={styles.field}>
              <span>Tanggal</span>
              <input
                type="date"
                className={styles.input}
                value={state.announce.date}
                onChange={(e) => dispatch({ type: 'set-announce', patch: { date: e.target.value } })}
              />
            </label>
            <label className={styles.field}>
              <span>Teks di atas</span>
              <input
                className={styles.input}
                value={state.announce.label}
                onChange={(e) => dispatch({ type: 'set-announce', patch: { label: e.target.value } })}
              />
            </label>
            <label className={styles.field}>
              <span>Jam mulai</span>
              <input
                className={styles.input}
                value={state.announce.time}
                onChange={(e) => dispatch({ type: 'set-announce', patch: { time: e.target.value } })}
              />
            </label>
            <label className={styles.field}>
              <span>Keterangan jam</span>
              <input
                className={styles.input}
                value={state.announce.timeNote}
                onChange={(e) => dispatch({ type: 'set-announce', patch: { timeNote: e.target.value } })}
              />
            </label>
            <label className={styles.field}>
              <span>Tempat</span>
              <input
                className={styles.input}
                value={state.announce.venue}
                onChange={(e) => dispatch({ type: 'set-announce', patch: { venue: e.target.value } })}
              />
            </label>
            <label className={styles.field}>
              <span>Alamat (opsional)</span>
              <input
                className={styles.input}
                placeholder="mis. Jl. ..., Purwokerto"
                value={state.announce.address}
                onChange={(e) => dispatch({ type: 'set-announce', patch: { address: e.target.value } })}
              />
            </label>
            <label className={styles.field}>
              <span>HTM (opsional)</span>
              <input
                className={styles.input}
                placeholder="mis. 25k"
                value={state.announce.fee}
                onChange={(e) => dispatch({ type: 'set-announce', patch: { fee: e.target.value } })}
              />
            </label>
            <label className={styles.field}>
              <span>Keterangan HTM</span>
              <input
                className={styles.input}
                placeholder="mis. pay at venue"
                value={state.announce.feeNote}
                onChange={(e) => dispatch({ type: 'set-announce', patch: { feeNote: e.target.value } })}
              />
            </label>
            <label className={styles.field}>
              <span>Highlight (opsional)</span>
              <input
                className={styles.input}
                placeholder="mis. Prizes for top 8"
                value={state.announce.highlight}
                onChange={(e) => dispatch({ type: 'set-announce', patch: { highlight: e.target.value } })}
              />
            </label>
            <label className={styles.field}>
              <span>Teks paling bawah</span>
              <input
                className={styles.input}
                value={state.announce.footer}
                onChange={(e) => dispatch({ type: 'set-announce', patch: { footer: e.target.value } })}
              />
            </label>
          </div>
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
        <section className={styles.section}>
          <h2 className={styles.heading}>Halaman sponsor</h2>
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
        <section className={styles.section}>
          <h2 className={styles.heading}>Event</h2>
          <label className={styles.field}>
            <span>Nama event</span>
            <input
              className={styles.input}
              value={state.event.name}
              onChange={(e) => dispatch({ type: 'set-event', patch: { name: e.target.value } })}
            />
          </label>
          <div className={styles.grid2}>
            <label className={styles.field}>
              <span>Tanggal</span>
              <input
                className={styles.input}
                value={state.event.date}
                onChange={(e) => dispatch({ type: 'set-event', patch: { date: e.target.value } })}
              />
            </label>
            <label className={styles.field}>
              <span>Judul panel combo</span>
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

      <section className={styles.section}>
        <h2 className={styles.heading} id="gbp-theme-lbl">
          Color theme
        </h2>
        <div className={`${styles.sets} ${styles.themes}`} role="group" aria-labelledby="gbp-theme-lbl">
          {Object.entries(themes).map(([id, [name, ...sets]]) => (
            <button
              key={id}
              type="button"
              className={styles.btn}
              aria-pressed={id === state.style.theme}
              onClick={() => dispatch({ type: 'set-style', patch: { theme: id } })}
            >
              <ThemeSwatch sets={sets} />
              {name}
            </button>
          ))}
        </div>
      </section>

      {state.mode === 'report' && slide ? (
        <section className={styles.section}>
          <h2 className={styles.heading}>Slide</h2>
          <div className={styles.tabs}>
            {state.slides.map((s, i) => (
              <button
                key={s.id}
                type="button"
                className={styles.btn}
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
              className={styles.btn}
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
              <span>Label juara</span>
              <input
                className={styles.input}
                value={slide.place}
                onChange={(e) => dispatch({ type: 'update-slide', patch: { place: e.target.value } })}
              />
            </label>
            <label className={styles.field}>
              <span>Nama blader</span>
              <input
                className={styles.input}
                value={slide.name}
                onChange={(e) => dispatch({ type: 'update-slide', patch: { name: e.target.value } })}
              />
            </label>
          </div>

          <label className={styles.field}>
            <span>Catatan kecil di bawah nama (opsional)</span>
            <input
              className={styles.input}
              placeholder="mis. ft. Tim Ngebul"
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
                {slide.photo ? 'Ganti foto' : 'Upload foto'}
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
                    Reset posisi
                  </button>
                  <button
                    type="button"
                    className={`${styles.btn} ${styles.ghost}`}
                    onClick={() => dispatch({ type: 'delete-photo' })}
                  >
                    Hapus
                  </button>
                </>
              ) : null}
            </div>
          </div>

          {slide.photo ? (
            <>
              <label className={styles.check}>
                <input
                  type="checkbox"
                  checked={slide.fadeEdges}
                  onChange={(e) => dispatch({ type: 'update-slide', patch: { fadeEdges: e.target.checked } })}
                />{' '}
                Foto bukan cutout (pudarkan pinggirnya)
              </label>
              <div className={styles.range}>
                Zoom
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
                Kiri-kanan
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
                Atas-bawah
                <input
                  type="range"
                  min="400"
                  max="2400"
                  step="1"
                  value={slide.photoY}
                  onChange={(e) => dispatch({ type: 'update-slide', patch: { photoY: +e.target.value } })}
                />
              </div>
            </>
          ) : null}

          <p className={styles.empty}>
            Tips: pakai foto PNG yang background-nya sudah dihapus. Kalau tanpa foto, maskotnya yang jadi besar.
          </p>

          <span className={styles.lbl} id="gbp-color-lbl">
            Warna slide ini
          </span>
          <div className={styles.sets} role="group" aria-labelledby="gbp-color-lbl">
            {RANKS.map((rankName, k) => (
              <button
                key={rankName}
                type="button"
                className={styles.btn}
                aria-pressed={slide.color === k}
                onClick={() => dispatch({ type: 'update-slide', patch: { color: k } })}
              >
                <ThemeSwatch sets={[getRankTuple(themes, state.style.theme, k)]} />
                {rankName}
              </button>
            ))}
          </div>

          <div className={styles.mascotHead}>
            <span className={styles.lbl} id="gbp-mascot-lbl">
              Maskot di slide ini
            </span>
            {slide.mascot ? (
              <button
                type="button"
                className={`${styles.btn} ${styles.ghost}`}
                onClick={() => dispatch({ type: 'update-slide', patch: { mascot: '' } })}
              >
                Hapus
              </button>
            ) : null}
          </div>
          <div className={styles.mascots} role="group" aria-labelledby="gbp-mascot-lbl">
            {MASCOT_OPTIONS.map(([id, label]) => (
              <button
                key={id}
                type="button"
                className={styles.btn}
                aria-pressed={slide.mascot === id}
                onClick={() => dispatch({ type: 'update-slide', patch: { mascot: id } })}
              >
                <img src={MASCOT_SRCS[id]} alt="" />
                {label}
              </button>
            ))}
          </div>

          {slide.combos.map((row, ci) => (
            <div key={ci} className={styles.combo}>
              <div className={styles.comboHead}>
                Combo {ci + 1}
                <select
                  className={`${styles.input} ${styles.comboSelect}`}
                  aria-label={`Tipe combo ${ci + 1}`}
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
                  Hapus combo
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
                      aria-label={`Combo ${ci + 1}, ${hint}: ${v ? partLbl : 'kosong'}`}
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
                        {v ? partLbl : <span className={styles.muted}>Pilih {hint}</span>}
                      </span>
                      {code ? <span className={styles.muted}>{code}</span> : null}
                    </button>
                    <button
                      type="button"
                      className={`${styles.btn} ${styles.ghost}`}
                      aria-label={`Kosongkan slot ${hint}`}
                      disabled={!v}
                      onClick={() => dispatch({ type: 'set-part', comboIndex: ci, slotIndex: j, value: '' })}
                    >
                      ✕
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
              ← Geser
            </button>
            <button
              type="button"
              className={styles.btn}
              disabled={slideIdx === slideCount - 1}
              onClick={() => dispatch({ type: 'move-slide', delta: 1 })}
            >
              Geser →
            </button>
            <button
              type="button"
              className={`${styles.btn} ${styles.ghost}`}
              disabled={slideCount === 1}
              onClick={() => {
                if (window.confirm(`Hapus slide "${slide.place} ${slide.name}"?`)) {
                  dispatch({ type: 'delete-slide' });
                }
              }}
            >
              Hapus slide
            </button>
          </div>
        </section>
      ) : null}

      <section className={styles.section}>
        <h2 className={styles.heading}>Sponsor</h2>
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
                placeholder="@akun_instagram"
                aria-label={`Nama akun sponsor ${i + 1}`}
                onChange={(e) =>
                  dispatch({ type: 'update-sponsor', index: i, patch: { name: e.target.value } })
                }
              />
              {!isBuiltinSponsorId(s.src) ? (
                <button
                  type="button"
                  className={`${styles.btn} ${styles.ghost}`}
                  aria-label={`Hapus ${who}`}
                  onClick={() => {
                    if (window.confirm(`Hapus ${s.name || 'sponsor ini'}?`)) {
                      dispatch({ type: 'delete-sponsor', index: i });
                    }
                  }}
                >
                  Hapus
                </button>
              ) : null}
              <input
                type="checkbox"
                className={`${styles.switch} ${styles.sponsorSwitch}`}
                role="switch"
                checked={s.on}
                aria-label={`Tampilkan ${who}`}
                onChange={(e) =>
                  dispatch({ type: 'update-sponsor', index: i, patch: { on: e.target.checked } })
                }
              />
            </div>
          );
        })}
        <label className={`${styles.btnLabel} ${styles.sponsorAddBtn}`}>
          Tambah sponsor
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
            />{' '}
            Tampilkan baris sponsor di announcement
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
            />{' '}
            Tampilkan baris sponsor di report juara
          </label>
        ) : null}
      </section>

      <section className={styles.section}>
        <h2 className={styles.heading}>Branding &amp; style</h2>
        <div className={styles.imgRow}>
          <div
            className={`${styles.imgPrev} ${styles.logoPrev}`}
            style={{ backgroundImage: logoPreviewUrl ? `url("${logoPreviewUrl}")` : 'none' }}
          />
          <div className={styles.row}>
            <label className={styles.btnLabel}>
              Ganti logo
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
              Logo GURU BP
            </button>
            <button
              type="button"
              className={`${styles.btn} ${styles.ghost}`}
              onClick={() => dispatch({ type: 'set-logo', logo: null })}
            >
              Hapus
            </button>
          </div>
        </div>
        <label className={styles.check}>
          <input
            type="checkbox"
            checked={state.style.symbol}
            onChange={(e) => dispatch({ type: 'set-style', patch: { symbol: e.target.checked } })}
          />{' '}
          Simbol bey dari logo di belakang pemain
        </label>
        <label className={styles.check}>
          <input
            type="checkbox"
            checked={state.style.halftone}
            onChange={(e) => dispatch({ type: 'set-style', patch: { halftone: e.target.checked } })}
          />{' '}
          Halftone dari logo di background
        </label>
        {state.mode === 'report' ? (
          <label className={styles.check}>
            <input
              type="checkbox"
              checked={state.style.showPartNames}
              onChange={(e) =>
                dispatch({ type: 'set-style', patch: { showPartNames: e.target.checked } })
              }
            />{' '}
            Nama di bawah tiap part
          </label>
        ) : null}
      </section>

      {state.mode === 'report' ? (
        <section className={styles.section}>
          <h2 className={styles.heading}>Library part</h2>
          <p className={`${styles.empty} ${styles.emptyNoTop}`}>
            {parts.length
              ? `${parts.length} part dari beybladehub.app sudah tersimpan lokal di folder parts/. `
              : 'Database part belum ada: jalankan tools/fetch_parts.py. '}
            Part yang belum ada di database bisa kamu upload sendiri di sini (PNG transparan, nama file jadi nama part). Hasilnya muncul di tab Custom.
          </p>
          <label className={`${styles.btnLabel} ${styles.libUploadBtn}`}>
            Upload part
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
                    className={`${styles.btn} ${styles.ghost}`}
                    aria-label={`Hapus ${item.name}`}
                    onClick={() => dispatch({ type: 'delete-library-part', key })}
                  >
                    ✕
                  </button>
                </figure>
              ))
            ) : (
              <p className={styles.empty}>Belum ada part.</p>
            )}
          </div>
        </section>
      ) : null}
    </aside>
  );
}
