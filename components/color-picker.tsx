'use client';

import { useState } from 'react';
import { useAdminColors } from '@/lib/hooks/use-admin-colors';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';

interface ColorPickerProps {
  label: string;
  // color may be null to indicate "use original model color"
  color?: string | null;
  onColorChange: (color: string | null) => void;
}

const _PRESET_COLORS = [
  '#ffffff',
  '#f8f9fa',
  '#e9ecef',
  '#dee2e6',
  '#ced4da',
  '#adb5bd',
  '#6c757d',
  '#495057',
  '#343a40',
  '#212529',
  '#000000',
  '#6f42c1',
  '#6610f2',
  '#5a0fc8',
  '#4800a3',
  '#380080',
  '#2d0060',
  '#1a0040',
  '#0d001a',
  '#007bff',
  '#0056b3',
  '#004085',
  '#002752',
  '#001b3a',
  '#28a745',
  '#1e7e34',
  '#155724',
  '#0f3e14',
  '#dc3545',
  '#bd2130',
  '#921e2b',
  '#761c19',
  '#ffc107',
  '#e0a800',
  '#d39e00',
  '#b8860b',
  '#ff6b35',
  '#ff4500',
  '#ff6347',
  '#ff7f50',
  '#ffa500',
  '#ffd700',
  '#ffff00',
  '#adff2f',
  '#00ff00',
  '#32cd32',
  '#008000',
  '#006400',
  '#00ffff',
  '#00ced1',
  '#48d1cc',
  '#20b2aa',
  '#008b8b',
  '#008080',
  '#000080',
  '#0000ff',
  '#4169e1',
  '#0000cd',
  '#191970',
  '#8a2be2',
  '#9932cc',
  '#9400d3',
  '#800080',
  '#4b0082',
  '#ff1493',
  '#ff69b4',
  '#ffb6c1',
  '#ffc0cb',
  '#ffe4e1',
  '#fff8dc',
  '#f5deb3',
  '#deb887',
  '#d2b48c',
  '#bc8f8f',
  '#f4a460',
  '#daa520',
  '#b8860b',
  '#cd853f',
  '#d2691e',
  '#8b4513',
  '#a0522d',
  '#a52a2a',
  '#800000',
  '#dc143c',
  '#b22222',
  '#8b0000',
];

export function ColorPicker({ label, color, onColorChange }: ColorPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const adminColors = useAdminColors();

  return (
    <div className="space-y-2">
      <Label className="text-sm font-medium">{label}</Label>
      <Popover open={isOpen} onOpenChange={setIsOpen}>
        <PopoverTrigger asChild>
          <Button variant="outline" className="w-full justify-start gap-2 h-10">
            <div className="w-6 h-6 rounded border border-border flex items-center justify-center overflow-hidden">
              {color ? (
                <div className="w-full h-full" style={{ backgroundColor: color }} />
              ) : (
                // show a subtle indicator for "original" (transparent)
                <div className="w-full h-full bg-gradient-to-br from-white/40 to-black/10 flex items-center justify-center text-[10px] text-muted-foreground">
                  Orig
                </div>
              )}
            </div>
            <span className="text-sm">{color ? color.toUpperCase() : 'ORIGINAL'}</span>
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-80 p-4" align="start">
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Label className="text-sm font-medium">Custom Color</Label>
              <input
                type="color"
                value={color || '#ffffff'}
                onChange={(e) => onColorChange(e.target.value)}
                className="w-8 h-8 rounded border border-border cursor-pointer"
              />

              <button
                type="button"
                className="ml-2 text-sm text-muted-foreground px-2 py-1 rounded border border-border hover:bg-destructive/10 hover:text-destructive hover:border-destructive/50 transition-colors"
                onClick={() => {
                  // clear color to let model use original authored material
                  onColorChange(null);
                  setIsOpen(false);
                }}
              >
                Clear
              </button>
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-medium">Preset Colors</Label>
              <div className="grid grid-cols-10 gap-1">
                {/* None option - clears color to use original */}
                <button
                  className={cn(
                    'w-6 h-6 rounded border-2 border-dashed border-muted-foreground/50 hover:scale-110 transition-transform flex items-center justify-center text-[8px] text-muted-foreground bg-gradient-to-br from-white to-gray-100',
                    !color && 'ring-2 ring-primary ring-offset-1',
                  )}
                  onClick={() => {
                    onColorChange(null);
                    setIsOpen(false);
                  }}
                  title="None - Use Original"
                >
                  ✕
                </button>
                {(adminColors ?? []).length === 0 ? (
                  <div className="col-span-9 text-sm text-muted-foreground">
                    No admin colors available. Add colors in the admin dashboard.
                  </div>
                ) : (
                  (adminColors || []).map((presetColor) => (
                    <button
                      key={presetColor}
                      className={cn(
                        'w-6 h-6 rounded border border-border hover:scale-110 transition-transform',
                        color === presetColor && 'ring-2 ring-primary ring-offset-1',
                      )}
                      style={{ backgroundColor: presetColor }}
                      onClick={() => {
                        onColorChange(presetColor);
                        setIsOpen(false);
                      }}
                      title={presetColor.toUpperCase()}
                    />
                  ))
                )}
              </div>
            </div>
          </div>
        </PopoverContent>
      </Popover>
    </div>
  );
}

// Fetch admin-managed colors from the server and show them in the color picker.
// Run client-side in a small effect so it doesn't block.
// admin hook lives in /lib/hooks/use-admin-colors.ts
