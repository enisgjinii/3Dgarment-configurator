'use client';

import { useState } from 'react';
import { BottomNavigation } from './bottom-navigation';
import { ColorPicker } from './color-picker';
import { ModelSelector } from './model-selector';
import { Card } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import type { GarmentConfig } from '@/lib/types/garment';

interface ConfiguratorControlsProps {
  config: GarmentConfig;
  onChange: (config: GarmentConfig) => void;
  selectedModel: string;
  onModelChange: (model: string) => void;
  autoRotate?: boolean;
  onAutoRotateChange?: (v: boolean) => void;
  activeSection?: string;
  onSectionChange?: (section: string) => void;
  showBody?: boolean;
  onShowBodyChange?: (v: boolean) => void;
  // Optional customizable step labels for the desktop step indicator
  steps?: Array<{ n: number; label: string }>;
}

export function ConfiguratorControls({
  config,
  onChange,
  selectedModel,
  onModelChange,
  autoRotate = false,
  onAutoRotateChange,
  activeSection = '',
  onSectionChange,
  showBody = true,
  onShowBodyChange,
  steps,
}: ConfiguratorControlsProps) {
  const [currentStep, setCurrentStep] = useState(1);
  // size tab: 'standard' shows preset sizes, 'custom' shows measurement inputs
  const [sizeTab, setSizeTab] = useState<'standard' | 'custom'>('standard');

  const updateConfig = (updates: Partial<GarmentConfig>) => {
    onChange({ ...config, ...updates });
  };

  const updatePanel = (panel: keyof Pick<GarmentConfig, 'body' | 'sleeves' | 'neckTrim'>) => (updates: Partial<GarmentConfig['body']>) => {
    updateConfig({
      [panel]: { ...config[panel], ...updates }
    });
  };

  // Step 1: Design - Select garment model
  const renderStep1Design = () => (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground">Step 1: Design</h2>
        <p className="text-sm text-muted-foreground mt-1">Select your garment style</p>
      </div>

      <ModelSelector
        currentModel={selectedModel}
        onModelChange={(m) => {
          onModelChange(m);
          if (onSectionChange) onSectionChange('');
        }}
      />

      <Button 
        className="w-full"
        onClick={() => setCurrentStep(2)}
      >
        Next: Customize
      </Button>
    </div>
  );

  // Step 2: Customize - Colors, textures, logo
  const renderStep2Customize = () => (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground">Step 2: Customize</h2>
        <p className="text-sm text-muted-foreground mt-1">Personalize colors and textures</p>
      </div>

      <div className="space-y-4">
        <div>
          <h3 className="text-lg font-semibold mb-3">Colors</h3>
          <div className="space-y-3">
            <ColorPicker
              label="Garment Color"
              color={config.body?.color ?? null}
              onColorChange={(c) => {
                updateConfig({
                  body: { ...config.body, color: c },
                  sleeves: { ...config.sleeves, color: c },
                  neckTrim: { ...config.neckTrim, color: c },
                });
              }}
            />

            <ColorPicker
              label="Podium Color"
              color={config.podiumColor || '#f5f5f5'}
              onColorChange={(c) => updateConfig({ podiumColor: c ?? undefined })}
            />
          </div>
        </div>

        {/* Textures and Logo sections removed per request */}
      </div>

      <div className="flex gap-2">
        <Button 
          variant="outline"
          className="flex-1"
          onClick={() => setCurrentStep(1)}
        >
          Back
        </Button>
        <Button 
          className="flex-1"
          onClick={() => setCurrentStep(3)}
        >
          Next: Size
        </Button>
      </div>
    </div>
  );

  // Step 3: Size - Size selection with Custom sizing sub-tab
  const STANDARD_SIZES = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', '4XL', '5XL'];

  const renderStep3Size = () => (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground">Step 3: Size & Fit</h2>
        <p className="text-sm text-muted-foreground mt-1">Select a standard size or provide custom measurements</p>
      </div>

      <div className="space-y-4">
        <div>
          <div className="flex gap-2 mb-3">
            <button
              type="button"
              className={`px-3 py-2 rounded-md text-sm font-medium ${sizeTab === 'standard' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}
              onClick={() => setSizeTab('standard')}
            >
              Standard sizes
            </button>
            <button
              type="button"
              className={`px-3 py-2 rounded-md text-sm font-medium ${sizeTab === 'custom' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}
              onClick={() => setSizeTab('custom')}
            >
              Custom sizing
            </button>
          </div>

          {sizeTab === 'standard' && (
            <div>
              <label className="text-sm font-medium mb-2 block">Size</label>
              <div className="grid grid-cols-3 gap-2">
                {STANDARD_SIZES.map((size) => (
                  <Button
                    key={size}
                    variant={config.size === size ? 'default' : 'outline'}
                    className="w-full"
                    onClick={() => {
                      updateConfig({ size, measurements: undefined });
                      setSizeTab('standard');
                    }}
                  >
                    {size}
                  </Button>
                ))}
              </div>
            </div>
          )}

          {sizeTab === 'custom' && (
            <div>
              <label className="text-sm font-medium mb-2 block">Custom measurements</label>
              <div className="grid grid-cols-1 gap-2">
                <div className="flex gap-2">
                  <select
                    value={config.measurements?.unit || 'cm'}
                    onChange={(e) => updateConfig({ measurements: { ...config.measurements, unit: e.target.value as 'cm' | 'in' } })}
                    className="px-3 py-2 border border-border rounded-md"
                  >
                    <option value="cm">cm</option>
                    <option value="in">in</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Preset name (optional)"
                    className="flex-1 px-3 py-2 border border-border rounded-md"
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        // optional quick save action - currently persists to config.notes as a hint
                        const name = (e.target as HTMLInputElement).value.trim();
                        if (name) updateConfig({ measurements: { ...config.measurements, notes: `Preset: ${name}` } });
                      }
                    }}
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    placeholder="Chest"
                    className="w-full px-3 py-2 border border-border rounded-md"
                    value={config.measurements?.chest ?? ''}
                    onChange={(e) => updateConfig({ measurements: { ...config.measurements, chest: e.target.value ? Number(e.target.value) : undefined } })}
                  />
                  <input
                    type="number"
                    placeholder="Waist"
                    className="w-full px-3 py-2 border border-border rounded-md"
                    value={config.measurements?.waist ?? ''}
                    onChange={(e) => updateConfig({ measurements: { ...config.measurements, waist: e.target.value ? Number(e.target.value) : undefined } })}
                  />
                  <input
                    type="number"
                    placeholder="Hips"
                    className="w-full px-3 py-2 border border-border rounded-md"
                    value={config.measurements?.hips ?? ''}
                    onChange={(e) => updateConfig({ measurements: { ...config.measurements, hips: e.target.value ? Number(e.target.value) : undefined } })}
                  />
                  <input
                    type="number"
                    placeholder="Neck"
                    className="w-full px-3 py-2 border border-border rounded-md"
                    value={config.measurements?.neck ?? ''}
                    onChange={(e) => updateConfig({ measurements: { ...config.measurements, neck: e.target.value ? Number(e.target.value) : undefined } })}
                  />
                  <input
                    type="number"
                    placeholder="Sleeve length"
                    className="w-full px-3 py-2 border border-border rounded-md"
                    value={config.measurements?.sleeveLength ?? ''}
                    onChange={(e) => updateConfig({ measurements: { ...config.measurements, sleeveLength: e.target.value ? Number(e.target.value) : undefined } })}
                  />
                  <input
                    type="number"
                    placeholder="Length"
                    className="w-full px-3 py-2 border border-border rounded-md"
                    value={config.measurements?.length ?? ''}
                    onChange={(e) => updateConfig({ measurements: { ...config.measurements, length: e.target.value ? Number(e.target.value) : undefined } })}
                  />
                </div>

                <div>
                  <input
                    type="number"
                    placeholder="Shoulder width"
                    className="w-full px-3 py-2 border border-border rounded-md"
                    value={config.measurements?.shoulderWidth ?? ''}
                    onChange={(e) => updateConfig({ measurements: { ...config.measurements, shoulderWidth: e.target.value ? Number(e.target.value) : undefined } })}
                  />
                </div>

                <div>
                  <textarea
                    placeholder="Notes (e.g., store preferences or alterations)"
                    className="w-full px-3 py-2 border border-border rounded-md"
                    value={config.measurements?.notes ?? ''}
                    onChange={(e) => updateConfig({ measurements: { ...config.measurements, notes: e.target.value } })}
                  />
                </div>

                <div className="text-xs text-muted-foreground">
                  <p className="font-medium">Measurement tips</p>
                  <ul className="list-disc ml-5">
                    <li>Use a flexible tape and measure at the fullest point.</li>
                    <li>When in doubt, provide slightly larger measurements for comfort.</li>
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="flex gap-2">
        <Button 
          variant="outline"
          className="flex-1"
          onClick={() => setCurrentStep(2)}
        >
          Back
        </Button>
        <Button 
          className="flex-1"
          onClick={() => {
            // Handle completion - emit to parent via onChange already done, but we keep the existing log
            console.log('Design completed:', config);
          }}
        >
          Complete
        </Button>
      </div>
    </div>
  );

  // View options section (always visible)
  const renderViewOptions = () => (
    <div className="border-t border-border pt-4 mt-4 space-y-3">
      <h3 className="text-sm font-semibold text-muted-foreground">View Options</h3>
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium">Auto-rotate model</span>
        <button
          type="button"
          className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 ${
            autoRotate ? 'bg-primary' : 'bg-input'
          }`}
          onClick={() => onAutoRotateChange && onAutoRotateChange(!autoRotate)}
        >
          <span
            className={`inline-block h-4 w-4 transform rounded-full bg-background shadow-lg transition-transform ${
              autoRotate ? 'translate-x-6' : 'translate-x-1'
            }`}
          />
        </button>
      </div>

      <div className="flex items-center justify-between">
        <span className="text-sm font-medium">Show body</span>
        <button
          type="button"
          className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 ${
            showBody ? 'bg-primary' : 'bg-input'
          }`}
          onClick={() => onShowBodyChange && onShowBodyChange(!showBody)}
        >
          <span
            className={`inline-block h-4 w-4 transform rounded-full bg-background shadow-lg transition-transform ${
              showBody ? 'translate-x-6' : 'translate-x-1'
            }`}
          />
        </button>
      </div>
    </div>
  );

  const renderCurrentStep = () => {
    switch (currentStep) {
      case 1:
        return renderStep1Design();
      case 2:
        return renderStep2Customize();
      case 3:
        return renderStep3Size();
      default:
        return renderStep1Design();
    }
  };

  const renderModelSection = () => (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground">Customize Garment</h2>
        <p className="text-sm text-muted-foreground mt-1">Select a garment model</p>
      </div>

      <ModelSelector
        currentModel={selectedModel}
        onModelChange={(m) => {
          onModelChange(m);
          // If a section change handler is provided (mobile sheet), close it after selecting a model
          if (onSectionChange) onSectionChange('');
        }}
      />

      <div className="mt-4 space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">Auto-rotate model</span>
          <button
            type="button"
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 ${
              autoRotate ? 'bg-primary' : 'bg-input'
            }`}
            onClick={() => onAutoRotateChange && onAutoRotateChange(!autoRotate)}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-background shadow-lg transition-transform ${
                autoRotate ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">Show body</span>
          <button
            type="button"
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 ${
              showBody ? 'bg-primary' : 'bg-input'
            }`}
            onClick={() => onShowBodyChange && onShowBodyChange(!showBody)}
          >
            <span
              className={`inline-block h-4 w-4 transform rounded-full bg-background shadow-lg transition-transform ${
                showBody ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>
        {/* Garment-wide color (applies to body, sleeves, neckTrim) */}
        <div>
          <ColorPicker
            label="Garment Color"
            color={config.body?.color ?? null}
            onColorChange={(c) => {
              // apply chosen color to all panels (allow null to clear to original authored materials)
              updateConfig({
                body: { ...config.body, color: c },
                sleeves: { ...config.sleeves, color: c },
                neckTrim: { ...config.neckTrim, color: c },
              });
            }}
          />
        </div>

        {/* Podium color picker - exposed in model section for desktop users */}
        <div>
          <ColorPicker
            label="Podium Color"
            color={config.podiumColor || '#f5f5f5'}
            onColorChange={(c) => updateConfig({ podiumColor: c ?? undefined })}
          />
        </div>
      </div>
    </div>
  );

  const renderColorsSection = () => (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground">Colors</h2>
        <p className="text-sm text-muted-foreground mt-1">Customize garment colors</p>
      </div>

      <div className="space-y-4">
        <ColorPicker
          label="Body Color"
          color={config.body.color}
          onColorChange={(color) => updatePanel('body')({ color })}
        />

        <ColorPicker
          label="Sleeves Color"
          color={config.sleeves.color}
          onColorChange={(color) => updatePanel('sleeves')({ color })}
        />

        <ColorPicker
          label="Neck Trim Color"
          color={config.neckTrim.color}
          onColorChange={(color) => updatePanel('neckTrim')({ color })}
        />
      </div>
    </div>
  );

  // Textures and Logo sections removed — no renderers needed

  const renderCurrentSection = () => {
    switch (activeSection) {
      case 'model':
        return renderModelSection();
      case 'colors':
        return renderColorsSection();
      default:
        return renderModelSection();
    }
  };

  return (
    <>
      {/* Desktop Layout - Step-based wizard */}
      <Card className="hidden md:block w-full md:w-[400px] h-full rounded-none border-r border-t-0 border-l-0 border-b-0">
        <ScrollArea className="h-full">
          <div className="p-6">
            {/* Step indicator: grid with each step vertically stacked (circle above label) */}
            <div className="mb-6">
              <div className="grid grid-cols-3 gap-8 items-center text-center">
                {(steps ?? [{ n: 1, label: 'Design' }, { n: 2, label: 'Customize' }, { n: 3, label: 'Size' }]).map((s) => (
                  <div key={s.n} className="flex flex-col items-center">
                    <button
                      onClick={() => setCurrentStep(s.n)}
                      className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold transition-colors ${
                        currentStep === s.n ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
                      }`}
                    >
                      {s.n}
                    </button>
                    <span className="text-xs text-muted-foreground mt-2">{s.label}</span>
                  </div>
                ))}
              </div>
            </div>

            {renderCurrentStep()}
            {renderViewOptions()}
          </div>
        </ScrollArea>
      </Card>

      {/* Mobile/Tablet: bottom nav + bottom sheet overlay */}
      <div className="md:hidden">
        {onSectionChange && (
          <>
            <button
              type="button"
              aria-hidden="true"
              onClick={() => onSectionChange('')}
              className={`fixed inset-0 z-40 ${activeSection ? 'pointer-events-auto' : 'pointer-events-none'}`}
              style={{ background: 'transparent' }}
            />

            <div
              role="dialog"
              aria-modal="false"
              aria-hidden={!activeSection}
              className={`fixed left-0 right-0 bottom-0 z-50 max-h-[50vh] bg-background border-t border-border rounded-t-lg shadow-xl transform transition-transform duration-200 ease-out will-change-transform ${activeSection ? 'translate-y-0' : 'translate-y-full'}`}
            >
              <div className="p-3">
                <div className="flex items-center justify-between mb-1">
                  <h3 className="text-base font-semibold capitalize">{activeSection}</h3>
                  <button
                    aria-label="Close"
                    className="rounded-md p-1 text-sm"
                    onClick={() => onSectionChange('')}
                  >
                    ✕
                  </button>
                </div>
                <div className="h-[42vh] overflow-auto">
                  <div className="p-1">
                    {renderCurrentSection()}
                  </div>
                </div>
              </div>
            </div>

            <BottomNavigation activeSection={activeSection} onSectionChange={onSectionChange} />
          </>
        )}
      </div>
    </>
  );
}