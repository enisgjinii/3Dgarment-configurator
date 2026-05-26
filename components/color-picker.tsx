'use client';

import { useEffect, useMemo, useState } from 'react';
import { useAdminColors } from '@/lib/hooks/use-admin-colors';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';

interface ColorPickerProps {
  label: string;
  // color may be null to indicate "use original model color"
  color?: string | null;
  onColorChange: (color: string | null) => void;
  allowClear?: boolean;
  placeholder?: string;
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

export function ColorPicker({
  label,
  color,
  onColorChange,
  allowClear = true,
  placeholder = '#8b5cf6',
}: ColorPickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [draftColor, setDraftColor] = useState(color ?? '');
  const adminColors = useAdminColors();

  const presetColors = useMemo(
    () => Array.from(new Set([...(adminColors ?? []), ..._PRESET_COLORS])),
    [adminColors],
  );

  useEffect(() => {
    setDraftColor(color ?? '');
  }, [color]);

  const fieldId = `${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-hex`;

  const isHexColor = (value: string) => /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(value.trim());

  const applyDraftColor = () => {
    const nextColor = draftColor.trim();
    if (!isHexColor(nextColor)) return;
    onColorChange(nextColor.toLowerCase());
    setIsOpen(false);
  };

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
            <div className="space-y-2">
              <Label htmlFor={fieldId} className="text-sm font-medium">
                Hex Color
              </Label>
              <div className="flex items-center gap-2">
                <Input
                  id={fieldId}
                  value={draftColor}
                  onChange={(e) => setDraftColor(e.target.value)}
                  placeholder={placeholder}
                  className="font-mono"
                  aria-label={`${label} hex color`}
                />
                <Button type="button" variant="secondary" onClick={applyDraftColor} disabled={!isHexColor(draftColor)}>
                  Apply
                </Button>
                {allowClear ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      onColorChange(null);
                      setIsOpen(false);
                    }}
                  >
                    Clear
                  </Button>
                ) : null}
              </div>
              <p className="text-xs text-muted-foreground">Enter a hex value like #8B5CF6.</p>
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-medium">Preset Colors</Label>
              <div className="grid grid-cols-10 gap-1">
                {allowClear ? (
                  <button
                    type="button"
                    className={cn(
                      'w-6 h-6 rounded border-2 border-dashed border-muted-foreground/50 hover:scale-110 transition-transform flex items-center justify-center text-[8px] text-muted-foreground bg-gradient-to-br from-white to-gray-100',
                      !color && 'ring-2 ring-primary ring-offset-1',
                    )}
                    onClick={() => {
                      onColorChange(null);
                      setIsOpen(false);
                    }}
                    title="None - Use Original"
                    aria-label="Use original color"
                  >
                    ✕
                  </button>
                ) : null}
                {presetColors.map((presetColor) => (
                  <button
                    key={presetColor}
                    type="button"
                    className={cn(
                      'w-6 h-6 rounded border border-border hover:scale-110 transition-transform',
                      color === presetColor && 'ring-2 ring-primary ring-offset-1',
                    )}
                    style={{ backgroundColor: presetColor }}
                    onClick={() => {
                      onColorChange(presetColor);
                      setDraftColor(presetColor);
                      setIsOpen(false);
                    }}
                    title={presetColor.toUpperCase()}
                    aria-label={`Select ${presetColor.toUpperCase()}`}
                  />
                ))}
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
