# 3D Model Auto-Categorization System

## Overview

This system automatically categorizes and organizes 3D garment models based on their naming conventions. It provides a comprehensive algorithm for parsing, filtering, searching, and browsing your model collection.

## 📊 Statistics

- **Total Models**: 1,574
- **Neck Types**: 14 unique styles
- **Sleeve Types**: 12 unique styles
- **Skirt Types**: 16 unique styles
- **Model Combinations**: 1,452 full dresses, 108 tops with sleeves, 14 tops only

## 🏗️ Architecture

### Core Components

1. **Model Categorizer** (`lib/model-categorizer.ts`)
   - Parses model filenames using pattern matching
   - Extracts neck, sleeve, and skirt attributes
   - Generates searchable tags
   - Provides filtering and grouping functions

2. **Analysis Script** (`scripts/analyze-models.ts`)
   - Scans the models directory
   - Generates statistics and reports
   - Creates JSON data file for runtime use
   - Exports TypeScript type definitions

3. **Model Browser** (`components/model-browser.tsx`)
   - Interactive UI for browsing models
   - Real-time filtering by category
   - Search functionality
   - Responsive card-based layout

## 📁 Generated Files

### 1. `model-statistics.md`

Comprehensive statistics about your model collection:

- Total counts
- Breakdown by neck, sleeve, and skirt types
- Model type distribution

### 2. `model-catalog.md`

Hierarchical catalog organized by:

- Neck type → Sleeve type → Skirt type
- Easy navigation through the entire collection

### 3. `models-data.json`

Runtime data file containing:

```json
{
  "metadata": {
    "totalModels": 1574,
    "generatedAt": "2025-11-07T10:08:33.561Z",
    "categories": {
      "necks": [...],
      "sleeves": [...],
      "skirts": [...]
    }
  },
  "models": [...]
}
```

### 4. `lib/model-categories.ts`

TypeScript constants and types:

```typescript
export type NeckType = 'asymmetrical' | 'bateau' | ...;
export type SleeveType = 'bell' | 'bishop' | ...;
export type SkirtType = 'cake' | 'draped' | ...;
```

## 🎯 Naming Convention

Models follow this pattern:

```
neck-{neckType}_sleeve-{sleeveType}_skirt-{skirtType}.gltf
```

Examples:

- `neck-vneck_sleeve-bell_skirt-pleated.gltf` - Full dress
- `neck-scoop_sleeve-sleeveless_only.gltf` - Top with sleeve
- `neck-halter_only.gltf` - Top only

## 🔍 Category Breakdown

### Neck Types (14)

- asymmetrical (183 models)
- highneck (181 models)
- jewel (181 models)
- scoop (181 models)
- vneck (181 models)
- bateau (179 models)
- square (167 models)
- illusion (136 models)
- cowl (105 models)
- halter, offshoulder, spaghetti, sweetheart, tube (16 each)

### Sleeve Types (12)

- sleeveless (210 models)
- flounce (136 models)
- bell, lantern, slit (135 each)
- cowl (132 models)
- bishop (122 models)
- peasant, puffed (120 each)
- shorterwaterfall (106 models)
- waterfall (105 models)
- ruffle (104 models)

### Skirt Types (16)

Most skirt types have ~104 models each:

- draped, fishtail, gore
- maxifullcircle, midifullcircle, minifullcircle
- pleated, ruched, ruffle
- drawstring, flamenco, fullpleated
- knot, cake
- gypsy (5 models)

## 🚀 Usage

### Running the Analysis

```bash
npx tsx scripts/analyze-models.ts
```

This will regenerate all categorization files.

### Using the Categorizer in Code

```typescript
import { categorizeModels, filterModels, searchModels } from '@/lib/model-categorizer';

// Categorize models
const models = categorizeModels(filenames);

// Filter by criteria
const filtered = filterModels(models, {
  neck: 'vneck',
  sleeve: 'bell',
  type: 'full-dress',
});

// Search
const results = searchModels(models, 'pleated');
```

### Using the Browser Component

```tsx
import { ModelBrowser } from '@/components/model-browser';

export default function Page() {
  return <ModelBrowser />;
}
```

Access at: `/models`

## 🎨 Features

### Filtering

- Filter by neck type
- Filter by sleeve type
- Filter by skirt type
- Filter by model type (top-only, top-with-sleeve, full-dress)

### Search

- Search by filename
- Search by tags
- Search by any category attribute

### Grouping

- Group models by any attribute
- Hierarchical organization
- Statistical analysis

### Export Formats

- Markdown reports
- JSON data
- TypeScript types
- Interactive UI

## 🔧 API Reference

### Core Functions

#### `parseModelFilename(filename: string)`

Extracts category information from filename.

#### `categorizeModel(filename: string, basePath?: string)`

Returns a categorized model object.

#### `categorizeModels(filenames: string[], basePath?: string)`

Categorizes multiple models at once.

#### `filterModels(models, filters)`

Filters models by criteria.

#### `searchModels(models, query)`

Searches models by text query.

#### `groupModelsBy(models, attribute)`

Groups models by a specific attribute.

#### `generateStats(models)`

Generates statistical analysis.

#### `getUniqueCategories(models)`

Returns unique values for each category.

## 📈 Statistics Summary

| Category          | Count | Most Common                     |
| ----------------- | ----- | ------------------------------- |
| Neck Types        | 14    | asymmetrical (183)              |
| Sleeve Types      | 12    | sleeveless (210)                |
| Skirt Types       | 16    | draped/fishtail/gore (104 each) |
| Full Dresses      | 1,452 | 92.2% of total                  |
| Tops with Sleeves | 108   | 6.9% of total                   |
| Tops Only         | 14    | 0.9% of total                   |

## 🎯 Use Cases

1. **E-commerce**: Browse and filter garment models for product pages
2. **Design Tools**: Select models based on specific attributes
3. **Inventory Management**: Track and organize model assets
4. **Analytics**: Understand model distribution and gaps
5. **Search**: Quickly find models matching criteria

## 🔄 Updating

When new models are added:

1. Place them in `public/models/` following the naming convention
2. Run `npx tsx scripts/analyze-models.ts`
3. All files will be regenerated automatically

## 📝 Notes

- Models are automatically categorized based on filename patterns
- The system is case-insensitive for searches
- All generated files are git-trackable
- The JSON data file is used by the browser component at runtime
- TypeScript types provide compile-time safety

## 🎉 Benefits

✅ **Automated**: No manual categorization needed
✅ **Type-Safe**: Full TypeScript support
✅ **Searchable**: Fast text-based search
✅ **Filterable**: Multiple filter criteria
✅ **Scalable**: Handles thousands of models
✅ **Maintainable**: Single source of truth
✅ **Interactive**: User-friendly browser UI
✅ **Documented**: Auto-generated reports

---

Generated by the 3D Model Auto-Categorization System
