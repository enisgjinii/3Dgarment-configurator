'use client';

import { useState, useEffect } from 'react';
import { ConfiguratorControls } from './configurator-controls';
import { LazyCanvas } from './lazy-canvas';
import type { GarmentConfig } from '@/lib/types/garment';
import { PerformanceMonitor } from './performance-monitor';
import type * as THREE from 'three';

interface GarmentConfiguratorProps {
  initialConfig?: GarmentConfig | null;
}

export function GarmentConfigurator({ initialConfig }: GarmentConfiguratorProps) {
  const [selectedModel, setSelectedModel] = useState('neck-scoop_sleeve-ruffle_skirt-drawstring.glb');
  const [showBody, setShowBody] = useState(false);
  const [autoRotate, setAutoRotate] = useState(false);
  const [activeSection, setActiveSection] = useState('');
  const [showPerformance, setShowPerformance] = useState(false);
  const [renderer, setRenderer] = useState<THREE.WebGLRenderer | undefined>(undefined);
  const [config, setConfig] = useState<GarmentConfig>({
    body: { color: '#ffffff', texture: null },
    sleeves: { color: '#ffffff', texture: null },
    neckTrim: { color: '#000000', texture: null },
    logo: null,
    variant: 'neck-scoop_sleeve-ruffle_skirt-drawstring.glb',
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
    if (newAutoRotate) {
      setShowBody(false);
    }
  };

  const handleShowBodyChange = (v: boolean) => {
    // Prevent enabling the body when autorotate is active
    if (v && autoRotate) return;
    setShowBody(v);
  };

  const handlePanelTouch = (panelKey: string | null) => {
    // Open the colors section and ensure controls are visible on mobile
    setActiveSection('colors');
    // If the touched panel is body, ensure the body is visible
    if (panelKey === 'body' && !autoRotate) setShowBody(true);

    // On mobile, automatically close the sheet shortly after selection so user returns to the model
    if (typeof window !== 'undefined' && window.innerWidth <= 768) {
      window.setTimeout(() => setActiveSection(''), 650);
    }

    // TODO: could also set a focusedPanel state to scroll/highlight the specific panel in controls
    console.log('Panel touched:', panelKey);
  };
  return (
    <div className="flex w-full h-full bg-background">
      <ConfiguratorControls
        config={config}
        onChange={setConfig}
        selectedModel={selectedModel}
        onModelChange={setSelectedModel}
        showBody={showBody}
        onShowBodyChange={handleShowBodyChange}
        autoRotate={autoRotate}
        onAutoRotateChange={handleAutoRotateChange}
        showPerformance={showPerformance}
        onShowPerformanceChange={(v) => setShowPerformance(v)}
        activeSection={activeSection}
        onSectionChange={(section) => setActiveSection((prev) => (prev === section ? '' : section))}
      />

      <LazyCanvas
        config={config}
        selectedModel={selectedModel}
        showBody={showBody}
        onPanelTouch={handlePanelTouch}
        autoRotate={autoRotate}
        onRendererReady={(r) => setRenderer(r)}
      />
      {/* Performance overlay — rendered when user toggles it (or in dev) */}
      <PerformanceMonitor gl={renderer} visible={showPerformance} />
    </div>
  );
}
