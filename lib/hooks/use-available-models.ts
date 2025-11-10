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
        fetch('/available-models.json')
            .then(res => res.json())
            .then((models: string[]) => {
                setAvailableModels(new Set(models));
                setLoading(false);
            })
            .catch(err => {
                console.error('Failed to load available models:', err);
                setLoading(false);
            });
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
        availableModels.forEach(model => {
            const parsed = parseModelName(model);
            if (parsed) necks.add(parsed.neck);
        });
        return Array.from(necks).sort();
    };

    const getAvailableSleeves = (selectedNeck: string): string[] => {
        const sleeves = new Set<string>();
        availableModels.forEach(model => {
            const parsed = parseModelName(model);
            if (parsed && parsed.neck === selectedNeck) {
                sleeves.add(parsed.sleeve);
            }
        });
        return Array.from(sleeves).sort();
    };

    const getAvailableSkirts = (selectedNeck: string, selectedSleeve: string): string[] => {
        const skirts = new Set<string>();
        availableModels.forEach(model => {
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
