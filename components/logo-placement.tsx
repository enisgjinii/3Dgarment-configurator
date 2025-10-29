'use client';

import type React from 'react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Upload, X } from 'lucide-react';
import Image from 'next/image';
import type { LogoConfig } from '@/lib/types/garment';

interface LogoPlacementProps {
  logo: LogoConfig | null;
  onLogoChange: (logo: LogoConfig | null) => void;
}

const PLACEMENT_PRESETS = [
  { name: 'Center Chest', position: { x: 0, y: 0.3, z: 0.26 } },
  { name: 'Left Chest', position: { x: -0.2, y: 0.3, z: 0.26 } },
  { name: 'Right Chest', position: { x: 0.2, y: 0.3, z: 0.26 } },
  { name: 'Back Center', position: { x: 0, y: 0, z: -0.26 } },
  { name: 'Left Sleeve', position: { x: -0.8, y: 0.3, z: 0 } },
  { name: 'Right Sleeve', position: { x: 0.8, y: 0.3, z: 0 } },
];

export function LogoPlacement({ logo, onLogoChange }: LogoPlacementProps) {
  const [logoPreview, setLogoPreview] = useState<string | null>(logo?.url || null);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setLogoPreview(url);
      onLogoChange({
        url,
        position: { x: 0, y: 0.3, z: 0.26 },
        scale: 0.2,
        rotation: 0,
      });
    }
  };

  const updatePosition = (preset: (typeof PLACEMENT_PRESETS)[0]) => {
    if (!logo) return;
    onLogoChange({
      ...logo,
      position: preset.position,
    });
  };

  const updateScale = (value: number[]) => {
    if (!logo) return;
    onLogoChange({
      ...logo,
      scale: value[0],
    });
  };

  const updateRotation = (value: number[]) => {
    if (!logo) return;
    onLogoChange({
      ...logo,
      rotation: value[0],
    });
  };

  const removeLogo = () => {
    setLogoPreview(null);
    onLogoChange(null);
  };

  return (
    <div className="space-y-6">
      {/* Logo Upload */}
      {!logoPreview ? (
        <div className="border-2 border-dashed border-border rounded-lg p-8 text-center">
          <input
            type="file"
            accept="image/*"
            onChange={handleFileUpload}
            className="hidden"
            id="logo-upload"
          />
          <label htmlFor="logo-upload" className="cursor-pointer">
            <Upload className="w-8 h-8 mx-auto mb-2 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">Click to upload logo</p>
            <p className="text-xs text-muted-foreground mt-1">PNG with transparency recommended</p>
          </label>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Logo Preview */}
          <div className="relative border border-border rounded-lg p-4 bg-muted/30">
            <Button
              variant="ghost"
              size="icon"
              className="absolute top-2 right-2 h-6 w-6"
              onClick={removeLogo}
            >
              <X className="h-4 w-4" />
            </Button>
            <div className="relative w-full h-32 flex items-center justify-center">
              <Image
                src={logoPreview || '/placeholder.svg'}
                alt="Logo preview"
                width={100}
                height={100}
                className="object-contain"
              />
            </div>
          </div>

          {/* Placement Presets */}
          <div className="space-y-3">
            <Label className="text-sm font-semibold">Placement</Label>
            <div className="grid grid-cols-2 gap-2">
              {PLACEMENT_PRESETS.map((preset) => (
                <Button
                  key={preset.name}
                  variant="outline"
                  size="sm"
                  onClick={() => updatePosition(preset)}
                  className="text-xs"
                >
                  {preset.name}
                </Button>
              ))}
            </div>
          </div>

          {/* Scale Control */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-sm font-semibold">Size</Label>
              <span className="text-xs text-muted-foreground">
                {((logo?.scale || 0.2) * 100).toFixed(0)}%
              </span>
            </div>
            <Slider
              value={[logo?.scale || 0.2]}
              onValueChange={updateScale}
              min={0.05}
              max={0.5}
              step={0.01}
              className="w-full"
            />
          </div>

          {/* Rotation Control */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-sm font-semibold">Rotation</Label>
              <span className="text-xs text-muted-foreground">
                {(logo?.rotation || 0).toFixed(0)}°
              </span>
            </div>
            <Slider
              value={[logo?.rotation || 0]}
              onValueChange={updateRotation}
              min={-180}
              max={180}
              step={1}
              className="w-full"
            />
          </div>

          {/* Fine Position Controls */}
          <div className="space-y-3">
            <Label className="text-sm font-semibold">Fine Adjust</Label>
            <div className="grid grid-cols-3 gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  logo &&
                  onLogoChange({
                    ...logo,
                    position: { ...logo.position, x: logo.position.x - 0.05 },
                  })
                }
              >
                ← Left
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  logo &&
                  onLogoChange({
                    ...logo,
                    position: { ...logo.position, y: logo.position.y + 0.05 },
                  })
                }
              >
                ↑ Up
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  logo &&
                  onLogoChange({
                    ...logo,
                    position: { ...logo.position, x: logo.position.x + 0.05 },
                  })
                }
              >
                Right →
              </Button>
              <div />
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  logo &&
                  onLogoChange({
                    ...logo,
                    position: { ...logo.position, y: logo.position.y - 0.05 },
                  })
                }
              >
                ↓ Down
              </Button>
              <div />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
