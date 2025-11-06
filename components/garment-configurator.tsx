'use client';

import { useState, useEffect } from 'react';
import { ModernConfiguratorControls } from './modern-configurator-controls';
import { MobileBottomNav } from './mobile-bottom-nav';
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
  const [currentStep, setCurrentStep] = useState(1);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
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
    <div className="flex w-full h-full bg-slate-900 overflow-hidden relative">
      {/* 3D Viewer - Full screen */}
      <div className="flex-1 relative min-w-0 pb-20 md:pb-0">
        <BabylonViewer
          selectedModel={selectedModel}
          autoRotate={autoRotate}
          showBody={showBody}
          config={config}
          onAutoRotateChange={handleAutoRotateChange}
          onShowBodyChange={setShowBody}
        />
      </div>

      {/* Desktop Sidebar */}
      <div className="hidden md:block h-full">
        <ModernConfiguratorControls
          config={config}
          onChange={setConfig}
          garmentType={garmentType}
          coordBottom={coordBottom}
          currentStep={currentStep}
          onStepChange={setCurrentStep}
        />
      </div>

      {/* Mobile Bottom Sheet */}
      <div className="md:hidden">
        {/* Backdrop */}
        {isSheetOpen && (
          <div
            className="fixed inset-0 bg-black/50 z-40"
            onClick={() => setIsSheetOpen(false)}
          />
        )}

        {/* Bottom Sheet */}
        <div
          className={`fixed left-0 right-0 bottom-0 bg-black border-t border-slate-800 rounded-t-2xl z-50 transition-transform duration-300 ease-out ${isSheetOpen ? 'translate-y-0' : 'translate-y-full'
            }`}
          style={{ maxHeight: '85vh' }}
        >
          <div className="flex flex-col h-full max-h-[85vh]">
            {/* Sheet Handle */}
            <div className="flex justify-center py-2 border-b border-slate-800">
              <div className="w-12 h-1 bg-slate-600 rounded-full" />
            </div>

            {/* Sheet Content */}
            <div className="flex-1 overflow-hidden">
              <ModernConfiguratorControls
                config={config}
                onChange={setConfig}
                garmentType={garmentType}
                coordBottom={coordBottom}
                currentStep={currentStep}
                onStepChange={setCurrentStep}
                isMobileSheet={true}
              />
            </div>
          </div>
        </div>

        {/* Bottom Navigation */}
        <MobileBottomNav
          currentStep={currentStep}
          onStepChange={setCurrentStep}
          onToggleSheet={() => setIsSheetOpen(!isSheetOpen)}
        />
      </div>
    </div>
  );
}