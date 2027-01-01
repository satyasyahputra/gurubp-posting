import { useEffect, useRef, useState } from 'react';
import { mergeLibrary, normalize } from '../state/normalize';
import type { CustomLibrary, ProjectState } from '../state/types';
import type { ThemeRegistry } from '../theme/colors';

function openDb(dbName: string): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open(dbName, 1);
    r.onupgradeneeded = () => {
      if (!r.result.objectStoreNames.contains('kv')) {
        r.result.createObjectStore('kv');
      }
    };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}

async function idbOp<T>(
  dbName: string,
  mode: IDBTransactionMode,
  fn: (store: IDBObjectStore) => IDBRequest<T> | void,
): Promise<T | undefined> {
  const db = await openDb(dbName);
  try {
    return await new Promise<T | undefined>((res, rej) => {
      const tx = db.transaction('kv', mode);
      const q = fn(tx.objectStore('kv'));
      tx.oncomplete = () => res(q?.result);
      tx.onerror = () => rej(tx.error);
    });
  } finally {
    db.close();
  }
}

export interface PersistedStatus {
  text: string;
  error: boolean;
  hydrated: boolean;
}

export function usePersistedProject(
  storageKey: string | null,
  state: ProjectState,
  library: CustomLibrary,
  themes: ThemeRegistry,
  defaultTheme: string,
  onHydrate: (state: ProjectState, library: CustomLibrary) => void,
): PersistedStatus {
  const [text, setText] = useState('');
  const [error, setError] = useState(false);
  const [hydrated, setHydrated] = useState(storageKey === null);
  const hydratedRef = useRef(storageKey === null);
  const onHydrateRef = useRef(onHydrate);
  onHydrateRef.current = onHydrate;
  const themesRef = useRef(themes);
  themesRef.current = themes;
  const defaultThemeRef = useRef(defaultTheme);
  defaultThemeRef.current = defaultTheme;

  useEffect(() => {
    if (storageKey === null) {
      hydratedRef.current = true;
      setHydrated(true);
      return;
    }
    let cancelled = false;
    hydratedRef.current = false;
    setHydrated(false);
    (async () => {
      try {
        const [savedState, savedLib] = await Promise.all([
          idbOp<unknown>(storageKey, 'readonly', (s) => s.get('state')),
          idbOp<unknown>(storageKey, 'readonly', (s) => s.get('library')),
        ]);
        if (cancelled) return;
        if (savedState || savedLib) {
          const nextState = savedState
            ? normalize(savedState, themesRef.current, defaultThemeRef.current)
            : normalize(null, themesRef.current, defaultThemeRef.current);
          const nextLib = mergeLibrary({}, savedLib);
          onHydrateRef.current(nextState, nextLib);
        }
      } catch (e) {
        if (!cancelled) {
          const msg = e instanceof Error ? e.message : String(e);
          setText(`Penyimpanan browser tidak tersedia: ${msg}`);
          setError(true);
        }
      } finally {
        if (!cancelled) {
          hydratedRef.current = true;
          setHydrated(true);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [storageKey]);

  useEffect(() => {
    if (storageKey === null || !hydratedRef.current) return;
    const timer = window.setTimeout(async () => {
      try {
        await idbOp<void>(storageKey, 'readwrite', (s) => {
          s.put(state, 'state');
          s.put(library, 'library');
        });
        setText('Tersimpan.');
        setError(false);
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        setText(`Gagal menyimpan otomatis: ${msg}. Pakai "Simpan project".`);
        setError(true);
      }
    }, 400);
    return () => window.clearTimeout(timer);
  }, [storageKey, state, library, hydrated]);

  return { text, error, hydrated };
}
