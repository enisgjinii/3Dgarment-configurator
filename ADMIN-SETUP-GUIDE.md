# Admin Portal Setup Guide

This guide will help you set up and configure the admin portal for the 3D Garment Configurator.

## Overview

The admin portal provides:

- **Model Management**: Enable/disable 3D models in the configurator
- **User Configurations**: View and manage saved user configurations
- **Design Patterns**: Add, edit, and remove textures/patterns
- **Authentication**: Secure login using Supabase Auth

## Prerequisites

- Supabase account (free tier works)
- Node.js 18+ and pnpm installed
- Access to your project repository

## Setup Instructions

### 1. Create Supabase Project

1. Go to [supabase.com](https://supabase.com) and sign up/login
2. Click "New Project"
3. Fill in project details:
   - Name: `garment-configurator`
   - Database Password: (generate a strong password)
   - Region: Choose closest to your users
4. Click "Create new project" and wait for setup to complete

### 2. Configure Environment Variables

1. Create `.env.local` file in your project root:

```bash
cp .env.local.example .env.local
```

2. Get your Supabase credentials:
   - Go to Project Settings > API
   - Copy the Project URL
   - Copy the `anon` public key
   - Copy the `service_role` secret key (click "Reveal")

3. Update `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key_here
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_here

# Google OAuth (already configured)
NEXT_PUBLIC_GOOGLE_CLIENT_ID=32586772356-h4nbc939k5tr4kstonrudgkltuue3m8t.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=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
```

4. **Optional: Enable Google OAuth** in Supabase:
   - Go to Supabase Dashboard > Authentication > Providers
   - Enable Google provider
   - Add the Client ID and Secret from above
   - See [GOOGLE-OAUTH-SETUP.md](./GOOGLE-OAUTH-SETUP.md) for detailed instructions

### 3. Set Up Database Schema

1. Go to your Supabase project dashboard
2. Click on "SQL Editor" in the left sidebar
3. Click "New Query"
4. Copy the entire contents of `supabase-schema.sql` file
5. Paste it into the SQL editor
6. Click "Run" to execute the schema

This creates:

- `admin_users` table
- `model_settings` table
- `user_configurations` table
- `design_patterns` table
- Row Level Security (RLS) policies
- Indexes for performance

### 4. Create Your First Admin User

#### Step 1: Sign Up

1. Start your development server:

```bash
pnpm dev
```

2. Navigate to `http://localhost:3000/admin`
3. Click on "Sign Up" tab
4. Enter your email and password (min 6 characters)
5. Check your email for the confirmation link and verify your account

#### Step 2: Grant Admin Access

1. Go to Supabase Dashboard > Authentication > Users
2. Find your newly created user and copy the User UID
3. Go to SQL Editor and run:

```sql
INSERT INTO admin_users (user_id, email)
VALUES ('your-user-uid-here', 'your-email@example.com');
```

4. Now you can log in at `/admin` with admin privileges!

### 5. Sync Models from File System

After logging in to the admin dashboard:

1. Go to "Model Management" section
2. Click the "Sync Models" button
3. This will scan your `public/models` directory and add all `.glb` files to the database
4. You can now enable/disable models from the configurator

### 6. Add Design Patterns

1. Go to "Design Patterns" section
2. Click "Add Pattern"
3. Fill in:
   - Pattern Name
   - Category (fabric, pattern, texture, custom)
   - Texture URL (path to texture file in public directory)
   - Thumbnail URL (optional)
   - Active status
4. Click "Create"

## Admin Portal Features

### Model Management (`/admin/dashboard/models`)

- View all 3D models
- Enable/disable models for the configurator
- Search and filter models by category
- Sync models from file system

### User Configurations (`/admin/dashboard/configurations`)

- View all saved user configurations
- Filter by user email or session ID
- Export configurations as JSON
- Delete configurations
- View configuration details including:
  - User information
  - Model used
  - Configuration settings
  - Screenshots (if saved)

### Design Patterns (`/admin/dashboard/patterns`)

- Add new textures/patterns
- Edit existing patterns
- Delete patterns
- Enable/disable patterns
- Organize by category
- Preview thumbnails

## Security Notes

### Important Security Practices

1. **Never commit `.env.local`** - It's already in `.gitignore`
2. **Keep service role key secret** - It has admin privileges
3. **Use strong passwords** - For admin accounts
4. **Row Level Security (RLS)** - Already configured in schema
5. **Admin verification** - Only users in `admin_users` table can access admin features

### Adding More Admins

To add additional admin users:

1. Have them sign up at `/admin`
2. As an existing admin, get their User UID from Supabase Dashboard
3. Run SQL:

```sql
INSERT INTO admin_users (user_id, email, role)
VALUES ('new-admin-user-uid', 'new-admin@example.com', 'admin');
```

## Integrating with Configurator

To use the admin-managed models and patterns in your configurator:

### Fetch Enabled Models

```typescript
import { createClient } from '@/lib/supabase/client';

const supabase = createClient();

// Get only enabled models
const { data: models } = await supabase
  .from('model_settings')
  .select('*')
  .eq('is_enabled', true)
  .order('category');
```

### Fetch Active Patterns

```typescript
// Get only active patterns
const { data: patterns } = await supabase
  .from('design_patterns')
  .select('*')
  .eq('is_active', true)
  .order('category');
```

### Save User Configuration

```typescript
const saveConfiguration = async (config: any) => {
  const { data, error } = await supabase.from('user_configurations').insert({
    user_email: userEmail, // optional
    session_id: sessionId, // optional
    model_id: currentModelId,
    configuration: config,
    screenshot_url: screenshotUrl, // optional
  });

  return { data, error };
};
```

## Troubleshooting

### Can't Access Admin Dashboard

- Verify your email is in `admin_users` table
- Check that you're logged in
- Clear cookies and try again
- Check browser console for errors

### Models Not Syncing

- Ensure `public/models` directory exists
- Verify `.glb` files are present
- Check file permissions
- Review API route logs in terminal

### Database Connection Issues

- Verify environment variables are set correctly
- Check Supabase project is not paused (free tier pauses after inactivity)
- Ensure database is accessible from your IP

### RLS Policy Errors

- Confirm you're in `admin_users` table
- Check RLS policies are applied correctly
- Review Supabase logs in dashboard

## API Routes

The admin portal includes these API routes:

- `POST /api/admin/sync-models` - Sync models from file system

You can add more API routes as needed in `app/api/admin/`.

## Next Steps

1. Customize the admin dashboard styling to match your brand
2. Add analytics and statistics to the dashboard
3. Implement file upload for textures/patterns
4. Add audit logging for admin actions
5. Create backup/export functionality
6. Add email notifications for user saves

## Support

For issues or questions:

1. Check Supabase documentation: https://supabase.com/docs
2. Review Next.js App Router docs: https://nextjs.org/docs
3. Check the project README.md

## Production Deployment

Before deploying to production:

1. Set environment variables in your hosting platform (Vercel, Netlify, etc.)
2. Ensure Supabase project is in production mode
3. Review and test all RLS policies
4. Set up database backups
5. Configure CORS if needed
6. Add rate limiting to API routes
7. Enable Supabase's built-in email auth (or configure custom SMTP)

## License

This admin portal is part of the 3D Garment Configurator project.
