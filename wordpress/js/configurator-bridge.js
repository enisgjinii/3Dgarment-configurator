/**
 * Bridge script for WordPress <-> Configurator communication
 * Handles iframe messaging and WooCommerce cart integration
 */
(() => {
  const iframe = document.getElementById('garment-configurator-iframe');
  if (!iframe) return;

  // Store config in memory only (no persistence)
  let currentConfig = {};

  // WooCommerce cart integration
  const wooCommerce = window.garmentWooCommerce || null;

  /**
   * Add item to WooCommerce cart via AJAX
   */
  async function addToWooCommerceCart(data) {
    if (!wooCommerce) {
      console.error('WooCommerce integration not available');
      sendToConfigurator('CART_ERROR', {
        error: 'WooCommerce integration not configured',
        code: 'no_woocommerce',
      });
      return;
    }

    try {
      const formData = new FormData();
      formData.append('action', 'garment_add_to_cart');
      formData.append('nonce', wooCommerce.nonce);
      formData.append('config', JSON.stringify(data.config));
      formData.append('price', data.price || 0);
      formData.append('quantity', data.quantity || 1);

      if (data.product_id) {
        formData.append('product_id', data.product_id);
      }

      const response = await fetch(wooCommerce.ajaxUrl, {
        method: 'POST',
        body: formData,
        credentials: 'same-origin',
      });

      const result = await response.json();

      if (result.success) {
        console.log('Item added to cart:', result.data);
        sendToConfigurator('CART_SUCCESS', {
          message: result.data.message,
          cartUrl: result.data.cart_url,
          checkoutUrl: result.data.checkout_url,
          cartCount: result.data.cart_count,
          cartTotal: result.data.cart_total,
        });

        // Update mini-cart fragments if available
        if (typeof jQuery !== 'undefined') {
          jQuery(document.body).trigger('wc_fragment_refresh');
        }
      } else {
        console.error('Failed to add to cart:', result.data);
        sendToConfigurator('CART_ERROR', {
          error: result.data.message || 'Failed to add item to cart',
          code: result.data.code || 'unknown_error',
        });
      }
    } catch (error) {
      console.error('Cart request failed:', error);
      sendToConfigurator('CART_ERROR', {
        error: error.message || 'Network error',
        code: 'network_error',
      });
    }
  }

  /**
   * Redirect to cart or checkout page
   */
  function redirectToCart(url) {
    if (url) {
      window.location.href = url;
    } else if (wooCommerce && wooCommerce.cartUrl) {
      window.location.href = wooCommerce.cartUrl;
    }
  }

  // Listen for messages from configurator
  window.addEventListener('message', (event) => {
    // Validate origin in production
    // if (event.origin !== 'https://3d-wearing-configurator.vercel.app') return;

    switch (event.data.type) {
      case 'CONFIGURATOR_READY':
        console.log('Configurator is ready');
        // Hide spinner
        const spinner = document.getElementById('garment-configurator-spinner');
        if (spinner) {
          spinner.style.display = 'none';
        }

        // Send WooCommerce availability status
        sendToConfigurator('WOOCOMMERCE_STATUS', {
          available: !!wooCommerce,
          cartUrl: wooCommerce?.cartUrl,
          checkoutUrl: wooCommerce?.checkoutUrl,
        });
        break;

      case 'HEIGHT_UPDATED':
        const autoHeight = iframe.getAttribute('data-auto-height') === 'true';
        if (autoHeight && event.data.height) {
          iframe.style.height = event.data.height + 'px';
        }
        break;

      case 'CONFIG_UPDATED':
        console.log('Configuration updated:', event.data.config);
        // Store config in memory only
        currentConfig = event.data.config;

        // Trigger custom WordPress event
        const customEvent = new CustomEvent('garmentConfigUpdated', {
          detail: event.data.config,
        });
        document.dispatchEvent(customEvent);
        break;

      case 'ADD_TO_CART':
        console.log('Add to cart requested:', event.data);
        addToWooCommerceCart(event.data);
        break;

      case 'REDIRECT_TO_CART':
        redirectToCart(event.data.url);
        break;

      case 'REDIRECT_TO_CHECKOUT':
        if (wooCommerce && wooCommerce.checkoutUrl) {
          window.location.href = wooCommerce.checkoutUrl;
        }
        break;
    }
  });

  // Send message to configurator
  function sendToConfigurator(type, data) {
    if (iframe && iframe.contentWindow) {
      iframe.contentWindow.postMessage(
        {
          type: type,
          ...data,
        },
        '*',
      );
    }
  }

  // Expose API for WordPress themes/plugins
  window.GarmentConfigurator = {
    setConfig: (config) => {
      currentConfig = config;
      sendToConfigurator('SET_CONFIG', { config: config });
    },
    getConfig: () => currentConfig,
    addToCart: (options = {}) => {
      addToWooCommerceCart({
        config: currentConfig,
        price: options.price,
        quantity: options.quantity || 1,
        product_id: options.product_id,
      });
    },
    isWooCommerceAvailable: () => !!wooCommerce,
  };
})();
