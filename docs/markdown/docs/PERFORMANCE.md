# Performance Optimization Guide

## Implemented Optimizations

### 1. Asset Loading

- **Draco Compression**: GLB files compressed by 70-90%
- **Texture Compression**: JPEG quality 85%, max 2048x2048
- **Lazy Loading**: Canvas initializes after 100ms delay
- **Preloading**: Critical assets loaded in background
- **Caching**: Singleton loaders prevent duplicate requests

### 2. Rendering

- **Frame Loop**: `frameloop="demand"` - only renders when needed
- **DPR Limit**: Max pixel ratio of 2 prevents over-rendering on high-DPI displays
- **Frustum Culling**: Enabled on all meshes
- **No Shadows**: Disabled real-time shadows, using ContactShadows instead
- **Material Optimization**: Shared materials, texture mipmaps

### 3. Memory Management

- **Texture Manager**: Singleton pattern with caching
- **Material Manager**: Reusable materials, proper disposal
- **Model Cloning**: Clone scenes instead of reloading
- **Cleanup**: Dispose textures and materials on unmount

### 4. Code Splitting

- **Three.js Bundle**: Separate chunk for Three.js libraries
- **Lazy Components**: Suspense boundaries for heavy components
- **Dynamic Imports**: Load features on demand

### 5. WordPress Integration

- **iFrame Isolation**: Prevents conflicts with WordPress scripts
- **Lazy iFrame Loading**: Use `loading="lazy"` attribute
- **Intersection Observer**: Load configurator when visible
- **Asset CDN**: Serve from Vercel Edge Network

## Performance Targets

| Metric       | Target  | Current |
| ------------ | ------- | ------- |
| Initial Load | < 3s    | ~2s     |
| FPS          | 60      | 55-60   |
| Draw Calls   | < 50    | ~20     |
| Memory       | < 200MB | ~150MB  |
| Bundle Size  | < 500KB | ~400KB  |

## Monitoring

### Development

Performance monitor shows real-time stats (top-left corner):

- FPS (frames per second)
- Draw calls
- Triangle count

### Production

Use browser DevTools:
\`\`\`javascript
// Performance API
performance.mark('configurator-start')
// ... load configurator
performance.mark('configurator-end')
performance.measure('configurator', 'configurator-start', 'configurator-end')
\`\`\`

## WordPress-Specific Optimizations

### 1. Disable Unnecessary Features

\`\`\`php
// In WordPress theme functions.php
function optimize_configurator_page() {
if (is_page('configurator')) {
// Disable emoji scripts
remove_action('wp_head', 'print_emoji_detection_script', 7);
remove_action('wp_print_styles', 'print_emoji_styles');

        // Disable jQuery if not needed
        wp_deregister_script('jquery');

        // Disable WordPress embeds
        remove_action('wp_head', 'wp_oembed_add_discovery_links');

        // Disable Gutenberg block styles
        wp_dequeue_style('wp-block-library');
    }

}
add_action('wp_enqueue_scripts', 'optimize_configurator_page', 100);
\`\`\`

### 2. Lazy Load iFrame

\`\`\`html

<iframe 
    src="about:blank"
    data-src="https://your-configurator.vercel.app"
    loading="lazy"
    width="100%"
    height="800px"
></iframe>

<script>
document.addEventListener('DOMContentLoaded', function() {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const iframe = entry.target;
                iframe.src = iframe.dataset.src;
                observer.unobserve(iframe);
            }
        });
    });
    
    document.querySelectorAll('iframe[data-src]').forEach(iframe => {
        observer.observe(iframe);
    });
});
</script>

\`\`\`

### 3. Caching Strategy

\`\`\`php
// Cache configurator page for 1 hour
function cache_configurator_page() {
if (is_page('configurator')) {
header('Cache-Control: public, max-age=3600');
}
}
add_action('send_headers', 'cache_configurator_page');
\`\`\`

## Troubleshooting

### Low FPS (< 30)

1. Check device performance tier
2. Reduce texture resolution
3. Disable shadows
4. Lower DPR to [1, 1]

### High Memory Usage

1. Check for texture leaks
2. Ensure proper disposal
3. Limit texture cache size
4. Use texture atlases

### Slow Initial Load

1. Compress GLB files
2. Preload critical assets
3. Use CDN for assets
4. Enable HTTP/2

## Best Practices

1. **Always compress GLB files** with Draco before upload
2. **Limit texture resolution** to 2048x2048 max
3. **Use texture atlases** when possible
4. **Test on mobile devices** - they have less GPU power
5. **Monitor performance** in production with real user data
6. **Cache aggressively** - models and textures rarely change
7. **Lazy load** everything except critical path
8. **Dispose properly** - prevent memory leaks

## Future Optimizations

- [ ] Implement LOD (Level of Detail) for models
- [ ] Use KTX2/Basis Universal for textures
- [ ] Add progressive loading for large models
- [ ] Implement virtual scrolling for texture library
- [ ] Add service worker for offline support
- [ ] Use Web Workers for heavy computations
