# Deployment Guide

## Vercel Deployment (Recommended)

### 1. Connect Repository

\`\`\`bash
# Install Vercel CLI
npm i -g vercel

# Login
vercel login

# Deploy
vercel
\`\`\`

### 2. Configure Environment

No environment variables needed for basic setup.

### 3. Production Deployment

\`\`\`bash
vercel --prod
\`\`\`

Your configurator will be available at: `https://your-project.vercel.app`

## Custom Domain Setup

### 1. Add Domain in Vercel

1. Go to Project Settings → Domains
2. Add your domain (e.g., `configurator.your-site.com`)
3. Update DNS records as instructed

### 2. Update WordPress Plugin

1. Go to Settings → Garment Configurator
2. Update URL to your custom domain
3. Save changes

## Asset Upload

### 1. Prepare GLB Models

\`\`\`bash
# Compress with Draco
gltf-pipeline -i input.glb -o output.glb -d

# Verify size (should be < 1MB)
ls -lh output.glb
\`\`\`

### 2. Upload to Project

Place files in:
- `/public/models/` - GLB files
- `/public/textures/` - Texture images
- `/public/textures/previews/` - Texture thumbnails

### 3. Update Configuration

Edit `lib/garment-models.ts`:

\`\`\`typescript
export const GARMENT_MODELS = {
  hoodie: {
    url: '/models/hoodie.glb',
    panels: {
      body: ['Hoodie_Body_Front', 'Hoodie_Body_Back'],
      sleeves: ['Hoodie_Sleeve_Left', 'Hoodie_Sleeve_Right'],
      neckTrim: ['Hoodie_Hood_Inner', 'Hoodie_Hood_Outer'],
    },
    // ... material IDs
  }
}
\`\`\`

### 4. Redeploy

\`\`\`bash
vercel --prod
\`\`\`

## WordPress Integration

### Method 1: Plugin (Recommended)

1. Copy `wordpress` folder to `/wp-content/plugins/garment-configurator/`
2. Activate plugin in WordPress admin
3. Configure URL in Settings → Garment Configurator
4. Use shortcode: `[garment_configurator]`

### Method 2: Direct Embed

Add to WordPress page:

\`\`\`html
<iframe 
  src="https://your-configurator.vercel.app/embed"
  width="100%"
  height="800px"
  frameborder="0"
  loading="lazy"
></iframe>
\`\`\`

## Testing Checklist

- [ ] GLB models load correctly
- [ ] Textures display properly
- [ ] Colors change smoothly
- [ ] Logo placement works
- [ ] Save/export functions
- [ ] Mobile responsive
- [ ] WordPress embed works
- [ ] Performance targets met (60 FPS)
- [ ] No console errors
- [ ] CORS configured correctly

## Monitoring

### Vercel Analytics

Enable in project settings:
- Web Analytics
- Speed Insights
- Real User Monitoring

### Performance Monitoring

\`\`\`javascript
// Add to app/layout.tsx
import { SpeedInsights } from '@vercel/speed-insights/next'

export default function RootLayout({ children }) {
  return (
    <html>
      <body>
        {children}
        <SpeedInsights />
      </body>
    </html>
  )
}
\`\`\`

## Rollback

If issues occur:

\`\`\`bash
# List deployments
vercel ls

# Rollback to previous
vercel rollback [deployment-url]
\`\`\`

## Support

- Vercel Docs: https://vercel.com/docs
- Next.js Docs: https://nextjs.org/docs
- React Three Fiber: https://docs.pmnd.rs/react-three-fiber
