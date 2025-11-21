# 🎨 Visual Guide - Complete Pricing System

## 📸 What You'll See

### Admin Panel - New Pages

#### 1. Pockets Management (`/admin/dashboard/pockets`)

```
┌─────────────────────────────────────────────┐
│  Pocket Options Management                  │
│  Manage pocket options and pricing          │
│                                [+ Add]       │
├─────────────────────────────────────────────┤
│  Pocket Options                             │
│  4 pocket options available                 │
│                                             │
│  Name                 Price      Status     │
│  ─────────────────────────────────────────  │
│  No Pocket           $0.00      ⬤ Active   │
│  Single Chest        $5.00      ⬤ Active   │
│  Dual Side Pockets   $8.00      ⬤ Active   │
│  Zippered Pocket    $10.00      ⬤ Active   │
└─────────────────────────────────────────────┘
```

#### 2. Sizes Management (`/admin/dashboard/sizes`)

```
┌─────────────────────────────────────────────┐
│  Size Options Management                    │
│  Manage size options and price modifiers    │
│                                [+ Add]       │
├─────────────────────────────────────────────┤
│  Size Options                               │
│  9 size options available                   │
│                                             │
│  Order  Name  Price Modifier   Status       │
│  ─────────────────────────────────────────  │
│    1     XS      +$0.00        ⬤ Active    │
│    2     S       +$0.00        ⬤ Active    │
│    3     M       +$0.00        ⬤ Active    │
│    4     L       +$0.00        ⬤ Active    │
│    5     XL      +$0.00        ⬤ Active    │
│    6     XXL     +$5.00        ⬤ Active    │
│    7     3XL    +$10.00        ⬤ Active    │
│    8     4XL    +$15.00        ⬤ Active    │
│    9     5XL    +$20.00        ⬤ Active    │
└─────────────────────────────────────────────┘
```

#### 3. Models - Updated with Pricing

```
┌─────────────────────────────────────────────┐
│  Add Model                                  │
├─────────────────────────────────────────────┤
│  Model ID:    [model-123_____________]      │
│  Model Name:  [Summer T-Shirt________]      │
│  Category:    [t-shirt______________]       │
│                                             │
│  Base Price:  [29.99]  Currency: [USD ▼]   │
│                                             │
│  [Upload 3D File]                          │
│                                             │
│               [Cancel]  [Create]            │
└─────────────────────────────────────────────┘
```

### Configurator - New Step 4

#### Desktop View

```
┌──────────────────────────────────────────────────────────┐
│  ① ──────── ② ──────── ③ ──────── ④                    │
│  Design   Customize    Size      Extras                  │
│                                   ●                       │
├──────────────────────────────────────────────────────────┤
│                                                           │
│  Step 4: Extras & Pricing                                │
│  Add pockets, patterns, and premium features             │
│                                                           │
│  Pocket Options                                          │
│  ┌──────────────────────────────────────┐               │
│  │ No Pocket                      $0.00 │               │
│  │ ✓ Single Chest Pocket          $5.00 │ ← Selected    │
│  │ Dual Side Pockets              $8.00 │               │
│  │ Zippered Pocket               $10.00 │               │
│  └──────────────────────────────────────┘               │
│                                                           │
│  Size                                                    │
│  ┌────┬────┬────┬────┬────┬─────┬─────┬─────┬─────┐   │
│  │ XS │ S  │ M  │ L  │ XL │ XXL │3XL │4XL │5XL │   │
│  │    │    │    │ ●  │    │+$5  │+$10│+$15│+$20│   │
│  └────┴────┴────┴────┴────┴─────┴─────┴─────┴─────┘   │
│                                                           │
│  Patterns                                                │
│  ┌──────┬──────┬──────┬──────┐                          │
│  │[IMG] │[IMG] │[IMG] │[IMG] │                          │
│  │Solid │Floral│Plaid │Dots  │                          │
│  │$0.00 │ ✓$3  │$3.00 │$3.00 │                          │
│  └──────┴──────┴──────┴──────┘                          │
│                                                           │
│  Premium Colors                                          │
│  ┌───┬───┬───┬───┬───┬───┬───┬───┐                     │
│  │ ● │ ● │ ● │ ● │ ● │ ● │ ● │ ● │                     │
│  │Red│Blu│Grn│Yel│Prp│Org│Pnk│Gld│                     │
│  │$0 │$0 │$0 │$2 │$2 │$2 │$2 │ ✓$2│                     │
│  └───┴───┴───┴───┴───┴───┴───┴───┘                     │
│                                                           │
│  ┌───────────────────────────────────────┐              │
│  │ Price Summary                         │              │
│  ├───────────────────────────────────────┤              │
│  │ Base Price               $29.99       │              │
│  │ Size: L                   $0.00       │              │
│  │ Pocket: Single Chest      $5.00       │              │
│  │ Pattern: Floral           $3.00       │              │
│  │ Color: Premium Gold       $2.00       │              │
│  │ ─────────────────────────────────     │              │
│  │ Total                    $39.99 USD   │              │
│  └───────────────────────────────────────┘              │
│                                                           │
│  [ ← Back ]                    [ Complete ✓ ]           │
│                                                           │
└──────────────────────────────────────────────────────────┘
```

#### Mobile View

```
┌─────────────────────────────┐
│                             │
│     [3D Model Viewer]       │
│                             │
└─────────────────────────────┘
┌─────────────────────────────┐
│  ⚙️    🎨    📏    ✨      │ ← Bottom Nav
│  Model Color Size Extras    │
└─────────────────────────────┘

When "Extras" tapped:
┌─────────────────────────────┐
│  Extras & Pricing       ✕   │
├─────────────────────────────┤
│                             │
│  Pocket Options             │
│  • No Pocket         $0.00  │
│  ✓ Single Chest      $5.00  │
│  • Dual Side         $8.00  │
│  • Zippered         $10.00  │
│                             │
│  Size                       │
│  XS  S  M  [L]  XL  XXL     │
│                             │
│  💰 Total: $39.99 USD       │
│                             │
└─────────────────────────────┘
```

## 🎨 Color Coding

### Admin Panel

- 🟢 Active items - Shown in configurator
- 🔴 Inactive items - Hidden from users
- 🔵 New items - Recently added
- ⚪ Default items - Came with system

### Configurator

- 🟦 Selected options - Blue highlight
- ⬜ Available options - White/outline
- 🟥 Invalid selections - Red border
- 💰 Price changes - Animated update

## 🎯 User Flow Visualization

```
User Opens Configurator
         ↓
┌────────────────────┐
│   Step 1: Design   │ ← Choose garment model
└────────────────────┘
         ↓
┌────────────────────┐
│ Step 2: Customize  │ ← Pick colors & podium
└────────────────────┘
         ↓
┌────────────────────┐
│ Step 3: Size & Fit │ ← Select size or custom
└────────────────────┘
         ↓
┌────────────────────┐
│ Step 4: Extras     │ ← NEW! Add options
│                    │   • Select pocket
│    💰 Real-time    │   • Choose size
│    Price Display   │   • Add pattern
│                    │   • Pick premium color
│    Breakdown:      │
│    Base:   $29.99  │   ← See price update
│    Extras: $10.00  │     as you select
│    ─────────────   │
│    Total:  $39.99  │
└────────────────────┘
         ↓
    [ Complete! ]
    Save or Export
```

## 🔄 Admin Workflow

```
Admin Logs In
      ↓
┌──────────────┐
│  Dashboard   │
└──────────────┘
      ↓
┌──────────────────────────────┐
│   Manage Pricing System      │
├──────────────────────────────┤
│                              │
│  1. Set Model Base Prices    │
│     /admin/dashboard/models  │
│                              │
│  2. Configure Pockets        │
│     /admin/dashboard/pockets │
│                              │
│  3. Setup Sizes & Modifiers  │
│     /admin/dashboard/sizes   │
│                              │
│  4. Add Pattern Prices       │
│     /admin/dashboard/patterns│
│                              │
│  5. Set Color Prices         │
│     /admin/dashboard/colors  │
│                              │
└──────────────────────────────┘
      ↓
Changes Reflect Immediately
in Configurator!
```

## 📊 Price Calculation Flow

```
User Selections
      ↓
┌─────────────────┐
│ modelId: "123"  │
│ sizeId: "L"     │
│ pocketId: "sc"  │
│ patternId: "fl" │
│ colorId: "gold" │
└─────────────────┘
      ↓
API: /api/pricing/calculate
      ↓
┌─────────────────────────┐
│  Fetch from Database    │
│  • Model base price     │
│  • Size modifier        │
│  • Pocket price         │
│  • Pattern price        │
│  • Color price          │
└─────────────────────────┘
      ↓
┌─────────────────────────┐
│   Calculate Total       │
│   Base:     $29.99      │
│   + Size:   + $0.00     │
│   + Pocket: + $5.00     │
│   + Pattern:+ $3.00     │
│   + Color:  + $2.00     │
│   ─────────────────     │
│   = Total:  $39.99      │
└─────────────────────────┘
      ↓
Display to User
with Breakdown
```

## 🎨 Visual Examples

### Price Badge

```
┌──────────────┐
│  💰 $39.99   │
│     USD      │
└──────────────┘
```

### Option Card (Selected)

```
┌────────────────────┐
│ ✓ Single Chest     │
│   Pocket           │
│                    │
│   💵 $5.00         │
└────────────────────┘
```

### Option Card (Not Selected)

```
┌────────────────────┐
│   Dual Side        │
│   Pockets          │
│                    │
│   💵 $8.00         │
└────────────────────┘
```

### Size Button (With Modifier)

```
┌─────┐
│ XXL │
│ +$5 │
└─────┘
```

### Price Breakdown

```
┌─────────────────────────┐
│  📊 Price Breakdown     │
├─────────────────────────┤
│  Base Price:    $29.99  │
│  Size (L):       $0.00  │
│  Pocket:        +$5.00  │
│  Pattern:       +$3.00  │
│  Color:         +$2.00  │
│  ═════════════════════  │
│  Total:         $39.99  │
│                   USD   │
└─────────────────────────┘
```

## 🎯 Key Visual Elements

### Loading States

```
┌─────────────────┐
│   ⏳ Loading    │
│   options...    │
└─────────────────┘
```

### Success Toast

```
┌───────────────────────────┐
│ ✅ Price updated: $39.99  │
└───────────────────────────┘
```

### Error Toast

```
┌───────────────────────────┐
│ ❌ Failed to calculate    │
│    price. Try again.      │
└───────────────────────────┘
```

---

## 🎨 Design System

**Colors:**

- Primary: Blue (#3B82F6)
- Success: Green (#10B981)
- Error: Red (#EF4444)
- Warning: Yellow (#F59E0B)
- Neutral: Gray (#6B7280)

**Spacing:**

- Small: 8px
- Medium: 16px
- Large: 24px
- XLarge: 32px

**Typography:**

- Headings: Bold, 24-32px
- Body: Regular, 14-16px
- Labels: Medium, 12-14px
- Prices: Bold, 16-20px

---

This visual guide shows exactly what users and admins will see!
