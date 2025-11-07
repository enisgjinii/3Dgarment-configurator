/**
 * Script to analyze and categorize all 3D models
 * Run with: npx tsx scripts/analyze-models.ts
 */

import fs from 'fs';
import path from 'path';
import {
    categorizeModels,
    generateStats,
    groupModelsBy,
    getUniqueCategories,
    type CategorizedModel
} from '../lib/model-categorizer';

const MODELS_DIR = path.join(process.cwd(), 'public', 'models');
const OUTPUT_DIR = path.join(process.cwd(), 'public');

function getAllModelFiles(): string[] {
    try {
        const files = fs.readdirSync(MODELS_DIR);
        return files.filter(f => f.endsWith('.gltf') || f.endsWith('.glb'));
    } catch (error) {
        console.error('Error reading models directory:', error);
        return [];
    }
}

function formatStats(stats: ReturnType<typeof generateStats>) {
    let output = '# 3D Model Statistics\n\n';

    output += `## Overview\n`;
    output += `- Total Models: ${stats.totalModels}\n\n`;

    output += `## Neck Types (${stats.neckTypes.size})\n`;
    const sortedNecks = Array.from(stats.neckTypes.entries()).sort((a, b) => b[1] - a[1]);
    sortedNecks.forEach(([type, count]) => {
        output += `- ${type}: ${count} models\n`;
    });
    output += '\n';

    output += `## Sleeve Types (${stats.sleeveTypes.size})\n`;
    const sortedSleeves = Array.from(stats.sleeveTypes.entries()).sort((a, b) => b[1] - a[1]);
    sortedSleeves.forEach(([type, count]) => {
        output += `- ${type}: ${count} models\n`;
    });
    output += '\n';

    output += `## Skirt Types (${stats.skirtTypes.size})\n`;
    const sortedSkirts = Array.from(stats.skirtTypes.entries()).sort((a, b) => b[1] - a[1]);
    sortedSkirts.forEach(([type, count]) => {
        output += `- ${type}: ${count} models\n`;
    });
    output += '\n';

    output += `## Model Types\n`;
    stats.combinations.forEach((count, type) => {
        output += `- ${type}: ${count} models\n`;
    });

    return output;
}

function formatCatalog(models: CategorizedModel[]) {
    let output = '# 3D Model Catalog\n\n';

    const byNeck = groupModelsBy(models, 'neck');

    byNeck.forEach((neckModels, neckType) => {
        output += `## Neck: ${neckType}\n\n`;

        const bySleeve = groupModelsBy(neckModels, 'sleeve');

        bySleeve.forEach((sleeveModels, sleeveType) => {
            if (sleeveType === 'none') {
                output += `### Top Only\n`;
                sleeveModels.forEach(model => {
                    output += `- ${model.filename}\n`;
                });
            } else {
                output += `### Sleeve: ${sleeveType}\n`;

                const bySkirt = groupModelsBy(sleeveModels, 'skirt');

                bySkirt.forEach((skirtModels, skirtType) => {
                    if (skirtType === 'none') {
                        output += `#### Top with Sleeve\n`;
                    } else {
                        output += `#### Skirt: ${skirtType}\n`;
                    }

                    skirtModels.forEach(model => {
                        output += `- ${model.filename}\n`;
                    });
                });
            }
            output += '\n';
        });
    });

    return output;
}

function generateJSON(models: CategorizedModel[]) {
    const categories = getUniqueCategories(models);

    return {
        metadata: {
            totalModels: models.length,
            generatedAt: new Date().toISOString(),
            categories
        },
        models: models.map(m => ({
            filename: m.filename,
            path: m.path,
            category: m.category,
            tags: m.tags
        }))
    };
}

// Main execution
console.log('🔍 Analyzing 3D models...\n');

const files = getAllModelFiles();
console.log(`Found ${files.length} model files\n`);

const categorized = categorizeModels(files);
console.log(`Categorized ${categorized.length} models\n`);

const stats = generateStats(categorized);
const categories = getUniqueCategories(categorized);

console.log('📊 Statistics:');
console.log(`- Neck types: ${categories.necks.length}`);
console.log(`- Sleeve types: ${categories.sleeves.length}`);
console.log(`- Skirt types: ${categories.skirts.length}`);
console.log();

// Generate outputs
console.log('📝 Generating reports...\n');

// 1. Statistics report
const statsReport = formatStats(stats);
fs.writeFileSync(path.join(OUTPUT_DIR, 'model-statistics.md'), statsReport);
console.log('✅ Generated: model-statistics.md');

// 2. Full catalog
const catalog = formatCatalog(categorized);
fs.writeFileSync(path.join(OUTPUT_DIR, 'model-catalog.md'), catalog);
console.log('✅ Generated: model-catalog.md');

// 3. JSON data
const jsonData = generateJSON(categorized);
fs.writeFileSync(
    path.join(OUTPUT_DIR, 'models-data.json'),
    JSON.stringify(jsonData, null, 2)
);
console.log('✅ Generated: models-data.json');

// 4. TypeScript constants
const tsOutput = `// Auto-generated model categories
// Generated at: ${new Date().toISOString()}

export const MODEL_CATEGORIES = ${JSON.stringify(categories, null, 2)} as const;

export const TOTAL_MODELS = ${categorized.length};

export type NeckType = ${categories.necks.map(n => `'${n}'`).join(' | ')};
export type SleeveType = ${categories.sleeves.map(s => `'${s}'`).join(' | ')};
export type SkirtType = ${categories.skirts.map(s => `'${s}'`).join(' | ')};
`;

fs.writeFileSync(path.join(process.cwd(), 'lib', 'model-categories.ts'), tsOutput);
console.log('✅ Generated: lib/model-categories.ts');

console.log('\n✨ Analysis complete!');
