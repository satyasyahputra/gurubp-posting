import { useEffect, useMemo, useRef, useState } from 'react';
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
  const pickerRef = useRef<HTMLDivElement | null>(null);
  const searchRef = useRef<HTMLInputElement | null>(null);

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
  const [pos, setPos] = useState<{ left: number; top: number }>({ left: 8, top: 8 });

  useEffect(() => {
    const updatePos = () => {
      const r = target.anchor.getBoundingClientRect();
      const width = pickerRef.current?.offsetWidth ?? 420;
      const h = Math.min(480, window.innerHeight - 16);
      const left = Math.max(8, Math.min(r.left, window.innerWidth - width - 8));
      const top = r.bottom + 6 + h > window.innerHeight ? Math.max(8, r.top - 6 - h) : r.bottom + 6;
      setPos({ left, top });
    };
    updatePos();
    searchRef.current?.focus();

    const handlePointerDown = (e: PointerEvent) => {
      const node = e.target as Node | null;
      if (pickerRef.current?.contains(node)) return;
      if (node && target.anchor.contains(node)) return;
      onClose(false);
    };
    const handleResize = () => onClose(false);

    document.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('resize', handleResize);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('resize', handleResize);
    };
  }, [target.anchor, onClose]);

  const kinds = useMemo(
    () => [
      ['all', 'Semua'] as const,
      ...KINDS.filter(([k]) => parts.some((p) => p.k === k)),
      ['custom', 'Custom'] as const,
    ],
    [parts],
  );

  const base = normalizeBaseUrl(assetBaseUrl);

  const pool = useMemo(
    () => [
      ...parts.map((p) => ({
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
    <div
      ref={pickerRef}
      className={`${styles.themeVars} ${styles.picker}`}
      style={{ left: pos.left, top: pos.top }}
      role="dialog"
      aria-label="Pilih part"
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.preventDefault();
          onClose(true);
        }
      }}
    >
      <input
        ref={searchRef}
        className={styles.input}
        placeholder="Cari nama atau kode (mis. WizardRod, 9-60, LR)"
        aria-label="Cari part"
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
          Kosongkan slot
        </button>
        {trimmed ? (
          <button type="button" className={styles.btn} onClick={() => onSelect(trimmed)}>
            Pakai teks &quot;{trimmed}&quot; tanpa gambar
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
            {parts.length ? 'Tidak ketemu.' : 'Database part belum ada: jalankan tools/fetch_parts.py.'}
          </p>
        )}
      </div>
    </div>,
    document.body,
  );
}
