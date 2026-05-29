<?php
/**
 * Plugin Name: 3D Garment Configurator
 * Plugin URI: https://your-site.com
 * Description: Embeds a 3D garment configurator into WordPress pages
 * Version: 1.0.0
 * Author: Your Name
 * License: GPL v2 or later
 */

// Prevent direct access
if (!defined('ABSPATH')) {
    exit;
}

class GarmentConfiguratorPlugin
{
    private $configurator_url = 'https://3d-wearing-configurator.vercel.app';

    /**
     * Resolve the effective configurator base URL.
     */
    private function get_configurator_base_url()
    {
        $saved_url = get_option('garment_configurator_url', $this->configurator_url);
        return $this->sanitize_configurator_url($saved_url);
    }

    /**
     * Sanitize and validate configurator URL.
     *
     * Accept only public app origins and reject Vercel dashboard links
     * that redirect end-users to authentication.
     */
    public function sanitize_configurator_url($raw_url)
    {
        $raw_url = trim((string) $raw_url);

        if ($raw_url === '') {
            return $this->configurator_url;
        }

        $url = esc_url_raw($raw_url, array('http', 'https'));
        $parts = wp_parse_url($url);

        if (empty($parts['scheme']) || empty($parts['host'])) {
            return $this->configurator_url;
        }

        $host = strtolower($parts['host']);

        // vercel.com is the dashboard domain and usually requires login.
        if ($host === 'vercel.com' || $host === 'www.vercel.com') {
            add_settings_error(
                'garment_configurator_url',
                'garment_configurator_url_invalid_domain',
                __('Use your public app URL (for example, https://your-app.vercel.app), not a vercel.com dashboard link.', 'garment-configurator'),
                'error'
            );

            return $this->configurator_url;
        }

        $normalized_url = $parts['scheme'] . '://' . $host;
        if (!empty($parts['port'])) {
            $normalized_url .= ':' . intval($parts['port']);
        }

        return untrailingslashit($normalized_url);
    }

    public function __construct()
    {
        add_shortcode('garment_configurator', array($this, 'render_shortcode'));
        add_action('wp_enqueue_scripts', array($this, 'enqueue_scripts'));
        add_action('admin_menu', array($this, 'add_settings_page'));
        add_action('admin_init', array($this, 'register_settings'));

        // Load WooCommerce integration if WooCommerce is active
        if (class_exists('WooCommerce')) {
            require_once plugin_dir_path(__FILE__) . 'woocommerce-integration.php';
        }
    }

    /**
     * Render the configurator shortcode
     */
    public function render_shortcode($atts)
    {
        $atts = shortcode_atts(array(
            'height' => '800px',
            'variant' => 'default',
            'body_color' => '',
            'sleeves_color' => '',
            'lazy' => 'true',
            'auto_height' => 'true'
        ), $atts);

        // Use sanitized base URL to avoid protected dashboard links.
        $saved_url = $this->get_configurator_base_url();

        // Build URL with parameters
        $url = $saved_url . '/embed';
        $params = array();

        if (!empty($atts['variant'])) {
            $params[] = 'variant=' . urlencode($atts['variant']);
        }
        if (!empty($atts['body_color'])) {
            $params[] = 'bodyColor=' . urlencode($atts['body_color']);
        }
        if (!empty($atts['sleeves_color'])) {
            $params[] = 'sleevesColor=' . urlencode($atts['sleeves_color']);
        }

        if (!empty($params)) {
            $url .= '?' . implode('&', $params);
        }

        $lazy_attr = ($atts['lazy'] === 'true') ? 'loading="lazy"' : '';
        $auto_height = !empty($atts['auto_height']) && $atts['auto_height'] === 'true';

        ob_start();
        ?>
        <div class="garment-configurator-wrapper" style="width: 100%; position: relative;">
            <div id="garment-configurator-spinner"
                style="position: absolute; top: 0; left: 0; width: 100%; height: 100%; background: #f0f0f0; display: flex; align-items: center; justify-content: center; z-index: 10;">
                <div class="spinner"
                    style="border: 4px solid #f3f3f3; border-top: 4px solid #3498db; border-radius: 50%; width: 40px; height: 40px; animation: spin 1s linear infinite;">
                </div>
            </div>
            <style>
                @keyframes spin {
                    0% {
                        transform: rotate(0deg);
                    }

                    100% {
                        transform: rotate(360deg);
                    }
                }
            </style>
            <iframe id="garment-configurator-iframe" class="garment-configurator-iframe" src="<?php echo esc_url($url); ?>"
                width="100%" height="<?php echo esc_attr($atts['height']); ?>" frameborder="0" <?php echo $lazy_attr; ?>
                style="border: none; display: block; transition: height 0.3s ease;"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                data-auto-height="<?php echo $auto_height ? 'true' : 'false'; ?>"></iframe>
        </div>
        <?php
        return ob_get_clean();
    }

    /**
     * Enqueue scripts for iframe communication
     */
    public function enqueue_scripts()
    {
        if (has_shortcode(get_post()->post_content ?? '', 'garment_configurator')) {
            wp_enqueue_script(
                'garment-configurator-bridge',
                plugin_dir_url(__FILE__) . 'js/configurator-bridge.js',
                array(),
                '1.0.0',
                true
            );
        }
    }

    /**
     * Add settings page to admin menu
     */
    public function add_settings_page()
    {
        add_options_page(
            '3D Garment Configurator Settings',
            'Garment Configurator',
            'manage_options',
            'garment-configurator',
            array($this, 'render_settings_page')
        );
    }

    /**
     * Register plugin settings
     */
    public function register_settings()
    {
        register_setting('garment_configurator_settings', 'garment_configurator_url', array(
            'sanitize_callback' => array($this, 'sanitize_configurator_url'),
            'default' => $this->configurator_url,
        ));
        register_setting('garment_configurator_settings', 'garment_configurator_product_id');
    }

    /**
     * Render settings page
     */
    public function render_settings_page()
    {
        ?>
        <div class="wrap">
            <h1>3D Garment Configurator Settings</h1>
            <form method="post" action="options.php">
                <?php settings_fields('garment_configurator_settings'); ?>
                <?php do_settings_sections('garment_configurator_settings'); ?>

                <table class="form-table">
                    <tr valign="top">
                        <th scope="row">Configurator URL</th>
                        <td>
                            <input type="url" name="garment_configurator_url"
                                value="<?php echo esc_attr($this->get_configurator_base_url()); ?>"
                                class="regular-text" />
                            <p class="description">The URL where your configurator is deployed (e.g.,
                                https://your-app.vercel.app). Do not use a vercel.com dashboard URL.</p>
                        </td>
                    </tr>
                    <?php if (class_exists('WooCommerce')): ?>
                        <tr valign="top">
                            <th scope="row">WooCommerce Product ID</th>
                            <td>
                                <input type="number" name="garment_configurator_product_id"
                                    value="<?php echo esc_attr(get_option('garment_configurator_product_id', '')); ?>"
                                    class="small-text" min="1" />
                                <p class="description">The WooCommerce product ID to use for configured garments.
                                    Create a simple product in WooCommerce and enter its ID here.</p>
                            </td>
                        </tr>
                    <?php endif; ?>
                </table>

                <?php submit_button(); ?>
            </form>

            <hr>

            <h2>Usage</h2>
            <p>Use the following shortcode in your posts or pages:</p>
            <code>[garment_configurator height="800px" variant="hoodie"]</code>

            <h3>Shortcode Parameters:</h3>
            <ul>
                <li><strong>height</strong> - Height of the configurator (default: 800px)</li>
                <li><strong>variant</strong> - Garment variant: default, hoodie, tshirt (default: default)</li>
                <li><strong>body_color</strong> - Initial body color (hex code, e.g., #ff0000)</li>
                <li><strong>sleeves_color</strong> - Initial sleeves color (hex code)</li>
                <li><strong>lazy</strong> - Enable lazy loading: true or false (default: true)</li>
            </ul>

            <h3>Examples:</h3>
            <pre>[garment_configurator]</pre>
            <pre>[garment_configurator height="600px" variant="tshirt"]</pre>
            <pre>[garment_configurator variant="hoodie" body_color="#1e3a8a" sleeves_color="#dc2626"]</pre>
        </div>
        <?php
    }
}

// Initialize plugin
new GarmentConfiguratorPlugin();
