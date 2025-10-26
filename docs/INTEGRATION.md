# WordPress Integration Guide

## Overview
This 3D garment configurator is built with Next.js and React Three Fiber, optimized for embedding into WordPress sites without impacting performance.

## Integration Methods

### Method 1: iFrame Embed (Recommended for Quick Setup)
\`\`\`html
<iframe 
  src="https://your-configurator-domain.vercel.app" 
  width="100%" 
  height="800px" 
  frameborder="0"
  loading="lazy"
  style="border: none;"
></iframe>
\`\`\`

**Pros:**
- Easy to implement
- Complete isolation from WordPress
- No conflicts with WordPress scripts

**Cons:**
- Slight performance overhead
- Cross-origin communication needed for advanced features

### Method 2: WordPress Plugin (Recommended for Production)

1. **Deploy Next.js app to Vercel**
   \`\`\`bash
   vercel --prod
   \`\`\`

2. **Create WordPress shortcode plugin**
   \`\`\`php
   <?php
   /*
   Plugin Name: 3D Garment Configurator
   Description: Embeds the 3D garment configurator
   Version: 1.0
   */

   function garment_configurator_shortcode($atts) {
       $atts = shortcode_atts(array(
           'height' => '800px',
           'variant' => 'default'
       ), $atts);
       
       $url = 'https://your-configurator-domain.vercel.app';
       if ($atts['variant'] !== 'default') {
           $url .= '?variant=' . urlencode($atts['variant']);
       }
       
       return sprintf(
           '<div class="garment-configurator-wrapper" style="width: 100%%; height: %s;">
               <iframe src="%s" width="100%%" height="100%%" frameborder="0" loading="lazy"></iframe>
           </div>',
           esc_attr($atts['height']),
           esc_url($url)
       );
   }
   add_shortcode('garment_configurator', 'garment_configurator_shortcode');
   \`\`\`

3. **Use in WordPress**
   \`\`\`
   [garment_configurator height="800px" variant="hoodie"]
   \`\`\`

### Method 3: Direct Script Injection (Advanced)

For tighter integration, inject the Next.js build directly:

\`\`\`php
function enqueue_configurator_scripts() {
    if (is_page('configurator')) {
        wp_enqueue_script(
            'configurator-runtime',
            'https://your-configurator-domain.vercel.app/_next/static/chunks/runtime.js',
            array(),
            null,
            true
        );
        // Add other Next.js chunks as needed
    }
}
add_action('wp_enqueue_scripts', 'enqueue_configurator_scripts');
\`\`\`

## Performance Optimization

### 1. Lazy Loading
The configurator uses React Suspense and lazy loading by default. Ensure WordPress loads it below the fold or on user interaction:

\`\`\`javascript
// Add to WordPress theme
document.addEventListener('DOMContentLoaded', function() {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                // Load configurator when visible
                entry.target.src = entry.target.dataset.src;
                observer.unobserve(entry.target);
            }
        });
    });
    
    document.querySelectorAll('iframe[data-src]').forEach(iframe => {
        observer.observe(iframe);
    });
});
\`\`\`

### 2. Asset Optimization
- GLB files should be Draco-compressed (reduces size by 70-90%)
- Textures should be compressed (use Basis Universal or KTX2)
- Use CDN for asset delivery (Vercel Edge Network handles this automatically)

### 3. WordPress-Specific Optimizations
\`\`\`php
// Disable WordPress features on configurator page
function disable_wp_features_on_configurator() {
    if (is_page('configurator')) {
        // Disable emoji scripts
        remove_action('wp_head', 'print_emoji_detection_script', 7);
        remove_action('wp_print_styles', 'print_emoji_styles');
        
        // Disable jQuery if not needed
        wp_deregister_script('jquery');
        
        // Disable WordPress embeds
        remove_action('wp_head', 'wp_oembed_add_discovery_links');
    }
}
add_action('init', 'disable_wp_features_on_configurator');
\`\`\`

## Communication Between WordPress and Configurator

Use `postMessage` API for cross-origin communication:

\`\`\`javascript
// In WordPress
const iframe = document.querySelector('#configurator-iframe');
iframe.contentWindow.postMessage({
    type: 'SET_CONFIG',
    config: {
        body: { color: '#ff0000' }
    }
}, 'https://your-configurator-domain.vercel.app');

// In Next.js configurator
window.addEventListener('message', (event) => {
    if (event.origin !== 'https://your-wordpress-site.com') return;
    
    if (event.data.type === 'SET_CONFIG') {
        setConfig(event.data.config);
    }
});
\`\`\`

## Testing Checklist

- [ ] Test on WordPress with common plugins (WooCommerce, Yoast, etc.)
- [ ] Verify mobile responsiveness
- [ ] Check loading performance (should not block page render)
- [ ] Test with WordPress caching plugins (WP Rocket, W3 Total Cache)
- [ ] Verify CORS headers if using direct API calls
- [ ] Test on different WordPress themes

## Deployment

1. Deploy Next.js app to Vercel
2. Configure custom domain if needed
3. Add CORS headers in `next.config.mjs` if needed:
   \`\`\`javascript
   async headers() {
       return [
           {
               source: '/:path*',
               headers: [
                   { key: 'Access-Control-Allow-Origin', value: 'https://your-wordpress-site.com' }
               ]
           }
       ]
   }
   \`\`\`

## Support

For issues or questions, refer to:
- Next.js documentation: https://nextjs.org/docs
- React Three Fiber: https://docs.pmnd.rs/react-three-fiber
- Vercel deployment: https://vercel.com/docs
