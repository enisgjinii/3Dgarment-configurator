'use client';

import { useState, useEffect } from 'react';
import { ConfiguratorControls } from './configurator-controls';
import { LazyCanvas } from './lazy-canvas';
import type { GarmentConfig } from '@/lib/types/garment';

interface GarmentConfiguratorProps {
  initialConfig?: GarmentConfig | null;
}

export function GarmentConfigurator({ initialConfig }: GarmentConfiguratorProps) {
  const [selectedModel, setSelectedModel] = useState('default');
  const [showBody, setShowBody] = useState(false);
  const [activeSection, setActiveSection] = useState('');
  const [config, setConfig] = useState<GarmentConfig>({
    body: { color: '#ffffff', texture: null },
    sleeves: { color: '#ffffff', texture: null },
    neckTrim: { color: '#000000', texture: null },
    logo: null,
    variant: 'default',
  });

  useEffect(() => {
    if (initialConfig) {
      setConfig(initialConfig);
      if (initialConfig.variant) {
        setSelectedModel(initialConfig.variant);
      }
    }
  }, [initialConfig]);

  useEffect(() => {
    if (window.parent !== window) {
      window.parent.postMessage(
        {
          type: 'CONFIG_UPDATED',
          config,
        },
        '*',
      );
    }
  }, [config]);

  return (
    <div className="flex w-full h-full bg-background">
      <ConfiguratorControls
        config={config}
        onChange={setConfig}
        selectedModel={selectedModel}
        onModelChange={setSelectedModel}
        showBody={showBody}
        onShowBodyChange={setShowBody}
        activeSection={activeSection}
        onSectionChange={(section) => setActiveSection((prev) => (prev === section ? '' : section))}
      />

      <LazyCanvas config={config} selectedModel={selectedModel} showBody={showBody} />
    </div>
  );
}
