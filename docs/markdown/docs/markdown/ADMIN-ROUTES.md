# Admin Portal Routes

## Correct Routes

The admin portal is now live! Here are the correct URLs:

### Authentication

- **Login/Signup**: `http://localhost:3000/admin` ✅
- ~~NOT `/admin/login`~~ ❌

### Dashboard

- **Main Dashboard**: `http://localhost:3000/admin/dashboard`
- **Model Management**: `http://localhost:3000/admin/dashboard/models`
- **User Configurations**: `http://localhost:3000/admin/dashboard/configurations`
- **Design Patterns**: `http://localhost:3000/admin/dashboard/patterns`

### OAuth Callback

- **Google OAuth Callback**: `http://localhost:3000/admin/auth/callback` (automatic)

## Quick Start

### 1. Access the Admin Portal

Navigate to: **`http://localhost:3000/admin`**

### 2. Sign In Options

**Option A: Email/Password**

1. Click "Sign In" tab (or "Sign Up" for new account)
2. Enter email and password
3. Click "Sign In" button

**Option B: Google OAuth** ⭐ Recommended

1. Click "Sign in with Google" button
2. Authorize with your Google account
3. Automatic redirect to dashboard

### 3. First Time Setup Required

Before you can use the admin portal, you need to:

#### Step 1: Run Database Schema

1. Go to [Supabase Dashboard](https://supabase.com/dashboard/project/urblwhyobxbipeieiicm)
2. Click **SQL Editor** in sidebar
3. Click **New Query**
4. Copy contents from `supabase-schema.sql`
5. Paste and click **Run**

#### Step 2: Enable Google OAuth (Optional)

1. In Supabase Dashboard, go to **Authentication > Providers**
2. Find **Google** and toggle it on
3. Add credentials:
   - Client ID: `32586772356-h4nbc939k5tr4kstonrudgkltuue3m8t.apps.googleusercontent.com`
   - Client Secret: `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`
4. Click **Save**

#### Step 3: Update Google Cloud Console

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Select project: **dgarment**
3. Navigate to **APIs & Services > Credentials**
4. Find your OAuth 2.0 Client ID
5. Add authorized redirect URI:
   ```
   https://urblwhyobxbipeieiicm.supabase.co/auth/v1/callback
   ```
6. Click **Save**

#### Step 4: Create Your Admin Account

1. Go to `http://localhost:3000/admin`
2. Click **Sign Up** tab
3. Enter email and password (or use Google)
4. Verify email if using email/password

#### Step 5: Grant Admin Access

Run this SQL in Supabase SQL Editor (replace with your email):

```sql
INSERT INTO admin_users (user_id, email)
SELECT id, email FROM auth.users
WHERE email = 'your-email@example.com';
```

## Testing the Setup

### Test Email Login

```bash
1. Go to: http://localhost:3000/admin
2. Enter credentials
3. Should redirect to: http://localhost:3000/admin/dashboard
```

### Test Google Login

```bash
1. Go to: http://localhost:3000/admin
2. Click "Sign in with Google"
3. Authorize Google account
4. Should redirect to: http://localhost:3000/admin/dashboard
```

## Common Issues

### 404 Error on `/admin/login`

❌ Wrong URL: `http://localhost:3000/admin/login`
✅ Correct URL: `http://localhost:3000/admin`

### "Unauthorized" Error

- Make sure you're in the `admin_users` table
- Run the SQL command from Step 5 above

### Google OAuth Not Working

1. Check Supabase has Google provider enabled
2. Verify redirect URI in Google Cloud Console
3. Ensure credentials are correct in Supabase

### Database Errors

- Run the `supabase-schema.sql` file first
- Check Supabase project is not paused

## Environment Variables Status

Your `.env.local` is now configured with:

- ✅ Supabase URL
- ✅ Supabase Anon Key
- ✅ Supabase Service Role Key
- ✅ Google Client ID
- ✅ Google Client Secret

## Next Steps

1. ✅ `.env.local` created - **DONE**
2. ⏳ Run database schema in Supabase
3. ⏳ Sign up at `/admin`
4. ⏳ Grant yourself admin access
5. ⏳ (Optional) Enable Google OAuth in Supabase
6. ⏳ (Optional) Update Google Cloud Console redirect URI
7. 🎉 Start using the admin portal!

## Quick Links

- **Admin Portal**: http://localhost:3000/admin
- **Supabase Dashboard**: https://supabase.com/dashboard/project/urblwhyobxbipeieiicm
- **Google Cloud Console**: https://console.cloud.google.com/apis/credentials?project=dgarment

## Documentation

- `ADMIN-SETUP-GUIDE.md` - Complete setup instructions
- `GOOGLE-OAUTH-SETUP.md` - Google OAuth configuration
- `ADMIN-QUICK-REF.md` - Quick reference
- `supabase-schema.sql` - Database schema

---

**Remember**: The admin portal is at `/admin`, not `/admin/login`! 🚀
