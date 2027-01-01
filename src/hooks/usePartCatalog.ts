import { useEffect, useMemo, useState } from 'react';
import type { PartMeta } from '../state/types';
import { normalizeBaseUrl } from '../utils/imageLoader';

export function usePartCatalog(assetBaseUrl: string) {
  const [parts, setParts] = useState<PartMeta[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const url = `${normalizeBaseUrl(assetBaseUrl)}parts/index.json`;
    setLoaded(false);
    fetch(url, { signal: controller.signal })
      .then((res) => (res.ok ? res.json() : []))
      .then((data) => {
        if (!controller.signal.aborted && Array.isArray(data)) {
          setParts(data as PartMeta[]);
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setParts([]);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoaded(true);
      });
    return () => controller.abort();
  }, [assetBaseUrl]);

  const partById = useMemo(() => new Map(parts.map((p) => [p.id, p])), [parts]);

  return { parts, partById, loaded };
}
