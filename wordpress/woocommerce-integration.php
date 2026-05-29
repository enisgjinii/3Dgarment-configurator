<?php
/**
 * WooCommerce Integration for 3D Garment Configurator
 * Handles adding configured garments to WooCommerce cart
 * 
 * @package GarmentConfigurator
 */

// Prevent direct access
if (!defined('ABSPATH')) {
    exit;
}

/**
 * Main WooCommerce Integration Class
 */
class GarmentWooCommerceIntegration
{
    /**
     * Initialize hooks
     */
    public function __construct()
    {
        // Skip if WooCommerce is not active
        if (!class_exists('WooCommerce')) {
            return;
        }

        // AJAX handlers for logged-in and guest users
        add_action('wp_ajax_garment_add_to_cart', [$this, 'ajax_add_to_cart']);
        add_action('wp_ajax_nopriv_garment_add_to_cart', [$this, 'ajax_add_to_cart']);

        // Cart item data
        add_filter('woocommerce_add_cart_item_data', [$this, 'add_cart_item_data'], 10, 3);
        add_filter('woocommerce_get_item_data', [$this, 'display_cart_item_data'], 10, 2);

        // Cart item price
        add_action('woocommerce_before_calculate_totals', [$this, 'set_custom_price'], 20, 1);

        // Order meta
        add_action('woocommerce_checkout_create_order_line_item', [$this, 'add_order_item_meta'], 10, 4);

        // Enqueue scripts
        add_action('wp_enqueue_scripts', [$this, 'enqueue_scripts']);
    }

    /**
     * Enqueue necessary scripts
     */
    public function enqueue_scripts()
    {
        if (!is_admin() && function_exists('has_shortcode')) {
            global $post;
            if ($post && has_shortcode($post->post_content, 'garment_configurator')) {
                wp_localize_script('garment-configurator-bridge', 'garmentWooCommerce', [
                    'ajaxUrl' => admin_url('admin-ajax.php'),
                    'nonce' => wp_create_nonce('garment_add_to_cart'),
                    'cartUrl' => wc_get_cart_url(),
                    'checkoutUrl' => wc_get_checkout_url(),
                ]);
            }
        }
    }

    /**
     * AJAX handler for adding items to cart
     */
    public function ajax_add_to_cart()
    {
        // Verify nonce
        if (!check_ajax_referer('garment_add_to_cart', 'nonce', false)) {
            wp_send_json_error([
                'message' => 'Security check failed',
                'code' => 'invalid_nonce'
            ], 403);
        }

        // Get and validate product ID
        $product_id = isset($_POST['product_id']) ? absint($_POST['product_id']) : 0;
        if (!$product_id) {
            $product_id = get_option('garment_configurator_product_id', 0);
        }

        if (!$product_id) {
            wp_send_json_error([
                'message' => 'No product configured for garment configurator',
                'code' => 'no_product'
            ], 400);
        }

        // Check if product exists
        $product = wc_get_product($product_id);
        if (!$product) {
            wp_send_json_error([
                'message' => 'Product not found',
                'code' => 'product_not_found'
            ], 404);
        }

        // Get configuration from request
        $config = isset($_POST['config']) ? $this->sanitize_config($_POST['config']) : [];
        $price = isset($_POST['price']) ? floatval($_POST['price']) : null;
        $quantity = isset($_POST['quantity']) ? absint($_POST['quantity']) : 1;

        // Prepare cart item data
        $cart_item_data = [
            'garment_config' => $config,
            'garment_custom_price' => $price,
            'garment_unique_key' => md5(json_encode($config) . time())
        ];

        // Add to cart
        $cart_item_key = WC()->cart->add_to_cart(
            $product_id,
            $quantity,
            0, // variation_id
            [], // variation
            $cart_item_data
        );

        if ($cart_item_key) {
            wp_send_json_success([
                'message' => 'Item added to cart successfully',
                'cart_item_key' => $cart_item_key,
                'cart_url' => wc_get_cart_url(),
                'checkout_url' => wc_get_checkout_url(),
                'cart_count' => WC()->cart->get_cart_contents_count(),
                'cart_total' => WC()->cart->get_cart_total()
            ]);
        } else {
            wp_send_json_error([
                'message' => 'Failed to add item to cart',
                'code' => 'add_to_cart_failed'
            ], 500);
        }
    }

    /**
     * Sanitize configuration data
     */
    private function sanitize_config($config)
    {
        if (is_string($config)) {
            $config = json_decode(stripslashes($config), true);
        }

        if (!is_array($config)) {
            return [];
        }

        $sanitized = [];

        // Sanitize known fields
        $allowed_keys = [
            'model', 'variant', 'size', 'pocketOption', 'pocketOptionId', 'pocketOptionName',
            'pattern', 'patternId', 'body', 'sleeves', 'neckTrim', 'logo', 'measurements',
            'podiumColor', 'customSizingType', 'additionalNotes', 'customFileUrl',
            'applyCustomFileToModel', 'addPocket'
        ];

        foreach ($allowed_keys as $key) {
            if (isset($config[$key])) {
                if (is_array($config[$key])) {
                    $sanitized[$key] = $this->sanitize_array_recursive($config[$key]);
                } else {
                    $sanitized[$key] = sanitize_text_field($config[$key]);
                }
            }
        }

        return $sanitized;
    }

    /**
     * Recursively sanitize array values
     */
    private function sanitize_array_recursive($arr)
    {
        $sanitized = [];
        foreach ($arr as $key => $value) {
            $clean_key = sanitize_text_field($key);
            if (is_array($value)) {
                $sanitized[$clean_key] = $this->sanitize_array_recursive($value);
            } elseif (is_numeric($value)) {
                $sanitized[$clean_key] = floatval($value);
            } elseif (is_bool($value)) {
                $sanitized[$clean_key] = $value;
            } elseif (is_string($value) && preg_match('/^https?:\/\//i', $value)) {
                $sanitized[$clean_key] = esc_url_raw($value);
            } else {
                $sanitized[$clean_key] = sanitize_text_field($value);
            }
        }
        return $sanitized;
    }

    /**
     * Add custom data to cart item
     */
    public function add_cart_item_data($cart_item_data, $product_id, $variation_id)
    {
        // Data is already added via AJAX handler
        // This hook ensures it persists through cart operations
        return $cart_item_data;
    }

    /**
     * Display configuration in cart
     */
    public function display_cart_item_data($item_data, $cart_item)
    {
        if (!isset($cart_item['garment_config'])) {
            return $item_data;
        }

        $config = $cart_item['garment_config'];

        // Display model/variant
        if (!empty($config['variant'])) {
            $model_name = $this->format_model_name($config['variant']);
            $item_data[] = [
                'key' => __('Design', 'garment-configurator'),
                'value' => $model_name
            ];
        }

        // Display colors
        if (!empty($config['body']['color'])) {
            $item_data[] = [
                'key' => __('Body Color', 'garment-configurator'),
                'value' => '<span style="display:inline-block;width:16px;height:16px;background:' . 
                    esc_attr($config['body']['color']) . ';border:1px solid #ccc;vertical-align:middle;margin-right:5px;"></span>' . 
                    esc_html($config['body']['color'])
            ];
        }

        if (!empty($config['sleeves']['color'])) {
            $item_data[] = [
                'key' => __('Sleeves Color', 'garment-configurator'),
                'value' => '<span style="display:inline-block;width:16px;height:16px;background:' . 
                    esc_attr($config['sleeves']['color']) . ';border:1px solid #ccc;vertical-align:middle;margin-right:5px;"></span>' . 
                    esc_html($config['sleeves']['color'])
            ];
        }

        // Display size
        if (!empty($config['size'])) {
            $item_data[] = [
                'key' => __('Size', 'garment-configurator'),
                'value' => esc_html($config['size'])
            ];
        }

        if (!empty($config['measurements']) && is_array($config['measurements'])) {
            $unit = (!empty($config['measurements']['unit']) && $config['measurements']['unit'] === 'in') ? 'in' : 'cm';
            $item_data[] = [
                'key' => __('Measurement Unit', 'garment-configurator'),
                'value' => $unit === 'in' ? __('Inches (in)', 'garment-configurator') : __('Centimeters (cm)', 'garment-configurator')
            ];
        }

        // Display pattern
        if (!empty($config['pattern'])) {
            $item_data[] = [
                'key' => __('Pattern', 'garment-configurator'),
                'value' => esc_html($config['pattern'])
            ];
        }

        if (!empty($config['customFileUrl'])) {
            $item_data[] = [
                'key' => __('Reference File', 'garment-configurator'),
                'value' => esc_url($config['customFileUrl'])
            ];
        }

        return $item_data;
    }

    /**
     * Format measurement object keys into readable labels.
     */
    private function format_measurement_label($key)
    {
        $labels = [
            'bust' => 'Bust/Chest',
            'waist' => 'Waist',
            'hips' => 'Hips',
            'shoulderWidth' => 'Shoulder Width',
            'sleeveLength' => 'Arm Length',
            'dressLength' => 'Garment Length',
            'height' => 'Height',
            'preferredFit' => 'Preferred Fit',
            'notes' => 'Measurement Notes',
        ];

        if (isset($labels[$key])) {
            return $labels[$key];
        }

        $label = preg_replace('/([a-z])([A-Z])/', '$1 $2', $key);
        return ucwords(str_replace(['_', '-'], ' ', $label));
    }

    /**
     * Format model filename to readable name
     */
    private function format_model_name($filename)
    {
        // Remove file extension
        $name = preg_replace('/\.(gltf|glb)$/i', '', $filename);
        // Replace underscores and dashes with spaces
        $name = str_replace(['_', '-'], ' ', $name);
        // Title case
        return ucwords($name);
    }

    /**
     * Set custom price for cart item
     */
    public function set_custom_price($cart)
    {
        if (is_admin() && !defined('DOING_AJAX')) {
            return;
        }

        if (did_action('woocommerce_before_calculate_totals') >= 2) {
            return;
        }

        foreach ($cart->get_cart() as $cart_item) {
            if (isset($cart_item['garment_custom_price']) && $cart_item['garment_custom_price'] > 0) {
                $cart_item['data']->set_price($cart_item['garment_custom_price']);
            }
        }
    }

    /**
     * Add configuration to order item meta
     */
    public function add_order_item_meta($item, $cart_item_key, $values, $order)
    {
        if (!isset($values['garment_config'])) {
            return;
        }

        $config = $values['garment_config'];

        // Store full config as JSON for backend reference
        $item->add_meta_data('_garment_config_json', json_encode($config), true);

        // Store readable values for display
        if (!empty($config['variant'])) {
            $item->add_meta_data(__('Design', 'garment-configurator'), $this->format_model_name($config['variant']), true);
        }

        if (!empty($config['body']['color'])) {
            $item->add_meta_data(__('Body Color', 'garment-configurator'), $config['body']['color'], true);
        }

        if (!empty($config['sleeves']['color'])) {
            $item->add_meta_data(__('Sleeves Color', 'garment-configurator'), $config['sleeves']['color'], true);
        }

        if (!empty($config['size'])) {
            $item->add_meta_data(__('Size', 'garment-configurator'), $config['size'], true);
        }

        if (!empty($config['pattern'])) {
            $item->add_meta_data(__('Pattern', 'garment-configurator'), $config['pattern'], true);
        }

        if (!empty($config['patternId'])) {
            $item->add_meta_data(__('Pattern ID', 'garment-configurator'), $config['patternId'], true);
        }

        if (!empty($config['pocketOptionName'])) {
            $item->add_meta_data(__('Pocket Option', 'garment-configurator'), $config['pocketOptionName'], true);
        } elseif (!empty($config['pocketOptionId'])) {
            $item->add_meta_data(__('Pocket Option', 'garment-configurator'), $config['pocketOptionId'], true);
        }

        if (!empty($config['customFileUrl'])) {
            $item->add_meta_data(__('Reference File', 'garment-configurator'), esc_url_raw($config['customFileUrl']), true);
        }

        if (!empty($config['additionalNotes'])) {
            $item->add_meta_data(__('Additional Requirements', 'garment-configurator'), $config['additionalNotes'], true);
        }

        // Store measurements if present
        if (!empty($config['measurements']) && is_array($config['measurements'])) {
            $unit = (!empty($config['measurements']['unit']) && $config['measurements']['unit'] === 'in') ? 'in' : 'cm';
            $item->add_meta_data(__('Measurement Unit', 'garment-configurator'), $unit === 'in' ? 'Inches (in)' : 'Centimeters (cm)', true);

            foreach ($config['measurements'] as $measurement_key => $measurement_value) {
                if ($measurement_key === 'unit' || $measurement_value === '' || $measurement_value === null) {
                    continue;
                }

                $value = is_numeric($measurement_value) ? $measurement_value . ' ' . $unit : $measurement_value;
                $item->add_meta_data(
                    __('Measurement - ', 'garment-configurator') . $this->format_measurement_label($measurement_key),
                    $value,
                    true
                );
            }

            $item->add_meta_data('_garment_measurements', json_encode($config['measurements']), true);
        }
    }
}

// Initialize integration
new GarmentWooCommerceIntegration();
