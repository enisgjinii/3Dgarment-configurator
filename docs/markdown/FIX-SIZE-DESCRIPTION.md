# Fix: Add Description Column to size_options

## Issue

The `size_options` table is missing the `description` column that the admin interface is trying to use.

## Solution

Run the following SQL in your Supabase SQL Editor to add the missing column:

### Step 1: Open Supabase SQL Editor

Go to: https://app.supabase.com/project/urblwhyobxbipeieiicm/sql/new

### Step 2: Run This SQL

```sql
ALTER TABLE size_options
ADD COLUMN IF NOT EXISTS description TEXT;
```

### Step 3: Verify

Run this to check the column was added:

```sql
SELECT column_name, data_type
FROM information_schema.columns
WHERE table_name = 'size_options';
```

You should see `description` with type `text` in the results.

## What This Fixes

- ✅ Allows adding optional size descriptions in the admin panel
- ✅ Fixes the "Could not find the 'description' column" error
- ✅ Enables measurements info like "Chest: 38-40in, Waist: 32-34in"

## Already Fixed in Code

- ✅ API route updated to handle description field
- ✅ Interface already has description as optional
- ✅ Form properly sends description data

Once you run the SQL above, the size management page will work perfectly!
