# 3D Model Rendering Fixes

## Problem Description

Some 3D garment models were showing body parts (skin, eyes, etc.) bleeding through the garment materials, creating an undesirable visual effect where the underlying body mesh was visible through what should be opaque clothing.

## Root Causes Identified

1. **Incorrect Material Transparency Settings**: Body parts were being rendered with transparency settings that interfered with garment rendering
2. **Render Order Issues**: Body parts and garments were rendering in the wrong order, causing z-fighting and see-through effects
3. **Depth Testing Problems**: Incorrect depth testing and depth writing settings were causing rendering artifacts
4. **Incomplete Body Part Detection**: The body visibility logic wasn't catching all possible body part mesh names
5. **Material Side Settings**: Some garment meshes needed double-sided rendering due to inside-out normals

## Solutions Implemented

### 1. Fixed Material Rendering Order (`components/garment-scene.tsx`)

- **Body parts**: Now render with `renderOrder = -10` (behind garments) when visible, `renderOrder = 1000` (hidden) when invisible
- **Garments**: Render with `renderOrder = 0` (default, in front of body parts)
- **Depth writing**: Body parts only write depth when fully opaque to prevent z-fighting

### 2. Enhanced Body Part Detection

Extended the body part detection patterns to include:

- Basic anatomy: `neck`, `chest`, `arm`, `hand`, `finger`, `leg`, `foot`, `toe`
- Joints: `shoulder`, `hip`, `elbow`, `knee`, `ankle`, `wrist`
- Detailed anatomy: `spine`, `pelvis`, `ribcage`, `skull`, `jaw`, `chin`
- Facial features: `forehead`, `cheek`, `nose`, `mouth`, `lip`, `ear`
- Other: `hair`, `scalp`

### 3. Improved Material Settings (`lib/garment-loader.ts`)

- **Garments**: Set to opaque by default with proper depth testing
- **Alpha testing**: Added `alphaTest = 0.1` for transparent materials to prevent artifacts
- **Depth settings**: Ensured proper `depthTest = true` and `depthWrite = true` for garments

### 4. Automatic Model Fixing (`lib/model-utils.ts`)

Created a comprehensive utility that automatically:

- Detects body vs. garment meshes based on naming patterns
- Fixes transparency settings appropriately for each mesh type
- Sets correct render orders
- Computes missing normals
- Applies double-sided rendering where needed
- Provides diagnostic information for troubleshooting

### 5. Debug and Diagnostics

Added development-mode logging that shows:

- All mesh names in each model
- Material issues detected
- Fixes applied automatically
- Before/after diagnostics

## Usage

The fixes are applied automatically when models load. For development and troubleshooting:

```javascript
// In browser console during development
testModelFixes(modelObject, 'model-name');
```

## Model-Specific Considerations

### Models with Complex Geometry

- Ruffles, flounces, and flowing elements automatically get double-sided rendering
- Cape and cowl elements are detected and handled appropriately

### Models with Transparency

- Sheer or transparent garment elements maintain transparency while preventing body bleed-through
- Alpha testing prevents transparent pixels from interfering with depth

### Models with Unusual Naming

- The system falls back to pattern matching if explicit panel names aren't available
- Unknown meshes are logged for manual review

## Testing

To test the fixes:

1. Load models that previously showed body bleed-through
2. Toggle "Show Body" on/off to verify proper hiding/showing
3. Check browser console for diagnostic information
4. Use the test utility for detailed analysis

## Performance Impact

The fixes have minimal performance impact:

- Applied once when models load
- No runtime overhead during rendering
- Diagnostic logging only in development mode

## Future Improvements

1. **Model Validation**: Add pre-processing to validate model structure
2. **Automatic Mesh Classification**: Machine learning to better classify mesh types
3. **Material Templates**: Predefined material settings for common garment types
4. **Real-time Fixes**: Dynamic adjustment based on rendering issues detected at runtime
