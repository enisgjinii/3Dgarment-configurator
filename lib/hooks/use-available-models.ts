import { useState, useEffect, useMemo } from 'react';

interface ModelCombination {
  neck: string;
  sleeve: string;
  skirt: string;
}

export function useAvailableModels() {
  const [availableModels, setAvailableModels] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function loadModels() {
      try {
        const [availRes, activeRes] = await Promise.all([
          fetch('/available-models.json'),
          fetch('/api/models/active'),
        ]);

        const availModels: string[] = await availRes.json();
        const activeJson = await activeRes.json();
        const activeModels: string[] = Array.isArray(activeJson?.models)
          ? activeJson.models
          : [];

        // Build a set of active model base names (without extension) for quick lookup
        const activeSet = new Set(activeModels.map((m) => m.replace(/\.gltf|\.glb$/i, '')));

        // Filter available models to only those that are present in activeSet
        const filtered = availModels.filter((m) => activeSet.has(m));

        if (!cancelled) {
          setAvailableModels(new Set(filtered));
        }
      } catch (err) {
        console.error('Failed to load available or active models:', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadModels();

    return () => {
      cancelled = true;
    };
  }, []);

  const parseModelName = (modelName: string): ModelCombination | null => {
    const match = modelName.match(/neck-(.+)_sleeve-(.+)_skirt-(.+)/);
    if (!match) return null;
    return {
      neck: match[1],
      sleeve: match[2],
      skirt: match[3],
    };
  };

  const modelExists = (neck: string, sleeve: string, skirt: string): boolean => {
    const modelName = `neck-${neck}_sleeve-${sleeve}_skirt-${skirt}`;
    return availableModels.has(modelName);
  };

  const getAvailableNecks = (): string[] => {
    const necks = new Set<string>();
    availableModels.forEach((model) => {
      const parsed = parseModelName(model);
      if (parsed) necks.add(parsed.neck);
    });
    return Array.from(necks).sort();
  };

  const getAvailableSleeves = (selectedNeck: string): string[] => {
    const sleeves = new Set<string>();
    availableModels.forEach((model) => {
      const parsed = parseModelName(model);
      if (parsed && parsed.neck === selectedNeck) {
        sleeves.add(parsed.sleeve);
      }
    });
    return Array.from(sleeves).sort();
  };

  const getAvailableSkirts = (selectedNeck: string, selectedSleeve: string): string[] => {
    const skirts = new Set<string>();
    availableModels.forEach((model) => {
      const parsed = parseModelName(model);
      if (parsed && parsed.neck === selectedNeck && parsed.sleeve === selectedSleeve) {
        skirts.add(parsed.skirt);
      }
    });
    return Array.from(skirts).sort();
  };

  return {
    loading,
    modelExists,
    getAvailableNecks,
    getAvailableSleeves,
    getAvailableSkirts,
  };
}
