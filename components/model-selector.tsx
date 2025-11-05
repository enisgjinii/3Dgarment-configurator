'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Check, ChevronsUpDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { getCategorizedModels, type CategorizedModel } from '@/lib/garment-models';

interface ModelSelectorProps {
  currentModel: string;
  onModelChange: (model: string) => void;
  addPocket?: boolean;
  onAddPocketChange?: (addPocket: boolean) => void;
}

export function ModelSelector({ currentModel, onModelChange, addPocket = false, onAddPocketChange }: ModelSelectorProps) {
  const [open, setOpen] = useState(false);
  const [searchValue, setSearchValue] = useState('');
  const categories = getCategorizedModels();
  const allModels = categories['All'] || [];
  const currentFound = allModels.find((m) => m.filename === currentModel);

  const formatModelName = (model: CategorizedModel) => {
    const parts = [];
    if (model.neck) parts.push(`Neck: ${model.neck}`);
    if (model.sleeve) parts.push(`Sleeve: ${model.sleeve}`);
    if (model.skirt && !model.isTopOnly) parts.push(`Skirt: ${model.skirt}`);
    return parts.join(', ') || model.filename;
  };

  // Produce a shortened, human-friendly label for use in tight UI places (dropdowns)
  const shortenToken = (s: string, max = 10) => {
    if (!s) return s;
    if (s.length <= max) return s;
    // Try a simple vowel-removal strategy to compact long words while keeping readability
    const noVowels = s.replace(/[aeiouAEIOU]/g, '');
    if (noVowels.length <= max) return noVowels;
    // Fallback to truncation
    return s.slice(0, max - 1) + '…';
  };

  const formatModelNameShort = (model: CategorizedModel, maxTotal = 40) => {
    const parts: string[] = [];
    if (model.neck) parts.push(`N:${shortenToken(model.neck, 8)}`);
    if (model.sleeve) parts.push(`S:${shortenToken(model.sleeve, 8)}`);
    if (model.skirt && !model.isTopOnly) parts.push(`Sk:${shortenToken(model.skirt, 8)}`);
    const joined = parts.join(' • ') || shortenToken(model.filename, maxTotal);
    if (joined.length <= maxTotal) return joined;
    return joined.slice(0, maxTotal - 1) + '…';
  };

  const getCurrentModelDisplay = () => {
    const found = allModels.find((m) => m.filename === currentModel);
    return found ? formatModelNameShort(found) : shortenToken(currentModel, 30);
  };

  const matchesSearch = (model: CategorizedModel) =>
    !searchValue ||
    formatModelName(model).toLowerCase().includes(searchValue.toLowerCase()) ||
    model.filename.toLowerCase().includes(searchValue.toLowerCase());

  // Return filtered arrays per category so we can render grouped UI automatically
  const filteredByCategory: Record<string, CategorizedModel[]> = Object.keys(categories).reduce(
    (acc, key) => {
      const list = categories[key] || [];
      acc[key] = list.filter(matchesSearch);
      return acc;
    },
    {} as Record<string, CategorizedModel[]>,
  );

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold text-foreground">Garment Selector</h3>
      <div className="w-full">
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              role="combobox"
              aria-expanded={open}
              className="w-full justify-between"
            >
              <span title={currentFound ? formatModelName(currentFound) : currentModel}>
                {getCurrentModelDisplay() || 'Select garment...'}
              </span>
              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-full p-0">
            <Command>
              <CommandInput
                placeholder="Search garments..."
                value={searchValue}
                onValueChange={setSearchValue}
              />
              <CommandList>
                <CommandEmpty>No garments found.</CommandEmpty>
                {
                  // Preferred order for categories; fall back to whatever keys exist
                  (['All', 'Necks', 'Sleeves', 'Skirts'] as string[])
                    .concat(Object.keys(filteredByCategory).filter((k) => !['All', 'Necks', 'Sleeves', 'Skirts'].includes(k)))
                    .map((cat) => {
                      const items = filteredByCategory[cat] || [];
                      if (!items || items.length === 0) return null;
                      return (
                        <CommandGroup key={cat} heading={cat}>
                          {items.map((model: CategorizedModel) => (
                            <CommandItem
                              key={model.filename}
                              value={model.filename}
                              onSelect={() => {
                                onModelChange(model.filename);
                                setOpen(false);
                              }}
                            >
                              <Check
                                className={cn(
                                  'mr-2 h-4 w-4',
                                  currentModel === model.filename ? 'opacity-100' : 'opacity-0',
                                )}
                              />
                              <span title={formatModelName(model)}>{formatModelNameShort(model)}</span>
                            </CommandItem>
                          ))}
                        </CommandGroup>
                      );
                    })
                }
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
      </div>

      {/* Add Pocket checkbox - shown only if model has a skirt */}
      {currentFound && currentFound.skirt && !currentFound.isTopOnly && onAddPocketChange && (
        <div className="flex items-center space-x-2 pt-2">
          <Checkbox
            id="add-pocket"
            checked={addPocket}
            onCheckedChange={onAddPocketChange}
          />
          <Label
            htmlFor="add-pocket"
            className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
          >
            Add Pocket
          </Label>
        </div>
      )}
    </div>
  );
}
