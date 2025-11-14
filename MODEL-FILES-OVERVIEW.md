# 3D Model Files Overview

## 📂 Generated Files

### Core Algorithm Files

#### `lib/model-categorizer.ts` (6.4K)

**Purpose**: Core categorization algorithm

**Functions**:

- `parseModelFilename()` - Extract category from filename
- `categorizeModel()` - Categorize single model
- `categorizeModels()` - Batch categorization
- `filterModels()` - Filter by criteria
- `searchModels()` - Text search
- `groupModelsBy()` - Group by attribute
- `generateStats()` - Statistical analysis
- `getUniqueCategories()` - Get unique values

**Interfaces**:

```typescript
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

---

#### `lib/model-categories.ts` (1.4K)

**Purpose**: Auto-generated TypeScript types and constants

**Exports**:

```typescript
export const MODEL_CATEGORIES = {
  necks: [...],    // 14 types
  sleeves: [...],  // 12 types
  skirts: [...]    // 16 types
}

export const TOTAL_MODELS = 1574;

export type NeckType = 'asymmetrical' | 'bateau' | ...;
export type SleeveType = 'bell' | 'bishop' | ...;
export type SkirtType = 'cake' | 'draped' | ...;
```

---

### Data Files

#### `public/models-data.json` (726K)

**Purpose**: Runtime data for all categorized models

**Structure**:

```json
{
  "metadata": {
    "totalModels": 1574,
    "generatedAt": "2025-11-07T10:08:33.561Z",
    "categories": {
      "necks": ["asymmetrical", "bateau", ...],
      "sleeves": ["bell", "bishop", ...],
      "skirts": ["cake", "draped", ...]
    }
  },
  "models": [
    {
      "filename": "neck-vneck_sleeve-bell_skirt-pleated.gltf",
      "path": "/models/neck-vneck_sleeve-bell_skirt-pleated.gltf",
      "category": {
        "neck": "vneck",
        "sleeve": "bell",
        "skirt": "pleated",
        "type": "full-dress"
      },
      "tags": [
        "neck:vneck", "vneck",
        "sleeve:bell", "bell",
        "skirt:pleated", "pleated",
        "full-dress"
      ]
    },
    // ... 1573 more models
  ]
}
```

**Usage**: Imported by React components for runtime filtering and display

---

### Documentation Files

#### `public/model-statistics.md` (1.1K)

**Purpose**: Statistical overview of model collection

**Contents**:

- Total model count
- Neck types distribution (14 types)
- Sleeve types distribution (12 types)
- Skirt types distribution (16 types)
- Model type breakdown

**Sample**:

```markdown
## Neck Types (14)

- asymmetrical: 183 models
- highneck: 181 models
- jewel: 181 models
  ...
```

---

#### `public/model-catalog.md` (111K)

**Purpose**: Complete hierarchical catalog of all models

**Organization**:

```
Neck Type
  └─ Sleeve Type
      └─ Skirt Type
          └─ Model Files
```

**Sample**:

```markdown
## Neck: vneck

### Sleeve: bell

#### Skirt: pleated

- neck-vneck_sleeve-bell_skirt-pleated.gltf
- neck-vneck_sleeve-bell_skirt-pleated.glb.bin

#### Skirt: ruched

- neck-vneck_sleeve-bell_skirt-ruched.gltf
  ...
```

---

### UI Components

#### `components/model-browser.tsx`

**Purpose**: Interactive model browser component

**Features**:

- Search by text
- Filter by neck type (14 options)
- Filter by sleeve type (12 options)
- Filter by skirt type (16 options)
- Filter by model type (3 options)
- Real-time results (1574 models)
- Card-based display
- Responsive layout

**Props**: None (uses imported JSON data)

---

#### `app/models/page.tsx`

**Purpose**: Next.js page for model browser

**Route**: `/models`

**Content**: Renders `<ModelBrowser />` component

---

### Scripts

#### `scripts/analyze-models.ts`

**Purpose**: Analysis and generation script

**Actions**:

1. Scans `public/models/` directory
2. Categorizes all model files
3. Generates statistics
4. Creates catalog
5. Exports JSON data
6. Generates TypeScript types

**Run**: `npx tsx scripts/analyze-models.ts`

**Output**:

- ✅ model-statistics.md
- ✅ model-catalog.md
- ✅ models-data.json
- ✅ lib/model-categories.ts

---

## 📊 File Size Summary

| File                   | Size | Type | Purpose            |
| ---------------------- | ---- | ---- | ------------------ |
| `models-data.json`     | 726K | Data | Runtime model data |
| `model-catalog.md`     | 111K | Docs | Full catalog       |
| `model-categorizer.ts` | 6.4K | Code | Core algorithm     |
| `model-statistics.md`  | 1.1K | Docs | Statistics         |
| `model-categories.ts`  | 1.4K | Code | Types & constants  |

**Total**: ~845K of generated files

---

## 🔄 Data Flow

```
┌─────────────────────┐
│  public/models/     │
│  (1574 .gltf files) │
└──────────┬──────────┘
           │
           ▼
┌─────────────────────────┐
│ scripts/analyze-models  │
│ (Scans & categorizes)   │
└──────────┬──────────────┘
           │
           ├──────────────────────┐
           │                      │
           ▼                      ▼
┌──────────────────┐    ┌─────────────────┐
│ models-data.json │    │ model-*.md      │
│ (Runtime data)   │    │ (Documentation) │
└────────┬─────────┘    └─────────────────┘
         │
         ▼
┌──────────────────┐
│ ModelBrowser     │
│ (React UI)       │
└──────────────────┘
         │
         ▼
┌──────────────────┐
│ /models page     │
│ (User interface) │
└──────────────────┘
```

---

## 🎯 Quick Access

### View Statistics

```bash
cat public/model-statistics.md
```

### View Catalog

```bash
cat public/model-catalog.md | less
```

### Query JSON Data

```bash
cat public/models-data.json | jq '.metadata'
```

### Regenerate All Files

```bash
npx tsx scripts/analyze-models.ts
```

### View in Browser

Navigate to: `http://localhost:3000/models`

---

## 📈 Model Distribution

### By Type

- **Full Dresses**: 1,452 (92.2%)
- **Tops with Sleeves**: 108 (6.9%)
- **Tops Only**: 14 (0.9%)

### Top 5 Neck Types

1. asymmetrical - 183 models
2. highneck - 181 models
3. jewel - 181 models
4. scoop - 181 models
5. vneck - 181 models

### Top 5 Sleeve Types

1. sleeveless - 210 models
2. flounce - 136 models
3. bell - 135 models
4. lantern - 135 models
5. slit - 135 models

### Top 5 Skirt Types

1. draped - 104 models
2. fishtail - 104 models
3. gore - 104 models
4. maxifullcircle - 104 models
5. midifullcircle - 104 models

---

## 🔍 Search Examples

### Find all V-neck models

```typescript
filterModels(models, { neck: 'vneck' });
// Returns: 181 models
```

### Find sleeveless dresses

```typescript
filterModels(models, {
  sleeve: 'sleeveless',
  type: 'full-dress',
});
```

### Search for "pleated"

```typescript
searchModels(models, 'pleated');
// Returns: All models with pleated skirts
```

### Group by neck type

```typescript
groupModelsBy(models, 'neck');
// Returns: Map with 14 groups
```

---

## 🎨 UI Features

### Filters

- ✅ Text search
- ✅ Neck type dropdown (14 options)
- ✅ Sleeve type dropdown (12 options)
- ✅ Skirt type dropdown (16 options)
- ✅ Model type dropdown (3 options)
- ✅ Clear all filters button

### Display

- ✅ Card-based layout
- ✅ Responsive grid (1/2/3 columns)
- ✅ Model filename
- ✅ Category badges
- ✅ Type indicator
- ✅ Result count
- ✅ Hover effects

### Performance

- ✅ Memoized filtering
- ✅ Efficient search
- ✅ No API calls needed
- ✅ Instant results

---

## 📝 Maintenance

### Adding New Models

1. Add files to `public/models/` following naming convention
2. Run: `npx tsx scripts/analyze-models.ts`
3. All files regenerate automatically

### Naming Convention

```
neck-{type}_sleeve-{type}_skirt-{type}.gltf
neck-{type}_sleeve-{type}_only.gltf
neck-{type}_only.gltf
```

### Supported Extensions

- `.gltf` - Text-based format
- `.glb` - Binary format
- `.bin` - Binary data (paired with .gltf)

---

Generated: 2025-11-07
Total Models: 1,574
Total Files: 5 generated files
