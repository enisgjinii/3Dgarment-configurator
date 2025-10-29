'use client';

import { BottomNavigation } from './bottom-navigation';
import { ColorPicker } from './color-picker';
import { LogoPlacement } from './logo-placement';
import { ModelSelector } from './model-selector';
import { TextureSelector } from './texture-selector';
import { Card } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Checkbox } from './ui/checkbox';
import type { GarmentConfig } from '@/lib/types/garment';

interface ConfiguratorControlsProps {
  config: GarmentConfig;
  onChange: (config: GarmentConfig) => void;
  selectedModel: string;
  onModelChange: (model: string) => void;
  showBody?: boolean;
  onShowBodyChange?: (v: boolean) => void;
  autoRotate?: boolean;
  onAutoRotateChange?: (v: boolean) => void;
  showPerformance?: boolean;
  onShowPerformanceChange?: (v: boolean) => void;
  activeSection?: string;
  onSectionChange?: (section: string) => void;
}

export function ConfiguratorControls({
  config,
  onChange,
  selectedModel,
  onModelChange,
  showBody = false,
  onShowBodyChange,
  autoRotate = false,
  onAutoRotateChange,
  showPerformance = false,
  onShowPerformanceChange,
  activeSection = '',
  onSectionChange,
}: ConfiguratorControlsProps) {
  const updateConfig = (updates: Partial<GarmentConfig>) => {
    onChange({ ...config, ...updates });
  };

  const updatePanel = (panel: keyof Pick<GarmentConfig, 'body' | 'sleeves' | 'neckTrim'>) => (updates: Partial<GarmentConfig['body']>) => {
    updateConfig({
      [panel]: { ...config[panel], ...updates }
    });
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

      <div className="mt-4">
        <label className="flex items-center gap-2 text-sm">
          <Checkbox
            checked={showBody}
            onCheckedChange={(v) => onShowBodyChange && onShowBodyChange(!!v)}
            aria-label="Show Body parts"
            disabled={autoRotate}
          />
          <span>
            Show Body
            {autoRotate && (
              <span className="ml-2 text-xs text-muted-foreground">(disabled while auto-rotate is on)</span>
            )}
          </span>
        </label>
        <label className="flex items-center gap-2 text-sm mt-2">
          <Checkbox
            checked={autoRotate}
            onCheckedChange={(v) => onAutoRotateChange && onAutoRotateChange(!!v)}
            aria-label="Auto-rotate model"
          />
          <span>Auto-rotate model</span>
        </label>
        <div className="mt-3">
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-md border px-2 py-1 text-sm"
            onClick={() => onShowPerformanceChange && onShowPerformanceChange(!showPerformance)}
          >
            {showPerformance ? 'Hide Performance' : 'Show Performance'}
          </button>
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

  const renderTexturesSection = () => (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground">Textures</h2>
        <p className="text-sm text-muted-foreground mt-1">Apply textures to garment panels</p>
      </div>

      <div className="space-y-6">
        <div>
          <h3 className="text-lg font-semibold mb-3">Body Texture</h3>
          <TextureSelector
            onTextureSelect={(texture) => updatePanel('body')({ texture })}
            currentTexture={config.body.texture}
          />
        </div>

        <div>
          <h3 className="text-lg font-semibold mb-3">Sleeves Texture</h3>
          <TextureSelector
            onTextureSelect={(texture) => updatePanel('sleeves')({ texture })}
            currentTexture={config.sleeves.texture}
          />
        </div>

        <div>
          <h3 className="text-lg font-semibold mb-3">Neck Trim Texture</h3>
          <TextureSelector
            onTextureSelect={(texture) => updatePanel('neckTrim')({ texture })}
            currentTexture={config.neckTrim.texture}
          />
        </div>
      </div>
    </div>
  );

  const renderLogoSection = () => (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-foreground">Logo</h2>
        <p className="text-sm text-muted-foreground mt-1">Add and position your logo</p>
      </div>

      <LogoPlacement
        logo={config.logo}
        onLogoChange={(logo) => updateConfig({ logo })}
      />
    </div>
  );

  const renderCurrentSection = () => {
    switch (activeSection) {
      case 'model':
        return renderModelSection();
      case 'colors':
        return renderColorsSection();
      case 'textures':
        return renderTexturesSection();
      case 'logo':
        return renderLogoSection();
      default:
        return renderModelSection();
    }
  };

  return (
    <>
      {/* Desktop Layout */}
      <Card className="hidden md:block w-full md:w-[400px] h-full rounded-none border-r border-t-0 border-l-0 border-b-0">
        <ScrollArea className="h-full">
          <div className="p-6">
            {renderModelSection()}
            <div className="border-t pt-6 mt-6">
              {renderColorsSection()}
            </div>
            <div className="border-t pt-6 mt-6">
              {renderTexturesSection()}
            </div>
            <div className="border-t pt-6 mt-6">
              {renderLogoSection()}
            </div>
          </div>
        </ScrollArea>
      </Card>

      {/* Mobile/Tablet: bottom nav + bottom sheet overlay (doesn't push canvas) */}
      <div className="md:hidden">
        {onSectionChange && (
          <>
            {/* Click-catcher/backdrop - keep transparent so model remains visible, but intercepts clicks to close the sheet */}
            <button
              type="button"
              aria-hidden="true"
              onClick={() => onSectionChange('')}
              className={`fixed inset-0 z-40 ${activeSection ? 'pointer-events-auto' : 'pointer-events-none'}`}
              style={{ background: 'transparent' }}
            />

            {/* Animated sheet: use transform to slide and respect reduced-motion */}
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

            {/* Bottom navigation always visible on mobile */}
            <BottomNavigation activeSection={activeSection} onSectionChange={onSectionChange} />
          </>
        )}
      </div>
    </>
  );
}
