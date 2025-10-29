/**
 * Bridge script for WordPress <-> Configurator communication
 */
(() => {
  const iframe = document.getElementById('garment-configurator-iframe');
  if (!iframe) return;

  // Listen for messages from configurator
  window.addEventListener('message', (event) => {
    // Validate origin in production
    // if (event.origin !== 'https://your-configurator.vercel.app') return;

    switch (event.data.type) {
      case 'CONFIGURATOR_READY':
        console.log('Configurator is ready');
        // You can send initial config here if needed
        break;

      case 'CONFIG_UPDATED':
        console.log('Configuration updated:', event.data.config);
        // Store config in localStorage or send to server
        localStorage.setItem('garment_config', JSON.stringify(event.data.config));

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

  // Example: Load saved config on page load
  window.addEventListener('load', () => {
    const savedConfig = localStorage.getItem('garment_config');
    if (savedConfig) {
      try {
        const config = JSON.parse(savedConfig);
        sendToConfigurator('SET_CONFIG', { config: config });
      } catch (e) {
        console.error('Failed to parse saved config:', e);
      }
    }
  });

  // Expose API for WordPress themes/plugins
  window.GarmentConfigurator = {
    setConfig: (config) => {
      sendToConfigurator('SET_CONFIG', { config: config });
    },
    getConfig: () => JSON.parse(localStorage.getItem('garment_config') || '{}'),
  };
})();
