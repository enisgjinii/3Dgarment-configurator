# Pricing and Features Implementation Guide

## Overview

This implementation adds comprehensive pricing, pockets, patterns, colors, and sizes management to the 3D Garment Configurator. Changes include database schema updates, admin UI pages, API routes, and configurator integration.

## 🗄️ Database Changes

### New Tables

1. **`pocket_options`** - Manage pocket types and pricing
   - `id`, `name`, `description`, `price`, `is_active`
2. **`size_options`** - Manage size options with price modifiers
   - `id`, `name`, `display_order`, `price_modifier`, `is_active`
3. **`model_customization_options`** - Control which features each model supports
   - `id`, `model_id`, `allows_pockets`, `allows_patterns`, `allows_custom_colors`, `allows_sizes`

### Updated Tables

1. **`model_settings`** - Added pricing columns
   - `base_price` (DECIMAL) - Base price of the model
   - `currency` (TEXT) - Currency code (USD, EUR, GBP, etc.)

2. **`design_patterns`** - Added pricing
   - `price` (DECIMAL) - Additional cost for pattern

3. **`design_colors`** - Added pricing
   - `price` (DECIMAL) - Additional cost for premium colors

### Migration

Run the migration:

```bash
./scripts/apply-pricing-migration.sh
```

Or manually execute SQL from: `migrations/add-pricing-and-features.sql`

## 🎨 Admin Features

### New Admin Pages

1. **Pockets Management** (`/admin/dashboard/pockets`)
   - Create, edit, delete pocket options
   - Set prices for each pocket type
   - Toggle active/inactive status

2. **Sizes Management** (`/admin/dashboard/sizes`)
   - Manage size options (XS, S, M, L, XL, etc.)
   - Set price modifiers for each size
   - Control display order
   - Toggle active/inactive status

### Updated Admin Pages

1. **Models Management** (`/admin/dashboard/models`)
   - Added `base_price` and `currency` fields
   - Set default price when creating models

2. **Patterns Management** (`/admin/dashboard/patterns`)
   - Added `price` field for each pattern

3. **Colors Management** (`/admin/dashboard/colors`)
   - Added `price` field for premium colors

## 🎯 API Endpoints

### New Endpoints

#### Pockets

- `GET /api/admin/pockets` - List all pocket options
- `POST /api/admin/pockets` - Create pocket option
- `PATCH /api/admin/pockets` - Update pocket option
- `DELETE /api/admin/pockets?id={id}` - Delete pocket option

#### Sizes

- `GET /api/admin/sizes` - List all size options
- `POST /api/admin/sizes` - Create size option
- `PATCH /api/admin/sizes` - Update size option
- `DELETE /api/admin/sizes?id={id}` - Delete size option

#### Patterns (Public)

- `GET /api/patterns?active=true` - Get active patterns

#### Colors (Public)

- `GET /api/colors?active=true` - Get active colors

#### Price Calculation

- `POST /api/pricing/calculate` - Calculate total price
  ```json
  {
    "modelId": "model-123",
    "sizeId": "uuid",
    "pocketId": "uuid",
    "patternId": "uuid",
    "colorId": "uuid"
  }
  ```

## 🛠️ Configurator Updates

### New Components

1. **`PricingSelector`** (`components/pricing-selector.tsx`)
   - Displays pockets, sizes, patterns, and colors
   - Shows pricing for each option
   - Real-time price calculation
   - Price summary with breakdown

### Updated Components

1. **`ConfiguratorControls`** (`components/configurator-controls.tsx`)
   - Added Step 4: "Extras & Pricing"
   - Integrated PricingSelector
   - Updated step indicator (4 steps instead of 3)
   - Tracks selected options (pocketId, sizeId, patternId, colorId)

2. **`GarmentConfig` Type** (`lib/types/garment.ts`)
   - Added `pocketOptionId?: string | null`
   - Added `patternId?: string | null`

### New Types

**`lib/types/database.ts`** - TypeScript interfaces for:

- `ModelSettings`
- `PocketOption`
- `SizeOption`
- `DesignPattern`
- `DesignColor`
- `ModelCustomizationOptions`
- `PriceCalculation`

## 💰 Price Calculation Logic

The price is calculated as:

```
Total = Base Price + Size Modifier + Pocket Price + Pattern Price + Color Price
```

Example:

```
Base Price:      $29.99
Size (XXL):      + $5.00
Pocket (Dual):   + $8.00
Pattern (Floral): + $3.00
Color (Premium):  + $2.00
----------------------------
Total:           $47.99
```

## 🚀 Usage Flow

### Admin Workflow

1. **Setup Products**
   - Go to `/admin/dashboard/models`
   - Add/edit models with base prices

2. **Configure Options**
   - Add pocket options in `/admin/dashboard/pockets`
   - Add size options in `/admin/dashboard/sizes`
   - Add patterns with prices in `/admin/dashboard/patterns`
   - Add premium colors with prices in `/admin/dashboard/colors`

3. **Activate Options**
   - Toggle `is_active` to show/hide options in configurator

### User Workflow

1. **Step 1: Design** - Select garment model
2. **Step 2: Customize** - Choose colors and podium
3. **Step 3: Size & Fit** - Select size or enter custom measurements
4. **Step 4: Extras & Pricing** - Add pockets, patterns, premium colors
   - View real-time price updates
   - See price breakdown
   - Complete order with total price

## 📱 Responsive Design

- **Desktop**: 4-step wizard with step indicator
- **Mobile**: Bottom sheet with sections
- **Tablet**: Adaptive layout

## 🔐 Security

- RLS policies enforce admin-only access for management
- Public users can view active options only
- Price calculation validated server-side
- Authentication required for admin operations

## 🧪 Testing

### Manual Tests

1. **Admin CRUD Operations**
   - Create/edit/delete pockets, sizes, patterns, colors
   - Verify changes persist in database
   - Test active/inactive toggles

2. **Price Calculation**
   - Select different combinations of options
   - Verify price updates correctly
   - Check price breakdown accuracy

3. **Configurator Integration**
   - Test all 4 steps flow
   - Verify selected options are stored in config
   - Test mobile/desktop layouts

### API Tests

```bash
# Test price calculation
curl -X POST http://localhost:3000/api/pricing/calculate \
  -H "Content-Type: application/json" \
  -d '{
    "modelId": "model-123",
    "sizeId": "size-uuid",
    "pocketId": "pocket-uuid"
  }'
```

## 📝 Default Data

The migration includes default data:

**Pocket Options:**

- No Pocket ($0.00)
- Single Chest Pocket ($5.00)
- Dual Side Pockets ($8.00)
- Zippered Pocket ($10.00)

**Size Options:**

- XS, S, M, L, XL ($0.00)
- XXL (+$5.00)
- 3XL (+$10.00)
- 4XL (+$15.00)
- 5XL (+$20.00)

**Models:**

- All existing models set to $29.99 base price

## 🐛 Troubleshooting

### TypeScript Errors

The API routes may show TypeScript errors about database types. This is expected until Supabase types are regenerated:

```bash
npx supabase gen types typescript --project-id YOUR_PROJECT_ID > lib/supabase/types.ts
```

### Migration Issues

If the automated migration fails:

1. Open Supabase Dashboard > SQL Editor
2. Copy contents of `migrations/add-pricing-and-features.sql`
3. Run manually

### Missing Options in Configurator

1. Check if options are marked as `is_active = true`
2. Verify API endpoints return data
3. Check browser console for errors

## 🔄 Future Enhancements

- Bulk import/export for options
- Currency conversion
- Discount codes/coupons
- Volume pricing tiers
- Seasonal pricing
- A/B testing for prices
- Analytics dashboard for popular options

## 📚 Related Files

- `migrations/add-pricing-and-features.sql` - Database migration
- `lib/types/database.ts` - TypeScript types
- `components/pricing-selector.tsx` - Pricing UI component
- `components/configurator-controls.tsx` - Updated configurator
- `app/api/pricing/calculate/route.ts` - Price calculation endpoint
- `app/api/admin/pockets/route.ts` - Pockets management API
- `app/api/admin/sizes/route.ts` - Sizes management API
- `app/admin/dashboard/pockets/page.tsx` - Pockets admin UI
- `app/admin/dashboard/sizes/page.tsx` - Sizes admin UI

## ✅ Checklist

- [x] Database schema updated
- [x] Migration script created
- [x] Admin pages for pockets
- [x] Admin pages for sizes
- [x] Admin pages updated (models, patterns, colors)
- [x] API routes for CRUD operations
- [x] Price calculation API
- [x] PricingSelector component
- [x] Configurator integration
- [x] Navigation updated
- [x] TypeScript types defined
- [x] Documentation created

## 🎉 Summary

This implementation provides a complete pricing and customization system with:

- 4 new/updated database tables
- 8+ new API endpoints
- 2 new admin pages
- 3 updated admin pages
- 1 new configurator component
- Real-time price calculation
- Full CRUD operations
- Responsive design
- Production-ready security

All changes are backward compatible and can be deployed incrementally.
