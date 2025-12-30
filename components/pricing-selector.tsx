'use client';

import * as React from 'react';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { DollarSign, Loader2 } from 'lucide-react';
import type { PocketOption, SizeOption, DesignPattern, DesignColor } from '@/lib/types/database';

interface PricingSelectorProps {
  modelId: string;
  selectedPocketId: string | null;
  selectedSizeId: string | null;
  selectedPatternId: string | null;
  selectedColorId: string | null;
  onPocketChange: (id: string | null) => void;
  onSizeChange: (id: string | null) => void;
  onPatternChange: (id: string | null) => void;
  onColorChange: (id: string | null) => void;
}

export function PricingSelector({
  modelId,
  selectedPocketId,
  selectedSizeId,
  selectedPatternId,
  selectedColorId,
  onPocketChange,
  onSizeChange,
  onPatternChange,
  onColorChange,
}: PricingSelectorProps) {
  const [pockets, setPockets] = React.useState<PocketOption[]>([]);
  const [sizes, setSizes] = React.useState<SizeOption[]>([]);
  const [patterns, setPatterns] = React.useState<DesignPattern[]>([]);
  const [colors, setColors] = React.useState<DesignColor[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [price, setPrice] = React.useState<any>(null);
  const [calculating, setCalculating] = React.useState(false);

  // Fetch options
  React.useEffect(() => {
    const fetchOptions = async () => {
      try {
        setLoading(true);
        const [pocketsRes, sizesRes, patternsRes, colorsRes] = await Promise.all([
          fetch('/api/admin/pockets?active=true'),
          fetch('/api/admin/sizes?active=true'),
          fetch('/api/patterns?active=true'),
          fetch('/api/colors?active=true'),
        ]);

        const [pocketsData, sizesData, patternsData, colorsData] = await Promise.all([
          pocketsRes.json(),
          sizesRes.json(),
          patternsRes.json(),
          colorsRes.json(),
        ]);

        if (pocketsData.data) setPockets(pocketsData.data);
        if (sizesData.data) setSizes(sizesData.data);
        if (patternsData.data) setPatterns(patternsData.data);
        if (colorsData.data) setColors(colorsData.data);
      } catch (error) {
        console.error('Error fetching options:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchOptions();
  }, []);

  // Calculate price whenever selections change
  React.useEffect(() => {
    const calculatePrice = async () => {
      if (!modelId) return;

      try {
        setCalculating(true);
        const res = await fetch('/api/pricing/calculate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            modelId,
            sizeId: selectedSizeId,
            pocketId: selectedPocketId,
            patternId: selectedPatternId,
            colorId: selectedColorId,
          }),
        });

        if (res.ok) {
          const data = await res.json();
          setPrice(data);
        }
      } catch (error) {
        console.error('Error calculating price:', error);
      } finally {
        setCalculating(false);
      }
    };

    calculatePrice();
  }, [modelId, selectedPocketId, selectedSizeId, selectedPatternId, selectedColorId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-4">
        <Loader2 className="h-6 w-6 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Pockets */}
      {pockets.length > 0 && (
        <div>
          <Label className="text-sm font-medium mb-3 block">Pocket Options</Label>
          <div className="grid grid-cols-1 gap-2">
            {pockets.map((pocket) => (
              <Button
                key={pocket.id}
                variant={selectedPocketId === pocket.id ? 'default' : 'outline'}
                className="w-full justify-between"
                onClick={() => onPocketChange(pocket.id === selectedPocketId ? null : pocket.id)}
              >
                <span>{pocket.name}</span>
                <span className="flex items-center">
                  <DollarSign className="h-4 w-4" />
                  {pocket.price.toFixed(2)}
                </span>
              </Button>
            ))}
          </div>
        </div>
      )}

      {/* Sizes */}
      {sizes.length > 0 && (
        <div>
          <Label className="text-sm font-medium mb-3 block">Size</Label>
          <div className="grid grid-cols-3 gap-2">
            {sizes.map((size) => (
              <Button
                key={size.id}
                variant={selectedSizeId === size.id ? 'default' : 'outline'}
                className="w-full flex flex-col items-center"
                onClick={() => onSizeChange(size.id === selectedSizeId ? null : size.id)}
              >
                <span>{size.name}</span>
                {size.price_modifier !== 0 && (
                  <span className="text-xs flex items-center">
                    {size.price_modifier > 0 ? '+' : ''}
                    <DollarSign className="h-3 w-3" />
                    {size.price_modifier.toFixed(2)}
                  </span>
                )}
              </Button>
            ))}
          </div>
        </div>
      )}

      {/* Patterns */}
      {patterns.length > 0 && (
        <div>
          <Label className="text-sm font-medium mb-3 block">Patterns</Label>
          <div className="grid grid-cols-2 gap-2">
            {patterns.map((pattern) => (
              <Button
                key={pattern.id}
                variant={selectedPatternId === pattern.id ? 'default' : 'outline'}
                className="w-full h-auto p-2 flex flex-col items-center gap-2"
                onClick={() =>
                  onPatternChange(pattern.id === selectedPatternId ? null : pattern.id)
                }
              >
                {(pattern.thumbnail_url || pattern.texture_url) && (
                  <img
                    src={pattern.thumbnail_url || pattern.texture_url}
                    alt={pattern.name}
                    className="w-full h-20 object-cover rounded"
                  />
                )}
                <span className="text-xs">{pattern.name}</span>
                <span className="text-xs flex items-center">
                  <DollarSign className="h-3 w-3" />
                  {(pattern.price || 0).toFixed(2)}
                </span>
              </Button>
            ))}
          </div>
        </div>
      )}

      {/* Colors */}
      {colors.length > 0 && (
        <div>
          <Label className="text-sm font-medium mb-3 block">Premium Colors</Label>
          <div className="grid grid-cols-4 gap-2">
            {colors.map((color) => (
              <Button
                key={color.id}
                variant={selectedColorId === color.id ? 'default' : 'outline'}
                className="w-full h-auto p-2 flex flex-col items-center gap-1"
                onClick={() => onColorChange(color.id === selectedColorId ? null : color.id)}
              >
                <div
                  className="w-8 h-8 rounded-full border-2 border-border"
                  style={{ backgroundColor: color.hex }}
                />
                <span className="text-xs">{color.name}</span>
                {color.price > 0 && (
                  <span className="text-xs flex items-center">
                    <DollarSign className="h-3 w-3" />
                    {color.price.toFixed(2)}
                  </span>
                )}
              </Button>
            ))}
          </div>
        </div>
      )}

      {/* Price Summary */}
      {price && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Price Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {price.breakdown.map((item: any, idx: number) => (
                <div key={idx} className="flex justify-between text-sm">
                  <span>{item.label}</span>
                  <span className="flex items-center">
                    <DollarSign className="h-4 w-4" />
                    {item.amount.toFixed(2)}
                  </span>
                </div>
              ))}
              <div className="border-t pt-2 flex justify-between font-bold">
                <span>Total</span>
                <span className="flex items-center">
                  <DollarSign className="h-5 w-5" />
                  {price.total.toFixed(2)} {price.currency}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
