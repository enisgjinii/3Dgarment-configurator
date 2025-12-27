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
    <div className="w-full h-screen flex items-center justify-center bg-gray-50">
      <div className="w-full max-w-7xl h-[600px] relative rounded-2xl overflow-hidden shadow-xl bg-white">
        <GarmentConfigurator initialConfig={initialConfig} />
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
