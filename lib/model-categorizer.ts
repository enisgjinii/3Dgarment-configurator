/**
 * 3D Model Auto-Categorization Algorithm
 * Analyzes and categorizes garment models based on naming patterns
 */

export interface ModelCategory {
    neck: string;
    sleeve: string;
    skirt: string;
    type: 'top-only' | 'top-with-sleeve' | 'full-dress';
}

export interface CategorizedModel {
    filename: string;
    path: string;
    category: ModelCategory;
    tags: string[];
}

export interface ModelStats {
    totalModels: number;
    neckTypes: Map<string, number>;
    sleeveTypes: Map<string, number>;
    skirtTypes: Map<string, number>;
    combinations: Map<string, number>;
}

/**
 * Parse model filename and extract category information
 */
export function parseModelFilename(filename: string): ModelCategory | null {
    // Remove file extension
    const name = filename.replace(/\.(gltf|glb|bin)$/, '');

    // Pattern: neck-{neckType}_sleeve-{sleeveType}_skirt-{skirtType}
    // or: neck-{neckType}_sleeve-{sleeveType}_only
    // or: neck-{neckType}_only

    const parts = name.split('_');

    const category: ModelCategory = {
        neck: '',
        sleeve: '',
        skirt: '',
        type: 'top-only'
    };

    for (const part of parts) {
        if (part.startsWith('neck-')) {
            category.neck = part.replace('neck-', '');
        } else if (part.startsWith('sleeve-')) {
            category.sleeve = part.replace('sleeve-', '');
        } else if (part.startsWith('skirt-')) {
            category.skirt = part.replace('skirt-', '');
        }
    }

    // Determine type
    if (category.sleeve && category.skirt) {
        category.type = 'full-dress';
    } else if (category.sleeve) {
        category.type = 'top-with-sleeve';
    } else {
        category.type = 'top-only';
    }

    return category.neck ? category : null;
}

/**
 * Generate searchable tags from category
 */
export function generateTags(category: ModelCategory): string[] {
    const tags: string[] = [];

    if (category.neck) {
        tags.push(`neck:${category.neck}`);
        tags.push(category.neck);
    }

    if (category.sleeve) {
        tags.push(`sleeve:${category.sleeve}`);
        tags.push(category.sleeve);
    }

    if (category.skirt) {
        tags.push(`skirt:${category.skirt}`);
        tags.push(category.skirt);
    }

    tags.push(category.type);

    return tags;
}

/**
 * Categorize a single model file
 */
export function categorizeModel(filename: string, basePath: string = '/models'): CategorizedModel | null {
    const category = parseModelFilename(filename);

    if (!category) return null;

    return {
        filename,
        path: `${basePath}/${filename}`,
        category,
        tags: generateTags(category)
    };
}

/**
 * Categorize all models in a directory
 */
export function categorizeModels(filenames: string[], basePath: string = '/models'): CategorizedModel[] {
    return filenames
        .filter(f => f.endsWith('.gltf') || f.endsWith('.glb'))
        .map(f => categorizeModel(f, basePath))
        .filter((m): m is CategorizedModel => m !== null);
}

/**
 * Generate statistics from categorized models
 */
export function generateStats(models: CategorizedModel[]): ModelStats {
    const stats: ModelStats = {
        totalModels: models.length,
        neckTypes: new Map(),
        sleeveTypes: new Map(),
        skirtTypes: new Map(),
        combinations: new Map()
    };

    models.forEach(model => {
        const { neck, sleeve, skirt, type } = model.category;

        // Count neck types
        if (neck) {
            stats.neckTypes.set(neck, (stats.neckTypes.get(neck) || 0) + 1);
        }

        // Count sleeve types
        if (sleeve) {
            stats.sleeveTypes.set(sleeve, (stats.sleeveTypes.get(sleeve) || 0) + 1);
        }

        // Count skirt types
        if (skirt) {
            stats.skirtTypes.set(skirt, (stats.skirtTypes.get(skirt) || 0) + 1);
        }

        // Count combinations
        stats.combinations.set(type, (stats.combinations.get(type) || 0) + 1);
    });

    return stats;
}

/**
 * Filter models by criteria
 */
export function filterModels(
    models: CategorizedModel[],
    filters: {
        neck?: string;
        sleeve?: string;
        skirt?: string;
        type?: ModelCategory['type'];
        tags?: string[];
    }
): CategorizedModel[] {
    return models.filter(model => {
        if (filters.neck && model.category.neck !== filters.neck) return false;
        if (filters.sleeve && model.category.sleeve !== filters.sleeve) return false;
        if (filters.skirt && model.category.skirt !== filters.skirt) return false;
        if (filters.type && model.category.type !== filters.type) return false;
        if (filters.tags && !filters.tags.every(tag => model.tags.includes(tag))) return false;

        return true;
    });
}

/**
 * Group models by a specific attribute
 */
export function groupModelsBy(
    models: CategorizedModel[],
    attribute: 'neck' | 'sleeve' | 'skirt' | 'type'
): Map<string, CategorizedModel[]> {
    const groups = new Map<string, CategorizedModel[]>();

    models.forEach(model => {
        const key = model.category[attribute] || 'none';
        if (!groups.has(key)) {
            groups.set(key, []);
        }
        groups.get(key)!.push(model);
    });

    return groups;
}

/**
 * Search models by query string
 */
export function searchModels(models: CategorizedModel[], query: string): CategorizedModel[] {
    const lowerQuery = query.toLowerCase();

    return models.filter(model => {
        return (
            model.filename.toLowerCase().includes(lowerQuery) ||
            model.tags.some(tag => tag.toLowerCase().includes(lowerQuery)) ||
            model.category.neck.toLowerCase().includes(lowerQuery) ||
            model.category.sleeve.toLowerCase().includes(lowerQuery) ||
            model.category.skirt.toLowerCase().includes(lowerQuery)
        );
    });
}

/**
 * Get unique values for each category
 */
export function getUniqueCategories(models: CategorizedModel[]) {
    const necks = new Set<string>();
    const sleeves = new Set<string>();
    const skirts = new Set<string>();

    models.forEach(model => {
        if (model.category.neck) necks.add(model.category.neck);
        if (model.category.sleeve) sleeves.add(model.category.sleeve);
        if (model.category.skirt) skirts.add(model.category.skirt);
    });

    return {
        necks: Array.from(necks).sort(),
        sleeves: Array.from(sleeves).sort(),
        skirts: Array.from(skirts).sort()
    };
}
