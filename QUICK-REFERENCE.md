# 3D Model Categorization - Quick Reference

## 📊 At a Glance

| Metric                | Value         |
| --------------------- | ------------- |
| **Total Models**      | 1,574         |
| **Neck Types**        | 14            |
| **Sleeve Types**      | 12            |
| **Skirt Types**       | 16            |
| **Full Dresses**      | 1,452 (92.2%) |
| **Tops with Sleeves** | 108 (6.9%)    |
| **Tops Only**         | 14 (0.9%)     |

## 🚀 Quick Start

### View the Browser

```bash
npm run dev
# Navigate to: http://localhost:3000/models
```

### Regenerate Files

```bash
npx tsx scripts/analyze-models.ts
```

### View Statistics

```bash
cat public/model-statistics.md
```

## 📁 Key Files

| File                           | Purpose        | Size |
| ------------------------------ | -------------- | ---- |
| `lib/model-categorizer.ts`     | Core algorithm | 6.4K |
| `public/models-data.json`      | Runtime data   | 726K |
| `components/model-browser.tsx` | UI component   | -    |
| `public/model-catalog.md`      | Full catalog   | 111K |

## 🎯 Common Tasks

### Filter Models in Code

```typescript
import { filterModels } from '@/lib/model-categorizer';
import modelsData from '@/public/models-data.json';

const vneckModels = filterModels(modelsData.models, {
  neck: 'vneck',
});
```

### Search Models

```typescript
import { searchModels } from '@/lib/model-categorizer';

const results = searchModels(modelsData.models, 'pleated');
```

### Group Models

```typescript
import { groupModelsBy } from '@/lib/model-categorizer';

const byNeck = groupModelsBy(modelsData.models, 'neck');
```

## 🏷️ Categories

### Neck Types (14)

```
asymmetrical, bateau, cowl, halter, highneck, illusion, jewel,
offshoulder, scoop, spaghetti, square, sweetheart, tube, vneck
```

### Sleeve Types (12)

```
bell, bishop, cowl, flounce, lantern, peasant, puffed, ruffle,
shorterwaterfall, sleeveless, slit, waterfall
```

### Skirt Types (16)

```
cake, draped, drawstring, fishtail, flamenco, fullpleated, gore,
gypsy, knot, maxifullcircle, midifullcircle, minifullcircle,
pleated, ruched, ruffle
```

## 🔍 Naming Pattern

```
neck-{type}_sleeve-{type}_skirt-{type}.gltf
```

**Examples:**

- `neck-vneck_sleeve-bell_skirt-pleated.gltf` ✅
- `neck-scoop_sleeve-sleeveless_only.gltf` ✅
- `neck-halter_only.gltf` ✅

## 📈 Top Categories

### Most Common Necks

1. asymmetrical (183)
2. highneck (181)
3. jewel (181)
4. scoop (181)
5. vneck (181)

### Most Common Sleeves

1. sleeveless (210)
2. flounce (136)
3. bell (135)
4. lantern (135)
5. slit (135)

### Most Common Skirts

1. draped (104)
2. fishtail (104)
3. gore (104)
4. maxifullcircle (104)
5. midifullcircle (104)

## 🎨 UI Features

- ✅ Search by text
- ✅ Filter by neck (14 options)
- ✅ Filter by sleeve (12 options)
- ✅ Filter by skirt (16 options)
- ✅ Filter by type (3 options)
- ✅ Real-time results
- ✅ Responsive design

## 🔧 API Functions

```typescript
// Parse filename
parseModelFilename(filename: string): ModelCategory | null

// Categorize models
categorizeModels(filenames: string[]): CategorizedModel[]

// Filter models
filterModels(models, filters): CategorizedModel[]

// Search models
searchModels(models, query: string): CategorizedModel[]

// Group models
groupModelsBy(models, attribute): Map<string, CategorizedModel[]>

// Generate stats
generateStats(models): ModelStats

// Get unique categories
getUniqueCategories(models): { necks, sleeves, skirts }
```

## 📝 TypeScript Types

```typescript
type NeckType = 'asymmetrical' | 'bateau' | ...;
type SleeveType = 'bell' | 'bishop' | ...;
type SkirtType = 'cake' | 'draped' | ...;

interface ModelCategory {
  neck: string;
  sleeve: string;
  skirt: string;
  type: 'top-only' | 'top-with-sleeve' | 'full-dress';
}

interface CategorizedModel {
  filename: string;
  path: string;
  category: ModelCategory;
  tags: string[];
}
```

## 🔄 Workflow

```
Add Models → Run Script → Files Generated → Use in App
    ↓            ↓              ↓              ↓
public/     analyze-      JSON/MD/TS    ModelBrowser
models/     models.ts     files         component
```

## 📚 Documentation

- `MODEL-CATEGORIZATION-SUMMARY.md` - Complete overview
- `MODEL-FILES-OVERVIEW.md` - File details
- `public/model-statistics.md` - Statistics
- `public/model-catalog.md` - Full catalog
- `QUICK-REFERENCE.md` - This file

## 💡 Tips

1. **Adding Models**: Follow naming convention strictly
2. **Regenerating**: Run script after adding new models
3. **Searching**: Use tags for better results
4. **Filtering**: Combine multiple filters for precision
5. **Performance**: JSON file is optimized for runtime

## 🎯 Use Cases

- 🛍️ E-commerce product browsing
- 🎨 Design tool model selection
- 📦 Asset inventory management
- 📊 Collection analytics
- 🔍 Quick model lookup

---

**Last Updated**: 2025-11-07  
**Total Models**: 1,574  
**System Version**: 1.0
