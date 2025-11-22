# Garment Color Fix - Implementation Summary

## Problem

The "Garment Color" picker in the configurator UI was not applying colors to the 3D garment mesh (specifically meshes named "Cloth" or "Cloth_mesh").

## Root Cause

1. **Wrong Renderer**: The app uses `BabylonViewer`, not the three.js `LazyCanvas` viewer
2. **Bad useEffect Dependencies**: The useEffect in `babylon-viewer.tsx` had compound boolean dependencies like `config && config.body && config.body.color` which don't trigger React properly
3. **Missing Config Dependency**: The effect wasn't properly watching the entire `config` object

## Changes Made

### 1. Fixed `components/babylon-viewer.tsx`

- **Line ~163-217**: Updated the `useEffect` that applies materials
  - Changed dependencies from compound booleans to `[selectedModel, config]`
  - Added proper logging (development mode only)
  - Ensured cloth mesh detection runs for all filename-based models
- **Line ~37-97**: Enhanced `applyBabylonPanelMaterial` helper
  - Added development-mode logging to track which meshes get colored
  - Better error handling

### 2. Fixed `components/garment-scene.tsx` (three.js - not currently used)

- Fixed missing `root` and `size` variable declarations in useLayoutEffect
- Added reactive effect to reapply colors when config changes
- Added logging for debugging

### 3. Fixed `components/lazy-canvas.tsx`

- Added missing `showBody` and `debugDumpMeshes` parameters to `CanvasContent` component

## How It Works Now

1. User picks a color from "Garment Color" picker → updates `config.body.color`
2. The `config` object reference changes
3. useEffect in `babylon-viewer.tsx` detects the change
4. Code searches for meshes whose name includes "cloth" (case-insensitive)
5. Finds meshes like "Cloth_mesh", "Cloth", etc.
6. Applies the selected color to those meshes using Babylon's `Color3.FromHexString()`

## Testing

### Manual Test

1. Start the dev server:

   ```bash
   pnpm dev
   # or: npm run dev
   ```

2. Open http://localhost:3000 in your browser

3. In the left sidebar, click the "Garment Color" picker

4. Select any color (e.g., red, blue, green)

5. **Expected Result**: The garment on the 3D model should immediately change to the selected color

6. Open browser DevTools Console to see logs (in development mode):
   ```
   BabylonViewer: config changed, applying colors
   BabylonViewer: found cloth meshes: ["Cloth_mesh"]
   BabylonViewer: applying color #ff0000 to cloth meshes
   BabylonViewer: applied color #ff0000 to mesh Cloth_mesh
   BabylonViewer: applied color to 1 mesh(es)
   ```

### Verify Mesh Names

To check what meshes are in a model:

```bash
cd public/models
npx gltf-transform inspect <model-name>.glb | grep -i mesh
```

## Notes

- Logs only appear in development mode (`NODE_ENV === 'development'`)
- The fix applies to any mesh whose name contains "cloth" (case-insensitive)
- If a model uses different mesh names, add them to `GARMENT_MODELS` in `lib/garment-models.ts`
