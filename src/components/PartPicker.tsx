import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { KINDS, bhId, kindLabel, slotKind } from '../state/defaults';
import type { CustomLibrary, PartMeta, PartPickerTarget } from '../state/types';
import { normalizeBaseUrl } from '../utils/imageLoader';
import styles from './TournamentReport.module.css';

interface PartPickerProps {
  target: PartPickerTarget;
  row: string[];
  parts: PartMeta[];
  partById: Map<string, PartMeta>;
  library: CustomLibrary;
  assetBaseUrl: string;
  onSelect: (value: string) => void;
  onClose: (refocus?: boolean) => void;
}

export function PartPicker({
  target,
  row,
  parts,
  partById,
  library,
  assetBaseUrl,
  onSelect,
  onClose,
}: PartPickerProps) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const ignoreCloseRef = useRef(false);

  const initialValue = row[target.j] ?? '';
  const initialKind = (() => {
    const id = bhId(initialValue);
    const info = id ? partById.get(id) : undefined;
    if (info?.k) return info.k;
    if (initialValue && !id) return 'custom';
    return slotKind(row, target.j) ?? 'all';
  })();

  const [kind, setKind] = useState<string>(initialKind);
  const [query, setQuery] = useState('');

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    ignoreCloseRef.current = false;
    if (!dialog.open) {
      dialog.showModal();
    }
    searchRef.current?.focus();

    const handleClose = () => {
      if (ignoreCloseRef.current) return;
      onCloseRef.current(true);
    };
    dialog.addEventListener('close', handleClose);

    // Fallback light-dismiss for browsers without <dialog closedby="any"> (e.g., Safari).
    let cleanupBackdrop: (() => void) | undefined;
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      let pressedOutside = false;
      const isOutside = (e: PointerEvent) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      const handlePointerDown = (e: PointerEvent) => {
        pressedOutside = isOutside(e);
      };
      const handlePointerUp = (e: PointerEvent) => {
        if (pressedOutside && isOutside(e) && dialog.open) {
          dialog.close();
        }
        pressedOutside = false;
      };
      dialog.addEventListener('pointerdown', handlePointerDown);
      dialog.addEventListener('pointerup', handlePointerUp);
      cleanupBackdrop = () => {
        dialog.removeEventListener('pointerdown', handlePointerDown);
        dialog.removeEventListener('pointerup', handlePointerUp);
      };
    }

    return () => {
      // Guard React StrictMode cleanup so closing the modal on re-mount does not dismiss state.
      ignoreCloseRef.current = true;
      dialog.removeEventListener('close', handleClose);
      cleanupBackdrop?.();
      if (dialog.open) dialog.close();
    };
  }, []);

  const kinds = useMemo(
    () => [
      ['all', 'All'] as const,
      ...KINDS.filter(([k]) => parts.some((p) => p.k === k)),
      ['custom', 'Custom'] as const,
    ],
    [parts],
  );

  const base = normalizeBaseUrl(assetBaseUrl);

  const pool = useMemo(
    () => [
      // accessories are catalog-only
      ...parts
        .filter((p) => KINDS.some(([k]) => k === p.k))
        .map((p) => ({
          val: `bh:${p.id}`,
          k: p.k,
          n: p.n,
          sub: p.c && p.c !== p.n ? p.c : p.s || kindLabel(p.k),
          src: `${base}parts/img/${p.f}`,
          find: [p.n, p.c, p.s],
        })),
      ...Object.values(library).map((p) => ({
        val: p.name,
        k: 'custom',
        n: p.name,
        sub: 'Custom',
        src: p.src,
        find: [p.name],
      })),
    ],
    [parts, library, base],
  );

  const trimmed = query.trim();
  const q = trimmed.toLowerCase();
  const filtered = useMemo(
    () =>
      pool.filter((p) =>
        q
          ? p.find.some((x) => x && x.toLowerCase().includes(q))
          : kind === 'all' || p.k === kind,
      ),
    [pool, q, kind],
  );

  return createPortal(
    <dialog
      ref={dialogRef}
      className={`${styles.themeVars} ${styles.picker}`}
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className={styles.pkHeader}>
        <h2 id={titleId} className={styles.pkTitle}>
          Select part
        </h2>
        <button
          type="button"
          className={`${styles.btn} ${styles.ghost} ${styles.iconBtn}`}
          aria-label="Close part picker"
          onClick={() => dialogRef.current?.close()}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      </div>
      <input
        ref={searchRef}
        type="search"
        className={styles.input}
        placeholder="Search name or code (e.g. WizardRod, 9-60, LR)"
        aria-label="Search parts"
        autoComplete="off"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && filtered.length) {
            e.preventDefault();
            onSelect(filtered[0].val);
          }
        }}
      />
      <div className={styles.pkKinds}>
        {kinds.map(([k, l]) => (
          <button
            key={k}
            type="button"
            className={styles.btn}
            aria-pressed={kind === k}
            onClick={() => {
              setKind(k);
              setQuery('');
            }}
          >
            {l}
          </button>
        ))}
      </div>
      <div className={styles.pkActions}>
        <button type="button" className={styles.btn} onClick={() => onSelect('')}>
          Clear slot
        </button>
        {trimmed ? (
          <button type="button" className={styles.btn} onClick={() => onSelect(trimmed)}>
            Use &quot;{trimmed}&quot; as text only
          </button>
        ) : null}
      </div>
      <div className={styles.pkGrid}>
        {filtered.length ? (
          filtered.map((p) => (
            <button
              key={p.val}
              type="button"
              className={`${styles.btn} ${styles.pkItem}`}
              onClick={() => onSelect(p.val)}
            >
              <img src={p.src} alt="" loading="lazy" />
              <span>{p.n}</span>
              <small>{p.sub}</small>
            </button>
          ))
        ) : (
          <p className={styles.empty}>
            {parts.length ? 'No matching parts.' : 'Parts database is missing: run tools/fetch_parts.py.'}
          </p>
        )}
      </div>
    </dialog>,
    document.body,
  );
}
