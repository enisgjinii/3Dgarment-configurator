# Size Chart Feature

## Overview

Added a size chart dialog that displays the "Stitch Women Size Chart" for users to reference when selecting their garment size.

## Implementation

### Files Added/Modified

1. **`components/size-chart.tsx`** (NEW)
   - Reusable size chart dialog component
   - Uses Radix UI Dialog primitives
   - Includes a RulerIcon for visual clarity
   - Responsive design with scrollable content
   - Fallback message if image fails to load

2. **`components/configurator-controls.tsx`** (MODIFIED)
   - Imported `SizeChart` component
   - Added "Size Chart" button in the standard sizing section
   - Button appears next to the "Size" label for easy access

3. **`public/size-chart.png`** (NEW)
   - Converted from "Stitch Women Size Chart.pdf"
   - High-quality PNG image at 300 DPI
   - Accessible at `/size-chart.png`

## User Experience

### How it Works:

1. User navigates to **Step 3: Size & Fit**
2. In the **Standard sizes** tab, they see a "Size Chart" button next to the size label
3. Clicking the button opens a modal dialog with the size chart image
4. User can scroll through the chart if needed
5. Dialog can be closed by clicking the X button or clicking outside

### Features:

- ✅ Clean, accessible dialog with proper ARIA labels
- ✅ Mobile-responsive (dialog adjusts to screen size)
- ✅ Scrollable content for large images
- ✅ Graceful fallback if image doesn't load
- ✅ Visual icon (ruler) for intuitive recognition

## Future Enhancements

Consider adding:

- Multiple size charts for different garment types (men's, children's, etc.)
- Interactive size calculator based on measurements
- Unit conversion (inches/cm toggle)
- Print functionality
- Download option

## Technical Details

### Dependencies:

- `@radix-ui/react-dialog` (already installed)
- `lucide-react` (already installed)

### Image Format:

- Original: PDF
- Converted: PNG (57KB)
- Resolution: 300 DPI for print quality
- Background: White (alpha removed)

### Conversion Command Used:

```bash
sips -s format png "Stitch Women Size Chart.pdf" --out "public/size-chart.png"
```
