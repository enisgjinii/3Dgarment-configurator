# WordPress Plugin Installation

## Quick Start

1. **Upload Plugin**
   - Download the `wordpress` folder
   - Rename it to `garment-configurator`
   - Upload to `/wp-content/plugins/`
   - Activate in WordPress admin

2. **Configure**
   - Go to Settings → Garment Configurator
   - Enter your Vercel deployment URL
   - Save changes

3. **Use Shortcode**
   \`\`\`
   [garment_configurator]
   \`\`\`

## Shortcode Examples

### Basic Usage
\`\`\`
[garment_configurator]
\`\`\`

### Custom Height
\`\`\`
[garment_configurator height="600px"]
\`\`\`

### Specific Variant
\`\`\`
[garment_configurator variant="hoodie"]
\`\`\`

### With Initial Colors
\`\`\`
[garment_configurator variant="tshirt" body_color="#1e3a8a" sleeves_color="#dc2626"]
\`\`\`

### Disable Lazy Loading
\`\`\`
[garment_configurator lazy="false"]
\`\`\`

## Advanced Integration

### JavaScript API

The plugin exposes a JavaScript API for advanced integrations:

\`\`\`javascript
// Set configuration programmatically
window.GarmentConfigurator.setConfig({
  body: { color: '#ff0000', texture: null },
  sleeves: { color: '#0000ff', texture: null },
  neckTrim: { color: '#000000', texture: null },
  logo: null,
  variant: 'hoodie'
});

// Get current configuration
const config = window.GarmentConfigurator.getConfig();
console.log(config);
\`\`\`

### Listen for Configuration Changes

\`\`\`javascript
document.addEventListener('garmentConfigUpdated', function(event) {
  console.log('New configuration:', event.detail);
  
  // Send to your backend
  fetch('/wp-json/your-plugin/v1/save-config', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(event.detail)
  });
});
\`\`\`

### WooCommerce Integration

Add to your theme's `functions.php`:

\`\`\`php
// Add configurator to product page
add_action('woocommerce_before_add_to_cart_button', function() {
    if (has_term('customizable', 'product_cat')) {
        echo do_shortcode('[garment_configurator variant="hoodie"]');
    }
});

// Save configuration with order
add_action('woocommerce_checkout_create_order_line_item', function($item, $cart_item_key, $values, $order) {
    if (isset($_POST['garment_config'])) {
        $item->add_meta_data('Garment Configuration', $_POST['garment_config']);
    }
}, 10, 4);
\`\`\`

## Performance Optimization

### 1. Page-Specific Loading

Only load on specific pages:

\`\`\`php
function load_configurator_conditionally() {
    if (is_page('custom-garments')) {
        // Plugin will auto-load
    }
}
add_action('wp', 'load_configurator_conditionally');
\`\`\`

### 2. Disable WordPress Features

Add to theme's `functions.php`:

\`\`\`php
function optimize_configurator_page() {
    if (has_shortcode(get_post()->post_content ?? '', 'garment_configurator')) {
        // Disable emoji scripts
        remove_action('wp_head', 'print_emoji_detection_script', 7);
        remove_action('wp_print_styles', 'print_emoji_styles');
        
        // Disable jQuery if not needed
        wp_deregister_script('jquery');
    }
}
add_action('wp_enqueue_scripts', 'optimize_configurator_page', 100);
\`\`\`

### 3. Caching

Compatible with:
- WP Rocket
- W3 Total Cache
- WP Super Cache
- LiteSpeed Cache

The iframe content is served from Vercel CDN, so WordPress caching won't affect configurator performance.

## Troubleshooting

### Configurator Not Loading

1. Check browser console for errors
2. Verify Vercel URL in settings
3. Ensure WebGL is supported
4. Check for JavaScript conflicts

### CORS Issues

Add to Next.js `next.config.mjs`:

\`\`\`javascript
async headers() {
  return [
    {
      source: '/embed',
      headers: [
        { 
          key: 'Access-Control-Allow-Origin', 
          value: 'https://your-wordpress-site.com' 
        }
      ]
    }
  ]
}
\`\`\`

### Slow Loading

1. Enable lazy loading: `lazy="true"`
2. Reduce height for above-the-fold content
3. Use WordPress caching plugin
4. Enable Vercel Edge Network

## Security

### Content Security Policy

Add to WordPress:

\`\`\`php
function add_csp_header() {
    if (has_shortcode(get_post()->post_content ?? '', 'garment_configurator')) {
        header("Content-Security-Policy: frame-src https://your-configurator.vercel.app");
    }
}
add_action('send_headers', 'add_csp_header');
\`\`\`

### Validate Origins

Update `configurator-bridge.js`:

\`\`\`javascript
if (event.origin !== 'https://your-configurator.vercel.app') return;
\`\`\`

## Support

For issues or questions:
- Check documentation: `/docs/INTEGRATION.md`
- Review performance guide: `/docs/PERFORMANCE.md`
- Contact support: support@your-site.com
