# Vercel and Cloudflare R2 Migration Plan

This document describes the planned migration of the 3D Garment Configurator from the developer-owned Vercel deployment and Supabase storage to client-owned Vercel Pro and Cloudflare R2 accounts. **Do not execute this migration until the client supplies account access.**

## Goals

- Transfer project ownership and billing to the client
- Move fabric/pattern uploads from Supabase Storage to Cloudflare R2
- Preserve production URLs, WooCommerce integration, and customer-facing preview links
- Minimize downtime during cutover

## Preconditions

- Client Vercel Pro account with team/project access for the developer
- Client Cloudflare account with R2 enabled
- DNS access for the public configurator domain
- WooCommerce REST API credentials unchanged or rotated with coordination
- Full backup of Supabase storage bucket `patterns` and database exports

## Phase 1 — Vercel Project Transfer / Import

### Option A: Transfer existing project
1. In the current Vercel team, open Project Settings → General → Transfer Project
2. Transfer to the client team
3. Re-link environment variables in the client account

### Option B: Import into client account
1. Connect client GitHub/GitLab repository mirror or import from existing repo
2. Create new Vercel project from `3Dgarment-configurator`
3. Configure production branch (`main`) and preview branches

### Required environment variable inventory

| Variable | Purpose |
|----------|---------|
| `NEXT_PUBLIC_APP_URL` | Public configurator base URL for preview links in WooCommerce orders |
| `APP_URL` | Server-side fallback for preview URL generation |
| `WOOCOMMERCE_URL` | WordPress store base URL |
| `WOOCOMMERCE_CONSUMER_KEY` | WooCommerce REST API key |
| `WOOCOMMERCE_CONSUMER_SECRET` | WooCommerce REST API secret |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL (until R2 cutover complete) |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase anon key |
| `SUPABASE_SERVICE_ROLE_KEY` | Server-side Supabase admin operations |
| `SMTP_HOST` | Fallback email transport |
| `SMTP_PORT` | SMTP port |
| `SMTP_USER` | SMTP username |
| `SMTP_PASS` | SMTP password |
| `SMTP_FROM` | From address for quote confirmation emails |
| `SMTP_SECURE` | TLS setting |

After R2 migration, add:

| Variable | Purpose |
|----------|---------|
| `R2_ACCOUNT_ID` | Cloudflare account ID |
| `R2_ACCESS_KEY_ID` | R2 API token access key |
| `R2_SECRET_ACCESS_KEY` | R2 API token secret |
| `R2_BUCKET_NAME` | Target bucket name |
| `R2_PUBLIC_BASE_URL` | Public CDN/custom domain for uploaded assets |

## Phase 2 — Cloudflare R2 Setup

1. Create bucket, e.g. `thestitch-fabric-uploads`
2. Create API token scoped to that bucket (Object Read & Write)
3. Configure bucket permissions:
   - Private bucket if using signed URLs
   - Public bucket only if served through Cloudflare CDN with strict CORS
4. Configure CORS for browser uploads from:
   - Production configurator domain
   - Staging domain
   - `https://thestitch.ai` if cross-origin uploads are required

Example CORS policy:

```json
[
  {
    "AllowedOrigins": ["https://configurator.example.com", "https://staging-configurator.example.com"],
    "AllowedMethods": ["GET", "PUT", "POST", "HEAD"],
    "AllowedHeaders": ["*"],
    "ExposeHeaders": ["ETag"],
    "MaxAgeSeconds": 3600
  }
]
```

## Phase 3 — Upload Architecture

Current flow (Supabase):
- `modern-configurator-controls.tsx` uploads to Supabase bucket `patterns`
- Public URLs stored in `GarmentConfig.body.texture` and order metadata

Target flow (R2):
1. Add server route `/api/uploads/fabric` that validates file type/size
2. Route uploads to R2 using S3-compatible SDK
3. Return stable public or signed URL
4. Store only URL in garment config and WooCommerce metadata
5. Do not store base64 screenshots in order metadata

### Public vs signed URLs

- **Public CDN URL**: simpler for WooCommerce emails and 3D texture loading
- **Signed URL**: better for private customer uploads; requires refresh logic in admin emails

Recommendation: public CDN path for fabric previews referenced in customer emails; keep bucket write access server-side only.

## Phase 4 — Migrate Existing Fabric Files

1. Export inventory from Supabase `patterns` bucket
2. Upload objects to R2 preserving path structure where possible:
   - `custom/{filename}`
   - `references/{filename}`
3. Build URL mapping table: `old_supabase_url -> new_r2_url`
4. Update existing WooCommerce order meta and Supabase `design_patterns` records if needed
5. Keep Supabase bucket read-only during transition window

## Phase 5 — Staging Validation

1. Deploy staging Vercel project with R2 env vars
2. Test Create flow:
   - fabric upload
   - quote submission
   - WooCommerce order metadata
   - immediate confirmation email
3. Test admin payment-request email with R2-hosted fabric URL
4. Test public `/preview` page texture loading
5. Run Lighthouse/mobile regression on configurator controls

## Phase 6 — Production Cutover

1. Announce maintenance window (low-traffic period)
2. Deploy production build with R2 upload route enabled
3. Switch `NEXT_PUBLIC_APP_URL` / DNS to client Vercel project if domain moves
4. Disable new Supabase uploads; keep read fallback for 7–14 days
5. Verify WooCommerce Create orders still receive preview links

## Phase 7 — Post-Cutover Verification

- [ ] Create order with custom fabric upload stores R2 URL
- [ ] Payment-request email renders fabric image
- [ ] 3D preview loads uploaded texture
- [ ] No references to `vercel.com` dashboard URLs in customer emails or metadata
- [ ] WordPress plugin payment email panel works for Create and Recreate records
- [ ] Old Supabase URLs still resolve during fallback window

## Rollback Strategy

1. Revert Vercel deployment to last known-good Supabase-backed build
2. Restore previous environment variables
3. Re-enable Supabase upload handlers
4. Keep R2 objects intact; do not delete until migration is confirmed stable
5. If DNS changed, revert DNS to previous target with low TTL preparation

## Deployment Order (Urgent Features First)

1. Deploy WordPress plugin `thestitch-payment-emails` and updated `thestitch-forms`
2. Deploy Next.js referral code changes
3. QA payment email workflow on staging with manual NOMOD URLs
4. **After client access:** execute Vercel/R2 migration using this plan

## Out of Scope for Migration Phase

- NOMOD API integration
- Automatic payment-link generation
- Direct Apple Pay / Google Pay / Tabby / Tamara integrations outside NOMOD checkout

## Known Limitation (Current Urgent Release)

Create checkout screenshots are sent inline in the immediate quote confirmation email but are **not persisted** in WooCommerce metadata. The payment-request email uses the public 3D preview link and fabric URL instead of a stored design screenshot until persistent screenshot storage is implemented post-migration.
