# 3D Model Selector - User Guide

## Overview

A searchable dropdown has been added to the Design tab that allows users to quickly browse and select from all available 3D models in the collection.

## Location

The model selector appears at the top of the **Design** tab (Step 1) in the configurator, above the individual neck/sleeve/skirt design options.

## Features

### 1. **Quick Access**

- Dropdown button shows the currently selected model
- Click to open a searchable list of all available models

### 2. **Smart Search**

- Type to filter models by name
- Search works across neck type, sleeve style, and skirt design
- Real-time filtering as you type

### 3. **Organized by Neck Type**

- Models are grouped by neck design (Asymmetrical, Bateau, Cowl, etc.)
- Easy to browse within each category
- Alphabetically sorted for quick navigation

### 4. **Model Information**

- Each model shows:
  - Neck style
  - Sleeve style
  - Skirt design (if applicable)
- Formatted in an easy-to-read display name

### 5. **Visual Feedback**

- Selected model is highlighted in purple
- Checkmark indicates current selection
- Hover effects for better UX

## How to Use

### Desktop

1. Navigate to the **Design** tab in the configurator sidebar
2. Look for "Quick Model Selection" card at the top
3. Click the dropdown button
4. Either:
   - Scroll through the grouped list
   - Type in the search box to filter
5. Click on any model to select it
6. The 3D viewer updates immediately

### Mobile

1. Open the bottom sheet by tapping the navigation
2. Go to the **Design** step
3. Scroll to find "Quick Model Selection"
4. Tap the dropdown button
5. Search or browse to find your model
6. Tap to select

## Model Naming Convention

Models follow this pattern:

```
neck-[TYPE]_sleeve-[TYPE]_skirt-[TYPE].gltf
```

Examples:

- `neck-scoop_sleeve-ruffle_skirt-drawstring.gltf`
- `neck-vneck_sleeve-bell_skirt-maxifullcircle.gltf`
- `neck-halter_sleeve-sleeveless_only.gltf` (top only, no skirt)

## Display Format

The selector converts technical filenames into readable names:

| Filename                                           | Display Name                    |
| -------------------------------------------------- | ------------------------------- |
| `neck-scoop_sleeve-ruffle_skirt-drawstring.gltf`   | Scoop • Ruffle • Drawstring     |
| `neck-vneck_sleeve-bell_skirt-maxifullcircle.gltf` | Vneck • Bell • Maxi Full Circle |
| `neck-halter_sleeve-sleeveless_only.gltf`          | Halter • Sleeveless             |

## Integration with Existing Features

### Works With:

- ✅ Color customization (Step 2)
- ✅ Size selection (Step 3)
- ✅ Auto-rotate toggle
- ✅ Show/hide body toggle
- ✅ All performance optimizations

### Complements:

- Individual neck/sleeve/skirt selectors below
- Users can either:
  - Pick a complete model from the dropdown, OR
  - Build custom combinations using individual selectors

## Technical Details

### Files Modified

- `components/garment-configurator.tsx` - Added model state management
- `components/modern-configurator-controls.tsx` - Integrated selector in Design tab

### Files Created

- `components/model-selector.tsx` - Main selector component

### Dependencies

- Uses existing shadcn/ui components:
  - `Command` - For searchable list
  - `Popover` - For dropdown behavior
  - `Button` - For trigger button
- Reads from `lib/model-files.json` - Complete model list

## Performance

- **Lazy Loading**: Dropdown content only renders when opened
- **Efficient Search**: Client-side filtering with no API calls
- **Optimized Rendering**: Only visible items are rendered
- **Memory Efficient**: Models are grouped and filtered on-demand

## Accessibility

- ✅ Keyboard navigation support
- ✅ Screen reader friendly
- ✅ ARIA labels and roles
- ✅ Focus management
- ✅ Escape key to close

## Future Enhancements

Potential improvements:

1. **Thumbnails**: Add preview images for each model
2. **Favorites**: Allow users to save favorite models
3. **Recent**: Show recently selected models
4. **Filters**: Add filters for specific features (e.g., "only sleeveless")
5. **Recommendations**: Suggest similar models
6. **Categories**: Add more grouping options (by sleeve, by skirt, etc.)

## Troubleshooting

### Dropdown doesn't open

- Check if JavaScript is enabled
- Verify no console errors
- Try refreshing the page

### Search not working

- Clear the search box and try again
- Check spelling
- Try searching for partial names

### Model doesn't load

- Check browser console for errors
- Verify the model file exists in `/public/models/`
- Try selecting a different model

## Support

For issues or questions:

1. Check browser console for errors
2. Verify all model files are present
3. Test with different browsers
4. Check network tab for failed requests
