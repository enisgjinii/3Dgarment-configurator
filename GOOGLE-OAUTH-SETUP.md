# Google OAuth Setup for Admin Portal

This guide explains how to configure Google OAuth for the admin portal authentication.

## Prerequisites

- Supabase project set up
- Google Cloud Console access
- Admin portal already configured

## Setup Steps

### 1. Configure Google OAuth in Supabase

1. Go to your Supabase Dashboard
2. Navigate to **Authentication** > **Providers**
3. Find **Google** in the list and enable it
4. Add your Google OAuth credentials:
   - **Client ID**: `32586772356-h4nbc939k5tr4kstonrudgkltuue3m8t.apps.googleusercontent.com`
   - **Client Secret**: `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`
5. Click **Save**

### 2. Configure Redirect URLs in Google Cloud Console

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Select your project: `dgarment`
3. Go to **APIs & Services** > **Credentials**
4. Find your OAuth 2.0 Client ID
5. Add authorized redirect URIs:
   ```
   https://YOUR_SUPABASE_PROJECT_REF.supabase.co/auth/v1/callback
   http://localhost:54321/auth/v1/callback (for local development)
   ```
6. Add authorized JavaScript origins (if needed):
   ```
   http://localhost:3000
   https://your-production-domain.com
   ```
7. Click **Save**

### 3. Update Environment Variables

Add these to your `.env.local`:

```env
# Google OAuth (already configured)
NEXT_PUBLIC_GOOGLE_CLIENT_ID=32586772356-h4nbc939k5tr4kstonrudgkltuue3m8t.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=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
```

### 4. How It Works

#### Sign In Flow:

1. User clicks "Sign in with Google"
2. Redirected to Google OAuth consent screen
3. User authorizes the application
4. Google redirects back to `/admin/auth/callback` with authorization code
5. Code is exchanged for session tokens
6. System checks if user exists in `admin_users` table
7. If yes: Redirect to `/admin/dashboard`
8. If no: Auto-create admin entry (configurable)

#### First-Time Google Users:

By default, the callback handler will **automatically add** Google sign-in users to the `admin_users` table.

To disable auto-addition and require manual approval:

Edit `app/admin/auth/callback/route.ts` and comment out the auto-insert section:

```typescript
if (!adminData) {
  // Disable auto-add - require manual approval
  await supabase.auth.signOut();
  return NextResponse.redirect(new URL('/admin?error=unauthorized', requestUrl.origin));
}
```

### 5. Manual Admin Approval (Alternative)

If you disable auto-addition, manually add users after they sign in:

```sql
-- Get the user_id from Supabase Dashboard > Authentication > Users
INSERT INTO admin_users (user_id, email, role)
VALUES ('google-user-id-here', 'user@example.com', 'admin');
```

### 6. Testing

#### Local Testing:

1. Start your development server:

   ```bash
   pnpm dev
   ```

2. Navigate to `http://localhost:3000/admin`

3. Click "Sign in with Google"

4. Complete the OAuth flow

5. You should be redirected to the dashboard

#### Production Testing:

1. Deploy your application
2. Update Google Cloud Console redirect URIs with production URL
3. Test the complete OAuth flow

### 7. Security Considerations

#### Restrict Email Domains (Recommended):

To only allow specific email domains (e.g., company emails):

Edit `app/admin/auth/callback/route.ts`:

```typescript
if (user) {
  const allowedDomains = ['yourcompany.com', 'example.com'];
  const emailDomain = user.email?.split('@')[1];

  if (!allowedDomains.includes(emailDomain || '')) {
    await supabase.auth.signOut();
    return NextResponse.redirect(new URL('/admin?error=unauthorized', requestUrl.origin));
  }

  // Continue with admin check...
}
```

#### Rate Limiting:

Consider adding rate limiting to prevent abuse:

- Use Supabase rate limiting features
- Implement custom middleware
- Use services like Cloudflare

#### Audit Logging:

Track admin sign-ins by adding to `app/admin/auth/callback/route.ts`:

```typescript
// After successful login
await supabase.from('admin_audit_log').insert({
  user_id: user.id,
  action: 'login',
  method: 'google_oauth',
  timestamp: new Date().toISOString(),
});
```

### 8. Troubleshooting

#### "Authentication Failed" Error:

- Check Supabase Google provider is enabled
- Verify client ID and secret are correct
- Check redirect URIs match exactly

#### "Unauthorized" Error:

- User is not in `admin_users` table
- Add user manually or enable auto-addition

#### "Redirect URI Mismatch" Error:

- Update Google Cloud Console authorized redirect URIs
- Must match: `https://YOUR_PROJECT_REF.supabase.co/auth/v1/callback`

#### OAuth Consent Screen Issues:

- Ensure OAuth consent screen is configured in Google Cloud Console
- Add test users if app is in testing mode
- Submit for verification if going to production

### 9. Features

The Google OAuth integration provides:

✅ **One-click sign-in** - No password required
✅ **Secure authentication** - Powered by Google & Supabase
✅ **Email verification** - Google accounts are pre-verified
✅ **Auto-provisioning** - Optional automatic admin creation
✅ **Session management** - Handled by Supabase
✅ **Multi-provider** - Works alongside email/password auth

### 10. User Experience

#### Sign In:

```
Admin Portal → "Sign in with Google" → Google OAuth → Dashboard
```

#### Sign Up:

```
Admin Portal → "Sign up with Google" → Google OAuth → Dashboard
```

Both flows use the same OAuth process - the system automatically handles new users.

### 11. Production Checklist

Before going live:

- [ ] Configure production redirect URIs in Google Cloud Console
- [ ] Update Supabase Google OAuth settings
- [ ] Test OAuth flow in production environment
- [ ] Decide on auto-provision vs manual approval
- [ ] Configure email domain restrictions (if needed)
- [ ] Set up audit logging
- [ ] Configure rate limiting
- [ ] Submit OAuth consent screen for verification (if public)
- [ ] Update privacy policy with OAuth information

### 12. Additional Configuration

#### Custom Scopes:

To request additional Google permissions, update the OAuth call:

```typescript
const { data, error } = await supabase.auth.signInWithOAuth({
  provider: 'google',
  options: {
    redirectTo: `${window.location.origin}/admin/auth/callback`,
    queryParams: {
      access_type: 'offline',
      prompt: 'consent',
    },
    scopes: 'email profile', // Add more scopes as needed
  },
});
```

#### Custom Callback Handling:

You can customize the callback behavior in `app/admin/auth/callback/route.ts` to:

- Send welcome emails
- Log analytics events
- Create default user preferences
- Sync with other systems

### 13. Support

For issues:

- Check Supabase logs in Dashboard > API > Logs
- Review Google Cloud Console OAuth activity
- Check browser console for client-side errors
- Verify environment variables are loaded

## Summary

You now have Google OAuth authentication configured! Users can:

- Sign in with their Google accounts
- Automatically get admin access (or require approval)
- Enjoy a seamless, secure authentication experience

The system supports both email/password and Google OAuth simultaneously, giving users flexibility in how they authenticate.
