'use client';

import { useState, useEffect } from 'react';
import { ConfiguratorControls } from './configurator-controls';
import BabylonViewer from './babylon-viewer';
import type { GarmentConfig } from '@/lib/types/garment';
// Babylon viewer does not expose a renderer; we keep the UI simple

interface GarmentConfiguratorProps {
  initialConfig?: GarmentConfig | null;
  garmentType?: 'dress' | 'co-ord' | null;
  coordBottom?: 'skirt' | 'pants' | null;
}

export function GarmentConfigurator({ initialConfig, garmentType, coordBottom }: GarmentConfiguratorProps) {
  const [selectedModel, setSelectedModel] = useState('neck-scoop_sleeve-ruffle_skirt-drawstring.gltf');
  const [autoRotate, setAutoRotate] = useState(false);
  const [showBody, setShowBody] = useState(true);
  const [activeSection, setActiveSection] = useState('');
  // no renderer reference needed
  const [config, setConfig] = useState<GarmentConfig>({
    body: { color: '#ffffff', texture: null },
    sleeves: { color: '#ffffff', texture: null },
    neckTrim: { color: '#000000', texture: null },
    logo: null,
    variant: 'neck-scoop_sleeve-ruffle_skirt-drawstring.gltf',
    // default podium color
    podiumColor: '#f5f5f5',
    addPocket: false,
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

  const handleAutoRotateChange = (newAutoRotate: boolean) => {
    setAutoRotate(newAutoRotate);
  };

  const handlePanelTouch = (_panelKey: string | null) => {
    // Open the colors section and ensure controls are visible on mobile
    setActiveSection('colors');

    // On mobile, automatically close the sheet shortly after selection so user returns to the model
    if (typeof window !== 'undefined' && window.innerWidth <= 768) {
      window.setTimeout(() => setActiveSection(''), 650);
    }

    // TODO: could also set a focusedPanel state to scroll/highlight the specific panel in controls
    // noop in Babylon viewer for now
  };
  const steps = [
    { n: 1, label: 'Design' },
    { n: 2, label: 'Customize' },
    { n: 3, label: 'Size & Fit' },
  ];

  return (
    <div className="flex w-full h-full bg-background">
      <ConfiguratorControls
        config={config}
        onChange={setConfig}
        selectedModel={selectedModel}
        onModelChange={setSelectedModel}
        autoRotate={autoRotate}
        onAutoRotateChange={handleAutoRotateChange}
        showBody={showBody}
        onShowBodyChange={(v: boolean) => setShowBody(v)}
        activeSection={activeSection}
        onSectionChange={(section) => setActiveSection((prev) => (prev === section ? '' : section))}
        steps={steps}
      />

      <BabylonViewer
        selectedModel={selectedModel}
        autoRotate={autoRotate}
        showBody={showBody}
        config={config}
        onAutoRotateChange={handleAutoRotateChange}
        onShowBodyChange={setShowBody}
      />
    </div>
  );
}