'use client';

import { useState, useEffect } from 'react';
import { ModernConfiguratorControls } from './modern-configurator-controls';
import { MobileBottomNav } from './mobile-bottom-nav';
import BabylonViewer from './babylon-viewer';
import type { GarmentConfig } from '@/lib/types/garment';
import { TooltipProvider } from '@/components/ui/tooltip';
// Babylon viewer does not expose a renderer; we keep the UI simple

interface GarmentConfiguratorProps {
  initialConfig?: GarmentConfig | null;
  garmentType?: 'dress' | 'co-ord' | null;
  coordBottom?: 'skirt' | 'pants' | null;
}

export function GarmentConfigurator({
  initialConfig,
  garmentType,
  coordBottom,
}: GarmentConfiguratorProps) {
  const [selectedModel, setSelectedModel] = useState(
    'neck-scoop_sleeve-ruffle_skirt-drawstring.gltf',
  );
  const [autoRotate, setAutoRotate] = useState(false);
  const [showBody, setShowBody] = useState(true);
  const [activeSection, setActiveSection] = useState('');
  const [currentStep, setCurrentStep] = useState(1);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const [sheetHeight, setSheetHeight] = useState<'peek' | 'half' | 'full'>('peek');
  const [hasInteracted, setHasInteracted] = useState(false);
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

  const handleStepChange = (step: number) => {
    setCurrentStep(step);
    setHasInteracted(true);
    // Open sheet to half height when changing steps on mobile
    if (window.innerWidth < 768) {
      setIsSheetOpen(true);
      setSheetHeight('half');
    }
  };

  const handleSheetToggle = () => {
    if (!isSheetOpen) {
      setIsSheetOpen(true);
      setSheetHeight('half');
    } else {
      // Cycle through heights: peek -> half -> full -> closed
      if (sheetHeight === 'peek') {
        setSheetHeight('half');
      } else if (sheetHeight === 'half') {
        setSheetHeight('full');
      } else {
        setIsSheetOpen(false);
        setSheetHeight('peek');
      }
    }
    setHasInteracted(true);
  };

  const handleSheetClose = () => {
    setIsSheetOpen(false);
    setSheetHeight('peek');
  };

  // Show peek view on first load
  useEffect(() => {
    if (!hasInteracted && window.innerWidth < 768) {
      const timer = setTimeout(() => {
        setIsSheetOpen(true);
        setSheetHeight('peek');
      }, 800);
      return () => clearTimeout(timer);
    }
  }, [hasInteracted]);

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
    <TooltipProvider>
      <div className="flex w-full h-full bg-slate-100 dark:bg-slate-900 overflow-hidden relative">
      {/* Desktop Sidebar - Left Side */}
      <div className="hidden md:block h-full">
        <ModernConfiguratorControls
          config={config}
          onChange={setConfig}
          garmentType={garmentType}
          coordBottom={coordBottom}
          currentStep={currentStep}
          onStepChange={setCurrentStep}
          selectedModel={selectedModel}
          onModelChange={setSelectedModel}
        />
      </div>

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

      {/* Mobile Bottom Sheet */}
      <div className="md:hidden">
        {/* No backdrop - users can see 3D model clearly */}

        {/* Bottom Sheet */}
        <div
          className={`fixed left-0 right-0 bottom-16 bg-black dark:bg-card border-t border-slate-800 dark:border-border rounded-t-2xl z-50 transition-all duration-300 ease-out shadow-2xl ${
            isSheetOpen ? 'translate-y-0' : 'translate-y-full'
          }`}
          style={{
            height: sheetHeight === 'peek' ? '120px' : sheetHeight === 'half' ? '50vh' : '85vh',
          }}
        >
          <div className="flex flex-col h-full">
            {/* Sheet Handle and Header */}
            <div className="flex-shrink-0 border-b border-slate-800 dark:border-border">
              <div className="flex justify-center py-2">
                <button
                  onClick={() => {
                    if (sheetHeight === 'peek') {
                      setSheetHeight('half');
                    } else if (sheetHeight === 'half') {
                      setSheetHeight('full');
                    } else {
                      setSheetHeight('peek');
                    }
                  }}
                  className="w-12 h-1 bg-slate-600 dark:bg-muted-foreground rounded-full hover:bg-slate-500 dark:hover:bg-foreground transition-colors cursor-pointer"
                  aria-label="Adjust sheet height"
                />
              </div>
              {sheetHeight !== 'peek' && (
                <div className="px-4 pb-3">
                  <h2 className="text-lg font-bold text-white dark:text-foreground">
                    {currentStep === 1 && 'Design Your Garment'}
                    {currentStep === 2 && 'Customize Colors'}
                    {currentStep === 3 && 'Select Size'}
                  </h2>
                  <p className="text-xs text-slate-400 dark:text-muted-foreground mt-1">
                    {currentStep === 1 && 'Choose neck, sleeve, and skirt styles'}
                    {currentStep === 2 && 'Pick colors and add special requirements'}
                    {currentStep === 3 && 'Select standard size or enter custom measurements'}
                  </p>
                </div>
              )}
            </div>

            {/* Peek View - Quick Summary */}
            {sheetHeight === 'peek' && (
              <div className="flex-1 px-4 py-3 flex items-center justify-between">
                <div>
                  <p className="text-sm font-semibold text-white dark:text-foreground">
                    Step {currentStep} of 3
                  </p>
                  <p className="text-xs text-slate-400 dark:text-muted-foreground">
                    {currentStep === 1 && 'Design'}
                    {currentStep === 2 && 'Customize'}
                    {currentStep === 3 && 'Size'}
                  </p>
                </div>
                <button
                  onClick={() => setSheetHeight('half')}
                  className="px-4 py-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-lg text-sm font-medium"
                >
                  Continue
                </button>
              </div>
            )}

            {/* Full Content - Only show when not in peek mode */}
            {sheetHeight !== 'peek' && (
              <>
                <div className="flex-1 overflow-hidden">
                  <ModernConfiguratorControls
                    config={config}
                    onChange={setConfig}
                    garmentType={garmentType}
                    coordBottom={coordBottom}
                    currentStep={currentStep}
                    onStepChange={handleStepChange}
                    isMobileSheet={true}
                    selectedModel={selectedModel}
                    onModelChange={setSelectedModel}
                  />
                </div>

                {/* Mobile Sheet Footer with Actions */}
                <div className="flex-shrink-0 p-3 border-t border-slate-800 dark:border-border bg-black dark:bg-card">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      onClick={() => {
                        if (currentStep > 1) {
                          setCurrentStep(currentStep - 1);
                        } else {
                          handleSheetClose();
                        }
                      }}
                      className="px-4 py-2 rounded-lg border border-slate-700 dark:border-border text-slate-300 dark:text-muted-foreground hover:bg-slate-800 dark:hover:bg-muted transition-colors text-sm font-medium"
                    >
                      {currentStep === 1 ? 'Close' : 'Back'}
                    </button>

                    <div className="text-lg font-bold text-purple-400">50 AED</div>

                    <button
                      onClick={() => {
                        if (currentStep < 3) {
                          setCurrentStep(currentStep + 1);
                        } else {
                          handleSheetClose();
                        }
                      }}
                      className="px-4 py-2 rounded-lg bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white transition-colors text-sm font-medium"
                    >
                      {currentStep === 3 ? 'Done' : 'Next'}
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Bottom Navigation */}
        <MobileBottomNav
          currentStep={currentStep}
          onStepChange={handleStepChange}
          onToggleSheet={handleSheetToggle}
          isSheetOpen={isSheetOpen}
        />
      </div>
    </div>
    </TooltipProvider>
  );
}
