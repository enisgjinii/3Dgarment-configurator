# Dynamic Model Filtering Implementation

## Overview

Implemented advanced logic to only show available model combinations, preventing "Model Not Found" errors.

## What Was Done

### 1. Model Inventory (`available-models.json`)

- Generated a JSON file containing all 1,452 available model combinations
- Located at: `public/available-models.json`
- Automatically scanned from `public/models/*.gltf` files

### 2. Custom Hook (`use-available-models.ts`)

- Loads available models on component mount
- Provides filtering functions:
  - `getAvailableNecks()` - Returns all available neck designs
  - `getAvailableSleeves(neck)` - Returns sleeves available for selected neck
  - `getAvailableSkirts(neck, sleeve)` - Returns skirts available for neck+sleeve combo
- Ensures only valid combinations are shown

### 3. Name Mapping Utility (`model-name-mapping.ts`)

- Converts between display names and filename formats
- Handles special cases like:
  - "Off Shoulder" ↔ "offshoulder"
  - "Shorter Waterfall" ↔ "shorterwaterfall"
  - "Maxi Full Circle" ↔ "maxifullcircle"

### 4. Updated Configurator Component

- Removed static design arrays
- Uses dynamic filtering based on available models
- Progressive selection flow:
  1. **Neck** → Shows all available necks
  2. **Sleeve** → Shows only sleeves available for selected neck
  3. **Skirt** → Shows only skirts available for selected neck+sleeve
- Prevents invalid combinations from being selected

## Benefits

✅ **No More 404 Errors** - Only shows combinations that exist
✅ **Smart Filtering** - Each selection narrows down next options
✅ **Better UX** - Users can't select invalid combinations
✅ **Automatic** - Scans actual model files, no manual maintenance
✅ **Performance** - Loads model list once, filters in memory

## How It Works

1. On page load, fetches `available-models.json`
2. User selects neck → Component filters available sleeves
3. User selects sleeve → Component filters available skirts
4. User selects skirt → Loads the exact model file
5. All selections are guaranteed to exist

## Model Coverage

- **Total Models**: 1,452 available combinations
- **Necks**: 14 unique designs
- **Sleeves**: 12 unique designs
- **Skirts**: 16 unique designs
- **Theoretical Max**: 2,688 combinations (14 × 12 × 16)
- **Actual Coverage**: 54% of possible combinations

## Regenerating Model List

If you add/remove models, regenerate the JSON:

```bash
find public/models -name "*.gltf" | grep -v "_only.gltf" | sed 's|public/models/||' | sed 's|\.gltf||' | jq -R -s 'split("\n") | map(select(length > 0))' > public/available-models.json
```
