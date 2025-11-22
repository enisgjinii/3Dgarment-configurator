# Admin Portal Setup Checklist

## Current Status

- ✅ Environment variables configured (.env.local)
- ✅ Google OAuth credentials ready
- ✅ Code implementation complete
- ⏳ Database schema not yet run
- ⏳ Google OAuth not enabled in Supabase

## Setup Steps (Do in Order)

### Step 1: Enable Google OAuth in Supabase ⚠️ IMPORTANT

1. Go to: https://supabase.com/dashboard/project/urblwhyobxbipeieiicm/auth/providers
2. Find **Google** in the providers list
3. Toggle it **ON**
4. Enter these credentials:
   - **Client ID**: `32586772356-h4nbc939k5tr4kstonrudgkltuue3m8t.apps.googleusercontent.com`
   - **Client Secret**: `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`
5. Click **Save**

### Step 2: Run Database Schema

1. Go to: https://supabase.com/dashboard/project/urblwhyobxbipeieiicm/sql/new
2. Copy the **entire** content from `supabase-schema.sql`
3. Paste into the SQL Editor
4. Click **Run** (bottom right)
5. Wait for "Success. No rows returned"

### Optional: seed sample patterns and colors

1. After the schema is applied, run the `supabase-seed.sql` file that contains example patterns and colors to populate the admin UI for testing.
2. You can find it in the project root: `supabase-seed.sql`

### Step 3: Sign In with Google

1. Go to: http://localhost:3000/admin
2. Click **"Sign in with Google"** button
3. Choose your Google account (`egjini17@gmail.com`)
4. Authorize the app

### Step 4: Grant Admin Access

After your first Google sign-in, run this SQL in Supabase:

```sql
INSERT INTO admin_users (user_id, email)
SELECT id, email FROM auth.users WHERE email = 'egjini17@gmail.com';
```

Or if you already signed in, just run:

```sql
INSERT INTO admin_users (user_id, email)
SELECT id, email FROM auth.users WHERE email = 'egjini17@gmail.com'
ON CONFLICT (user_id) DO NOTHING;
```

### Step 5: Test Access

1. Go to: http://localhost:3000/admin
2. Sign in with Google
3. You should be redirected to: http://localhost:3000/admin/dashboard

## Why the Callback Was Blank

The callback page (`/admin/auth/callback`) was blank because:

1. Google authenticated you ✅
2. The callback tried to check `admin_users` table ❌ (doesn't exist yet)
3. The auto-provisioning tried to insert you into `admin_users` ❌ (table doesn't exist)
4. It failed silently and you got stuck in a loop

## Quick Links

- **Supabase Auth Providers**: https://supabase.com/dashboard/project/urblwhyobxbipeieiicm/auth/providers
- **Supabase SQL Editor**: https://supabase.com/dashboard/project/urblwhyobxbipeieiicm/sql/new
- **Admin Login**: http://localhost:3000/admin
- **Google Cloud Console**: https://console.cloud.google.com/apis/credentials?project=dgarment

## Your Google OAuth Configuration ✅

From your `client_secret` file:

- ✅ Project: dgarment
- ✅ Client ID: 32586772356-h4nbc939k5tr4kstonrudgkltuue3m8t.apps.googleusercontent.com
- ✅ Client Secret: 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
- ✅ Redirect URIs:
  - http://localhost:3000
  - https://urblwhyobxbipeieiicm.supabase.co/auth/v1/callback ✅ CORRECT!
- ✅ JavaScript Origins: http://localhost:3000

## Troubleshooting

### If you still see blank callback page:

1. Clear browser cookies for localhost:3000
2. Make sure Step 1 (Enable Google OAuth) is done
3. Make sure Step 2 (Run schema) is done
4. Try signing in again

### If you get "Unauthorized" error:

- Run Step 4 SQL to add yourself to admin_users table

### Check if Google OAuth is enabled:

Go to Supabase → Authentication → Providers → Look for green toggle next to Google

---

**Start with Step 1!** Enable Google OAuth in Supabase first, then run the schema.

## Supabase Environment Variables

Add the following to your `.env.local` (used by the app and by the server API route):

```bash
NEXT_PUBLIC_SUPABASE_URL=your-supabase-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key   # server-only, keep secret
```

The API route `GET /api/models` uses the `SUPABASE_SERVICE_ROLE_KEY` to read `model_settings` and `design_patterns` and will merge those values with the local `public/models-data.json`.

### Seed Example Data (Patterns & Colors)

After running the schema, add a few sample entries to test the admin-to-client flow.

Run in Supabase SQL editor:

```sql
-- Patterns
INSERT INTO design_patterns (name, category, texture_url, thumbnail_url, is_active)
VALUES
('Houndstooth', 'pattern', 'https://cdn.example.com/patterns/houndstooth.png', 'https://cdn.example.com/patterns/houndstooth-thumb.png', true),
('Floral Pink', 'fabric', 'https://cdn.example.com/patterns/floral-pink.png', 'https://cdn.example.com/patterns/floral-pink-thumb.png', true);

-- Colors
INSERT INTO design_colors (name, hex, category, is_active)
VALUES
('Summer Red', '#FF6B35', 'palette', true),
('Palm Green', '#28A745', 'palette', true),
('Deep Indigo', '#1A0040', 'palette', true);
```

Once seeded, the client-side `TextureSelector` and `ColorPicker` fetch results from `/api/models` and display admin-managed patterns and colors.
Note: the client UI will only display patterns and colors that are enabled in Supabase. If none are enabled, the configurator will show a friendly message indicating no items are available.
