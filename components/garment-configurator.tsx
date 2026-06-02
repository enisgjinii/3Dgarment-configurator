'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ModernConfiguratorControls } from './modern-configurator-controls';
import { MobileBottomNav } from './mobile-bottom-nav';
import { CheckoutModal } from './checkout-modal';
import BabylonViewer from './babylon-viewer';
import type { GarmentConfig } from '@/lib/types/garment';
import { X, ChevronUp } from 'lucide-react';
import { TooltipProvider } from '@/components/ui/tooltip';
import toast from 'react-hot-toast';
// Babylon viewer does not expose a renderer; we keep the UI simple

interface GarmentConfiguratorProps {
  initialConfig?: GarmentConfig | null;
  garmentType?: 'dress' | 'co-ord' | null;
  coordBottom?: 'skirt' | 'pants' | null;
}

const EMPTY_MODEL_FILENAME = '';
const CONFIGURATOR_STEP_KEY = 'garment-configurator:current-step';

const normalizeConfig = (incomingConfig: GarmentConfig): GarmentConfig => ({
  ...incomingConfig,
  body: {
    ...incomingConfig.body,
  },
  sleeves: {
    ...incomingConfig.sleeves,
  },
  neckTrim: {
    ...incomingConfig.neckTrim,
  },
});

export function GarmentConfigurator({
  initialConfig,
  garmentType,
  coordBottom,
}: GarmentConfiguratorProps) {
  const [selectedModel, setSelectedModel] = useState(EMPTY_MODEL_FILENAME);
  const [autoRotate, setAutoRotate] = useState(false);
  const [showBody, setShowBody] = useState(true);
  const [_activeSection, setActiveSection] = useState('');
  const [currentStep, setCurrentStep] = useState(1);
  const [isSheetOpen, setIsSheetOpen] = useState(false);
  const mobileScrollRef = useRef<HTMLDivElement>(null);
  const [sheetHeight, setSheetHeight] = useState<'peek' | 'half' | 'full'>('peek');
  const [hasInteracted, setHasInteracted] = useState(false);
  // no renderer reference needed
  const [config, setConfig] = useState<GarmentConfig>({
    body: { color: '#ffffff', texture: null, textureScale: undefined },
    sleeves: { color: '#ffffff', texture: null, textureScale: undefined },
    neckTrim: { color: '#000000', texture: null, textureScale: undefined },
    logo: null,
    variant: EMPTY_MODEL_FILENAME,
    // default podium color
    podiumColor: '#f5f5f5',
    addPocket: false,
  });
  const [dynamicPrice, setDynamicPrice] = useState<number | null>(null);
  const [selectedPocketId, setSelectedPocketId] = useState<string | null>(null);
  const [selectedSizeId, setSelectedSizeId] = useState<string | null>(null);
  const [selectedPatternId, setSelectedPatternId] = useState<string | null>(null);
  const [selectedColorId, setSelectedColorId] = useState<string | null>(null);
  const [showCheckout, setShowCheckout] = useState(false);

  const closeMobileSheetAfterSelection = useCallback(() => {
    if (typeof window === 'undefined' || window.innerWidth >= 768) return;
    setIsSheetOpen(false);
    setSheetHeight('peek');
  }, []);

  const handleConfigChange = useCallback(
    (nextConfig: GarmentConfig) => {
      const normalizedNextConfig = normalizeConfig(nextConfig);

      const hasVisualChange =
        config.body?.color !== normalizedNextConfig.body?.color ||
        config.sleeves?.color !== normalizedNextConfig.sleeves?.color ||
        config.neckTrim?.color !== normalizedNextConfig.neckTrim?.color ||
        config.body?.texture !== normalizedNextConfig.body?.texture ||
        config.sleeves?.texture !== normalizedNextConfig.sleeves?.texture ||
        config.neckTrim?.texture !== normalizedNextConfig.neckTrim?.texture ||
        config.pocketOptionId !== normalizedNextConfig.pocketOptionId ||
        config.pocketOptionName !== normalizedNextConfig.pocketOptionName ||
        config.addPocket !== normalizedNextConfig.addPocket ||
        config.patternId !== normalizedNextConfig.patternId ||
        config.customFileUrl !== normalizedNextConfig.customFileUrl;

      setConfig(normalizedNextConfig);

      // Mobile UX: after selecting visual options, collapse the sheet so the full outfit is visible.
      if (currentStep <= 2 && hasVisualChange) {
        closeMobileSheetAfterSelection();
      }
    },
    [config, currentStep, closeMobileSheetAfterSelection],
  );

  const handleModelSelectionChange = useCallback(
    (model: string) => {
      setSelectedModel(model);
      closeMobileSheetAfterSelection();
    },
    [closeMobileSheetAfterSelection],
  );

  const isDesignSelectionComplete = useCallback(
    (model: string) => {
      if (!model) return false;

      const hasNeck = /(?:^|_)neck-[^_]+/i.test(model);
      const hasSleeve = /(?:^|_)sleeve-[^_]+/i.test(model);
      const hasSkirt = /(?:^|_)skirt-[^_.]+/i.test(model);
      const requiresSkirt = garmentType !== 'co-ord' || coordBottom === 'skirt';

      return hasNeck && hasSleeve && (!requiresSkirt || hasSkirt);
    },
    [garmentType, coordBottom],
  );

  useEffect(() => {
    if (initialConfig) {
      setConfig(normalizeConfig(initialConfig));
      if (initialConfig.variant) {
        setSelectedModel(initialConfig.variant);
      }
    }
  }, [initialConfig]);

  useEffect(() => {
    try {
      const savedStep = window.sessionStorage.getItem(CONFIGURATOR_STEP_KEY);
      if (!savedStep) return;

      const parsedStep = Number.parseInt(savedStep, 10);
      if (Number.isNaN(parsedStep) || parsedStep < 1 || parsedStep > 3) {
        window.sessionStorage.removeItem(CONFIGURATOR_STEP_KEY);
        return;
      }

      const modelForValidation = initialConfig?.variant ?? selectedModel;
      const hasNeck = /(?:^|_)neck-[^_]+/i.test(modelForValidation);
      const hasSleeve = /(?:^|_)sleeve-[^_]+/i.test(modelForValidation);
      const hasSkirt = /(?:^|_)skirt-[^_.]+/i.test(modelForValidation);
      const requiresSkirt = garmentType !== 'co-ord' || coordBottom === 'skirt';
      const canResumeStepBeyondDesign =
        hasNeck && hasSleeve && (!requiresSkirt || hasSkirt);

      if (parsedStep > 1 && !canResumeStepBeyondDesign) {
        setCurrentStep(1);
        window.sessionStorage.setItem(CONFIGURATOR_STEP_KEY, '1');
        return;
      }

      setCurrentStep(parsedStep);
    } catch (error) {
      console.warn('Unable to restore configurator step:', error);
      window.sessionStorage.removeItem(CONFIGURATOR_STEP_KEY);
    }
  }, [initialConfig?.variant, selectedModel, garmentType, coordBottom]);

  useEffect(() => {
    window.sessionStorage.setItem(CONFIGURATOR_STEP_KEY, String(currentStep));
  }, [currentStep]);

  useEffect(() => {
    if (currentStep <= 1) return;

    if (!isDesignSelectionComplete(selectedModel)) {
      setCurrentStep(1);
      window.sessionStorage.setItem(CONFIGURATOR_STEP_KEY, '1');
    }
  }, [currentStep, selectedModel, isDesignSelectionComplete]);

  useEffect(() => {
    setConfig((currentConfig) =>
      currentConfig.variant === selectedModel
        ? currentConfig
        : { ...currentConfig, variant: selectedModel },
    );
  }, [selectedModel]);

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

  const handleAutoRotateChange = useCallback((newAutoRotate: boolean) => {
    setAutoRotate(newAutoRotate);
  }, []);

  const getPreferredSheetHeight = (step: number): 'half' | 'full' =>
    step === 3 ? 'full' : 'half';

  const handleStepChange = (step: number) => {
    // Prevent moving forward without required fields completed
    if (step > currentStep) {
      const canProceedFrom = (s: number) => {
        if (s === 1) return isDesignSelectionComplete(selectedModel);
        if (s === 2) return Boolean(config.body?.color);
        return true;
      };

      if (!canProceedFrom(currentStep)) {
        // Provide a minimal feedback; UI components also show inline errors where applicable
        toast.error('Please complete required fields on this step before continuing.');
        // On mobile, still open the sheet so the user can see what to complete
        if (typeof window !== 'undefined' && window.innerWidth < 768) {
          setIsSheetOpen(true);
          setSheetHeight(getPreferredSheetHeight(currentStep));
          setHasInteracted(true);
        }
        return;
      }
    }
    setCurrentStep(step);
    setHasInteracted(true);
    
    // Scroll mobile sheet to top when changing steps
    if (mobileScrollRef.current) {
      mobileScrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
    
    // Open sheet to half height when changing steps on mobile
    if (window.innerWidth < 768) {
      setIsSheetOpen(true);
      setSheetHeight(getPreferredSheetHeight(step));
    }
  };

  const handleSheetToggle = () => {
    if (!isSheetOpen) {
      setIsSheetOpen(true);
      setSheetHeight(getPreferredSheetHeight(currentStep));
    } else {
      // Cycle through heights: peek -> half -> full -> closed
      if (sheetHeight === 'peek') {
        setSheetHeight(getPreferredSheetHeight(currentStep));
      } else if (sheetHeight === 'half') {
        setSheetHeight('full');
      } else {
        setIsSheetOpen(false);
        setSheetHeight('peek');
      }
    }
    setHasInteracted(true);
  };

  const handleSheetClose = useCallback(() => {
    setIsSheetOpen(false);
    setSheetHeight('peek');
  }, []);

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

  const _handlePanelTouch = (_panelKey: string | null) => {
    // Open the colors section and ensure controls are visible on mobile
    setActiveSection('colors');

    // On mobile, automatically close the sheet shortly after selection so user returns to the model
    if (typeof window !== 'undefined' && window.innerWidth <= 768) {
      window.setTimeout(() => setActiveSection(''), 650);
    }

    // TODO: could also set a focusedPanel state to scroll/highlight the specific panel in controls
    // noop in Babylon viewer for now
  };
  const _steps = [
    { n: 1, label: 'Design' },
    { n: 2, label: 'Customize' },
    { n: 3, label: 'Size & Fit' },
  ];

  return (
    <TooltipProvider>
      <div
        data-configurator-root="true"
        className="flex w-full min-h-[100svh] md:min-h-[100dvh] md:h-[100dvh] bg-slate-100 dark:bg-slate-900 overflow-hidden relative"
      >
        {/* Desktop Sidebar - Left Side */}
        <div className="hidden md:block h-[100dvh]">
          <ModernConfiguratorControls
            config={config}
            onChange={handleConfigChange}
            garmentType={garmentType}
            coordBottom={coordBottom}
            currentStep={currentStep}
            onStepChange={handleStepChange}
            selectedModel={selectedModel}
            onModelChange={handleModelSelectionChange}
            selectedPocketId={selectedPocketId}
            selectedSizeId={selectedSizeId}
            selectedPatternId={selectedPatternId}
            selectedColorId={selectedColorId}
            onPocketChange={setSelectedPocketId}
            onSizeChange={setSelectedSizeId}
            onPatternChange={setSelectedPatternId}
            onColorChange={setSelectedColorId}
            onPriceChange={setDynamicPrice}
            onAddToCart={() => setShowCheckout(true)}
            onSelectionCommitted={closeMobileSheetAfterSelection}
          />
        </div>

        {/* 3D Viewer - Full screen */}
        <div className="flex-1 relative min-w-0 pb-[5.5rem] sm:pb-24 md:pb-0">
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

          {/* Bottom Sheet - Floating Card Style with Animation */}
          <AnimatePresence>
            {isSheetOpen && (
              <motion.div
                initial={{ y: 100, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: 100, opacity: 0 }}
                transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                className="fixed left-2 right-2 sm:left-4 sm:right-4 bottom-[calc(env(safe-area-inset-bottom)+5rem)] sm:bottom-[calc(env(safe-area-inset-bottom)+5.5rem)] bg-background/95 backdrop-blur-md border border-border rounded-2xl sm:rounded-3xl z-50 shadow-2xl"
                style={{
                  height: sheetHeight === 'peek' ? 'auto' : sheetHeight === 'half' ? '45dvh' : '72dvh',
                  minHeight: '60px',
                  maxHeight: 'calc(100dvh - 132px)',
                }}
              >
            <div className="flex flex-col h-full">
              {/* Sheet Handle - Removed for cleaner look, swipe gesture still works via framer-motion if needed */}
              <div className="hidden md:flex justify-center pt-3 pb-1 cursor-grab active:cursor-grabbing">
                <div className="w-10 h-1.5 bg-muted rounded-full" />
              </div>

              {/* Peek View - Ultra Modern */}
              {sheetHeight === 'peek' && (
                <div className="flex-col h-full w-full">
                  {/* Progress Bars */}
                  <div className="flex gap-1 px-6 pt-3">
                    {[1, 2, 3].map((step) => (
                      <div
                        key={step}
                        className={`h-1 flex-1 rounded-full transition-all duration-500 ${
                          step <= currentStep ? 'bg-primary' : 'bg-slate-200 dark:bg-slate-700'
                        }`}
                      />
                    ))}
                  </div>

                  <div className="flex-1 px-6 flex items-center justify-between pb-2">
                    <div className="flex flex-col justify-center">
                      <span className="text-secondary-foreground/60 text-[10px] font-medium uppercase tracking-widest mb-0.5">
                        Current Step
                      </span>
                      <h2 className="text-xl font-bold tracking-tight">
                        {currentStep === 1 && 'Design'}
                        {currentStep === 2 && 'Colors'}
                        {currentStep === 3 && 'Size'}
                      </h2>
                    </div>

                    <button
                      type="button"
                      onClick={() => setSheetHeight('half')}
                      aria-label="Open step options"
                      title="Open step options"
                      className="group flex items-center justify-center w-10 h-10 rounded-full bg-primary text-primary-foreground shadow-lg hover:shadow-primary/30 active:scale-95 transition-all"
                    >
                      <ChevronUp className="w-6 h-6 transition-transform group-hover:-translate-y-0.5" />
                    </button>
                  </div>
                </div>
              )}

              {/* Full Content Header - Simplified for Mobile */}
              {sheetHeight !== 'peek' && (
                <div className="px-6 py-4 border-b border-border/40 flex items-center justify-between">
                  <div>
                    <div className="flex gap-1 mb-2 w-24">
                      {[1, 2, 3].map((step) => (
                        <div
                          key={step}
                          className={`h-1 flex-1 rounded-full transition-all ${
                            step <= currentStep ? 'bg-primary' : 'bg-slate-200 dark:bg-slate-700'
                          }`}
                        />
                      ))}
                    </div>
                    <h2 className="text-lg font-bold">
                      {currentStep === 1 && 'Design'}
                      {currentStep === 2 && 'Colors'}
                      {currentStep === 3 && 'Size'}
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={handleSheetClose}
                    aria-label="Close step options"
                    title="Close step options"
                    className="p-2 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                  >
                    <X className="h-5 w-5 text-muted-foreground" />
                  </button>
                </div>
              )}

              {/* Content Area */}
              {sheetHeight !== 'peek' && (
                <>
                  <div ref={mobileScrollRef} className="flex-1 overflow-y-auto overflow-x-hidden px-2">
                    <ModernConfiguratorControls
                      config={config}
                      onChange={handleConfigChange}
                      garmentType={garmentType}
                      coordBottom={coordBottom}
                      currentStep={currentStep}
                      onStepChange={handleStepChange}
                      isMobileSheet={true}
                      selectedModel={selectedModel}
                      onModelChange={handleModelSelectionChange}
                      selectedPocketId={selectedPocketId}
                      selectedSizeId={selectedSizeId}
                      selectedPatternId={selectedPatternId}
                      selectedColorId={selectedColorId}
                      onPocketChange={setSelectedPocketId}
                      onSizeChange={setSelectedSizeId}
                      onPatternChange={setSelectedPatternId}
                      onColorChange={setSelectedColorId}
                      onPriceChange={setDynamicPrice}
                      onSelectionCommitted={closeMobileSheetAfterSelection}
                    />
                  </div>

                  {/* Footer Actions */}
                  <div className="flex-shrink-0 border-t border-border bg-background/95 px-3 pt-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] backdrop-blur supports-[backdrop-filter]:bg-background/60">
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          if (currentStep > 1) {
                            handleStepChange(currentStep - 1);
                          } else {
                            handleSheetClose();
                          }
                        }}
                        className="px-4 py-2 rounded-full border border-input bg-background hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium"
                      >
                        {currentStep === 1 ? 'Close' : 'Back'}
                      </button>



                      {currentStep === 3 ? (
                        <button
                          type="button"
                          onClick={() => {
                            setShowCheckout(true);
                          }}
                          className="px-4 sm:px-5 py-2 rounded-full bg-gradient-to-r from-green-500 to-emerald-600 text-white hover:from-green-600 hover:to-emerald-700 transition-all shadow-lg shadow-green-500/25 text-xs sm:text-sm font-semibold active:scale-95 flex items-center gap-1"
                        >
                          🛒 Add to Cart
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            handleStepChange(currentStep + 1);
                          }}
                          className="px-4 sm:px-5 py-2 rounded-full bg-primary text-primary-foreground hover:bg-primary/90 transition-all shadow-lg shadow-primary/25 text-xs sm:text-sm font-semibold active:scale-95"
                        >
                          Next
                        </button>
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          </motion.div>
            )}
          </AnimatePresence>

          {/* Bottom Navigation */}
          <MobileBottomNav
            currentStep={currentStep}
            onStepChange={handleStepChange}
            onToggleSheet={handleSheetToggle}
            isSheetOpen={isSheetOpen}
          />
        </div>
      </div>
      <CheckoutModal
        isOpen={showCheckout}
        onClose={() => setShowCheckout(false)}
        config={config}
        totalPrice={dynamicPrice}
        selectedModel={selectedModel}
      />
    </TooltipProvider>
  );
}
