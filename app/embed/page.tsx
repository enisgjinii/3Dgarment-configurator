'use client';

import { useEffect, useState, Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { GarmentConfigurator } from '@/components/garment-configurator';
import type { GarmentConfig } from '@/lib/types/garment';

function EmbedContent() {
  const searchParams = useSearchParams();
  const [initialConfig, setInitialConfig] = useState<GarmentConfig | null>(null);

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

      if (event.data.type === 'SET_CONFIG') {
        setInitialConfig(event.data.config);
      }
    };

    window.addEventListener('message', handleMessage);

    // Notify parent that embed is ready
    window.parent.postMessage({ type: 'CONFIGURATOR_READY' }, '*');

    // Setup ResizeObserver to report height changes
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        // Send height to parent
        window.parent.postMessage({
          type: 'HEIGHT_UPDATED',
          height: entry.contentRect.height
        }, '*');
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
        body: { color: bodyColor || '#ffffff', texture: null },
        sleeves: { color: sleevesColor || '#ffffff', texture: null },
        neckTrim: { color: '#000000', texture: null },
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
    <div className="w-full min-h-screen bg-white">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-extrabold text-gray-900 mb-4 tracking-tight">
            Design Your Perfect Garment
          </h1>
          <p className="text-xl text-gray-700 max-w-2xl mx-auto mb-2">
            Create custom clothing with our advanced 3D configurator.
          </p>
          <p className="text-base text-gray-500 max-w-2xl mx-auto">
            Choose from hundreds of design combinations and see your creation come to life.
          </p>
        </div>

        <div className="w-full h-[800px] relative rounded-2xl overflow-hidden shadow-xl bg-gray-50">
          <GarmentConfigurator initialConfig={initialConfig} />
        </div>
      </div>
    </div>
  );
}

export default function EmbedPage() {
  return (
    <Suspense
      fallback={<div className="w-full h-screen flex items-center justify-center">Loading...</div>}
    >
      <EmbedContent />
    </Suspense>
  );
}
