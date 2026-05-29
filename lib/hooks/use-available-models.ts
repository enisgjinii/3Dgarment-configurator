import { useState, useEffect } from 'react';

interface ModelCombinationRow {
  neck: string;
  sleeve: string;
  skirt: string;
  isEnabled: boolean;
}

interface PartOption {
  name: string;
  isEnabled: boolean; // at least one enabled full model uses this part
  totalVariants: number; // total number of model_settings rows using this part
  enabledVariants: number; // number of enabled model_settings rows using this part
}

export function useAvailableModels() {
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<ModelCombinationRow[]>([]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const res = await fetch('/api/models');
        const json = await res.json();
        // Prefer the merged local catalog from /api/models. It preserves every physical model file
        // and overlays admin enable/disable state when present.
        const sourceModels: any[] = Array.isArray(json.models) ? json.models : [];
        const settings: any[] = Array.isArray(json.settings) ? json.settings : [];
        const sourceRows = sourceModels.length > 0 ? sourceModels : settings;
        const parsedRows: ModelCombinationRow[] = [];
        sourceRows
          .filter((s) => !s.is_trashed)
          .forEach((s) => {
            const modelId: string = s.filename || s.model_id || '';
            // Accept ids with or without extension (.gltf/.glb optional)
            let match = modelId.match(
              /neck-([^_]+)_sleeve-([^_]+)_skirt-([^\.]+)(?:\.(?:gltf|glb))?$/i,
            );
            if (!match) {
              // Fallback: attempt to split manually if pattern slightly different
              const withoutExt = modelId.replace(/\.(gltf|glb)$/i, '');
              if (
                withoutExt.includes('neck-') &&
                withoutExt.includes('_sleeve-') &&
                withoutExt.includes('_skirt-')
              ) {
                const parts = withoutExt.split('_');
                const neckPart =
                  parts.find((p) => p.startsWith('neck-'))?.replace('neck-', '') || '';
                const sleevePart =
                  parts.find((p) => p.startsWith('sleeve-'))?.replace('sleeve-', '') || '';
                const skirtPart =
                  parts.find((p) => p.startsWith('skirt-'))?.replace('skirt-', '') || '';
                match = [modelId, neckPart, sleevePart, skirtPart];
              }
            }
            if (match) {
              parsedRows.push({
                neck: match[1],
                sleeve: match[2],
                skirt: match[3],
                isEnabled: s.is_enabled !== false,
              });
            }
          });
        if (!cancelled) setRows(parsedRows);
      } catch (e) {
        console.error('Failed to load models from Supabase', e);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  // Build part option stats
  const buildPartOptions = (
    items: ModelCombinationRow[],
    key: keyof Pick<ModelCombinationRow, 'neck' | 'sleeve' | 'skirt'>,
    filter?: (r: ModelCombinationRow) => boolean,
  ): PartOption[] => {
    const map: Record<string, PartOption> = {};
    items
      .filter((r) => (filter ? filter(r) : true))
      .forEach((r) => {
        const name = r[key];
        if (!map[name]) {
          map[name] = { name, isEnabled: false, totalVariants: 0, enabledVariants: 0 };
        }
        map[name].totalVariants += 1;
        if (r.isEnabled) {
          map[name].enabledVariants += 1;
          map[name].isEnabled = true;
        }
      });
    return Object.values(map).sort((a, b) => a.name.localeCompare(b.name));
  };

  const getAllNecks = (): PartOption[] => buildPartOptions(rows, 'neck');
  const getAllSleeves = (selectedNeck: string | null): PartOption[] =>
    buildPartOptions(rows, 'sleeve', (r) => !selectedNeck || r.neck === selectedNeck);
  const getAllSkirts = (selectedNeck: string | null, selectedSleeve: string | null): PartOption[] =>
    buildPartOptions(
      rows,
      'skirt',
      (r) =>
        (!selectedNeck || r.neck === selectedNeck) &&
        (!selectedSleeve || r.sleeve === selectedSleeve),
    );

  // Backward-compatible helpers (enabled-only strings)
  const getAvailableNecks = (): string[] =>
    getAllNecks()
      .filter((o) => o.isEnabled)
      .map((o) => o.name);
  const getAvailableSleeves = (selectedNeck: string): string[] =>
    getAllSleeves(selectedNeck)
      .filter((o) => o.isEnabled)
      .map((o) => o.name);
  const getAvailableSkirts = (selectedNeck: string, selectedSleeve: string): string[] =>
    getAllSkirts(selectedNeck, selectedSleeve)
      .filter((o) => o.isEnabled)
      .map((o) => o.name);

  const modelExists = (neck: string, sleeve: string, skirt: string): boolean => {
    return rows.some(
      (r) => r.neck === neck && r.sleeve === sleeve && r.skirt === skirt && r.isEnabled,
    );
  };

  return {
    loading,
    modelExists,
    // new rich accessors
    getAllNecks,
    getAllSleeves,
    getAllSkirts,
    // legacy enabled-only helpers
    getAvailableNecks,
    getAvailableSleeves,
    getAvailableSkirts,
  };
}
