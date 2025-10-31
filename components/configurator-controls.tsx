'use client';

import { BottomNavigation } from './bottom-navigation';
import { ColorPicker } from './color-picker';
import { LogoPlacement } from './logo-placement';
import { ModelSelector } from './model-selector';
import { TextureSelector } from './texture-selector';
import { Card } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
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
      {/* Desktop Layout - Only showing Model section */}
      <Card className="hidden md:block w-full md:w-[400px] h-full rounded-none border-r border-t-0 border-l-0 border-b-0">
        <ScrollArea className="h-full">
          <div className="p-6">
            {renderModelSection()}
            {/* Removed Colors, Textures, and Logo sections for desktop view */}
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