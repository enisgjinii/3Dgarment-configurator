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
      // Validate origin in production
      // if (event.origin !== 'https://your-wordpress-site.com') return;

      if (event.data.type === 'SET_CONFIG') {
        setInitialConfig(event.data.config);
      }
    };

    window.addEventListener('message', handleMessage);

    // Notify parent that embed is ready
    window.parent.postMessage({ type: 'CONFIGURATOR_READY' }, '*');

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

    return () => window.removeEventListener('message', handleMessage);
  }, [searchParams]);

  return (
    <div className="w-full h-screen">
      <GarmentConfigurator initialConfig={initialConfig} />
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
