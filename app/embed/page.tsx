'use client';

import { useEffect, useState, Suspense, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import { GarmentConfigurator } from '@/components/garment-configurator';
import type { GarmentConfig } from '@/lib/types/garment';
import toast from 'react-hot-toast';

function EmbedContent() {
  const searchParams = useSearchParams();
  const [initialConfig, setInitialConfig] = useState<GarmentConfig | null>(null);
  const [wooCommerceAvailable, setWooCommerceAvailable] = useState(false);

  // Handler for cart success
  const handleCartSuccess = useCallback(
    (data: { message: string; cartUrl: string; checkoutUrl: string }) => {
      toast.success(data.message || 'Added to cart!');
      // Optionally redirect or show options
    },
    [],
  );

  // Handler for cart error
  const handleCartError = useCallback((data: { error: string; code: string }) => {
    toast.error(data.error || 'Failed to add to cart');
  }, []);

  useEffect(() => {
    // Listen for messages from parent (WordPress)
    const handleMessage = (event: MessageEvent) => {
      // Validate origin - strict check in production
      const allowedOrigins = [
        'http://localhost:8000', // WordPress Local
        'https://your-wordpress-site.com', // Production WordPress
      ];

      // In development/demo, we might want to be more permissive or strict based on env
      // if (!allowedOrigins.includes(event.origin)) {
      //   console.warn('Received message from unauthorized origin:', event.origin);
      //   return;
      // }

      switch (event.data.type) {
        case 'SET_CONFIG':
          setInitialConfig(event.data.config);
          break;
        case 'WOOCOMMERCE_STATUS':
          setWooCommerceAvailable(event.data.available);
          break;
        case 'CART_SUCCESS':
          handleCartSuccess(event.data);
          break;
        case 'CART_ERROR':
          handleCartError(event.data);
          break;
      }
    };

    window.addEventListener('message', handleMessage);

    // Notify parent that embed is ready
    window.parent.postMessage({ type: 'CONFIGURATOR_READY' }, '*');

    // Setup ResizeObserver to report height changes
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        // Send height to parent
        window.parent.postMessage(
          {
            type: 'HEIGHT_UPDATED',
            height: entry.contentRect.height,
          },
          '*',
        );
      }
    });

    // Observe the document body or a specific wrapper
    resizeObserver.observe(document.body);

    // Parse URL parameters for initial config
    const variant = searchParams.get('variant');
    const bodyColor = searchParams.get('bodyColor');
    const sleevesColor = searchParams.get('sleevesColor');

    if (variant || bodyColor || sleevesColor) {
      setInitialConfig({
        body: { color: bodyColor || '#ffffff', texture: null, textureScale: undefined },
        sleeves: {
          color: sleevesColor || '#ffffff',
          texture: null,
          textureScale: undefined,
        },
        neckTrim: { color: '#000000', texture: null, textureScale: undefined },
        logo: null,
        variant: variant || 'default',
      });
    }

    return () => {
      window.removeEventListener('message', handleMessage);
      resizeObserver.disconnect();
    };
  }, [searchParams]);

  return (
    <div className="flex min-h-[100dvh] w-full items-stretch justify-center bg-gray-50 sm:items-center sm:p-4">
      <div className="relative h-[100dvh] w-full overflow-hidden bg-white sm:h-[600px] sm:max-w-7xl sm:rounded-2xl sm:shadow-xl">
        <GarmentConfigurator initialConfig={initialConfig} />
      </div>
    </div>
  );
}

export default function EmbedPage() {
  return (
    <Suspense
      fallback={<div className="flex min-h-[100dvh] w-full items-center justify-center">Loading...</div>}
    >
      <EmbedContent />
    </Suspense>
  );
}
