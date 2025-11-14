# Admin Portal - Quick Reference

## Access Points

- **Login/Signup**: `/admin`
- **Dashboard**: `/admin/dashboard`
- **Model Management**: `/admin/dashboard/models`
- **User Configurations**: `/admin/dashboard/configurations`
- **Design Patterns**: `/admin/dashboard/patterns`

## Quick Setup Checklist

- [ ] Create Supabase project
- [ ] Copy `.env.local.example` to `.env.local`
- [ ] Add Supabase credentials to `.env.local`
- [ ] Run `supabase-schema.sql` in Supabase SQL Editor
- [ ] Sign up at `/admin`
- [ ] Add your user to `admin_users` table via SQL
- [ ] Login and sync models

## Key Commands

```bash
# Install dependencies
pnpm install

# Run development server
pnpm dev

# Build for production
pnpm build
```

## SQL Snippets

### Make User Admin

```sql
INSERT INTO admin_users (user_id, email)
SELECT id, email FROM auth.users
WHERE email = 'your-email@example.com';
```

### View All Admins

```sql
SELECT a.*, u.email, u.created_at
FROM admin_users a
JOIN auth.users u ON a.user_id = u.id;
```

### Check Enabled Models Count

```sql
SELECT is_enabled, COUNT(*)
FROM model_settings
GROUP BY is_enabled;
```

### View Recent Configurations

```sql
SELECT * FROM user_configurations
ORDER BY created_at DESC
LIMIT 10;
```

## Environment Variables

```env
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_key
```

## Database Tables

1. **admin_users** - Admin user credentials
2. **model_settings** - 3D model enable/disable status
3. **user_configurations** - Saved user configurations
4. **design_patterns** - Textures and patterns library

## Common Tasks

### Add New Admin

1. User signs up at `/admin`
2. Get user_id from Supabase Dashboard
3. Run SQL: `INSERT INTO admin_users...`

### Sync Models

1. Place `.glb` files in `public/models/`
2. Login to admin dashboard
3. Go to Model Management
4. Click "Sync Models" button

### Add Pattern

1. Upload texture to `public/textures/`
2. Go to Design Patterns
3. Click "Add Pattern"
4. Enter texture path and details

## Troubleshooting

| Issue              | Solution                                  |
| ------------------ | ----------------------------------------- |
| Can't login        | Check email verified, user in admin_users |
| Models not showing | Run sync models, check public/models dir  |
| Database error     | Check .env.local, verify RLS policies     |
| 401/403 errors     | Confirm admin status, re-login            |

## API Integration

### Get Enabled Models

```typescript
const { data } = await supabase.from('model_settings').select('*').eq('is_enabled', true);
```

### Save Configuration

```typescript
await supabase
  .from('user_configurations')
  .insert({ model_id, configuration, ... })
```

### Get Active Patterns

```typescript
const { data } = await supabase.from('design_patterns').select('*').eq('is_active', true);
```

## Security Tips

- Never commit `.env.local`
- Keep service role key secret
- Use strong admin passwords
- Regularly review admin_users table
- Monitor user_configurations for spam

## Support Files

- `ADMIN-SETUP-GUIDE.md` - Detailed setup instructions
- `supabase-schema.sql` - Database schema
- `.env.local.example` - Environment template
