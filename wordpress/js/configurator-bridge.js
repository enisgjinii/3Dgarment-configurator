/**
 * Bridge script for WordPress <-> Configurator communication
 */
(() => {
  const iframe = document.getElementById('garment-configurator-iframe');
  if (!iframe) return;

  // Store config in memory only (no persistence)
  let currentConfig = {};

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
        // You can send initial config here if needed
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
  };
})();
