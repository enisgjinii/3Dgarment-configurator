'use client';

import { useEffect, useState, useMemo } from 'react';
import { Check, ChevronsUpDown, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
} from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import modelFilesFallback from '@/lib/model-files.json';

interface ModelSelectorProps {
  value: string;
  onChange: (value: string) => void;
}

// Parse model filename to extract readable parts
function parseModelName(filename: string): {
  neck: string;
  sleeve: string;
  skirt: string;
  display: string;
} {
  const name = filename.replace('.gltf', '');
  const parts = name.split('_');

  const neck = parts.find((p) => p.startsWith('neck-'))?.replace('neck-', '') || '';
  const sleeve = parts.find((p) => p.startsWith('sleeve-'))?.replace('sleeve-', '') || '';
  const skirt = parts.find((p) => p.startsWith('skirt-'))?.replace('skirt-', '') || '';

  // Create display name
  const displayParts: string[] = [];
  if (neck) displayParts.push(formatName(neck));
  if (sleeve) displayParts.push(formatName(sleeve));
  if (skirt && skirt !== 'only') displayParts.push(formatName(skirt));

  return {
    neck,
    sleeve,
    skirt,
    display: displayParts.join(' • ') || filename,
  };
}

function formatName(str: string): string {
  return str
    .split(/(?=[A-Z])/)
    .join(' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .split('-')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

export function ModelSelector({ value, onChange }: ModelSelectorProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [modelFiles, setModelFiles] = useState<string[]>(() => modelFilesFallback as string[]);

  useEffect(() => {
    let mounted = true;
    fetch('/api/models')
      .then((r) => r.json())
      .then((data) => {
        if (!mounted) return;
        if (data && Array.isArray(data.models)) {
          // map to filenames if model objects are provided
          const files = data.models
            .filter((m: any) => m.is_enabled !== false)
            .map((m: any) => m.filename)
            .filter(Boolean);
          if (files.length > 0) setModelFiles(files);
        }
      })
      .catch(() => {
        // keep fallback
      });

    return () => {
      mounted = false;
    };
  }, []);

  // Group models by neck type
  const groupedModels = useMemo(() => {
    const groups: Record<string, typeof modelFiles> = {};

    modelFiles.forEach((file) => {
      const parsed = parseModelName(file);
      const neckType = formatName(parsed.neck) || 'Other';

      if (!groups[neckType]) {
        groups[neckType] = [];
      }
      groups[neckType].push(file);
    });

    return groups;
  }, [modelFiles]);

  const currentModel = parseModelName(value);

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          role="combobox"
          aria-expanded={open}
          className="w-full justify-between bg-white dark:bg-slate-800 border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-900 dark:text-white"
        >
          <span className="truncate">{currentModel.display}</span>
          <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="w-[400px] p-0 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700"
        align="start"
      >
        <Command className="bg-white dark:bg-slate-900">
          <div className="flex items-center border-b border-slate-200 dark:border-slate-700 px-3">
            <Search className="mr-2 h-4 w-4 shrink-0 opacity-50 text-slate-500 dark:text-slate-400" />
            <input
              placeholder="Search models..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="flex h-11 w-full rounded-md bg-transparent py-3 text-sm outline-none text-slate-900 dark:text-white placeholder:text-slate-400 dark:placeholder:text-slate-500 disabled:cursor-not-allowed disabled:opacity-50"
            />
          </div>
          <div className="max-h-[400px] overflow-y-auto">
            {Object.keys(groupedModels).length === 0 ? (
              <div className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">
                No models found.
              </div>
            ) : (
              Object.entries(groupedModels)
                .sort(([a], [b]) => a.localeCompare(b))
                .map(([neckType, models]) => {
                  const filteredModels = models.filter((model) => {
                    const parsed = parseModelName(model);
                    return (
                      parsed.display.toLowerCase().includes(search.toLowerCase()) ||
                      model.toLowerCase().includes(search.toLowerCase())
                    );
                  });

                  if (filteredModels.length === 0) return null;

                  return (
                    <div key={neckType} className="px-2 py-2">
                      <div className="px-2 py-1.5 text-xs font-semibold text-slate-600 dark:text-slate-400 uppercase tracking-wide">
                        {neckType}
                      </div>
                      <div className="space-y-1">
                        {filteredModels.map((model) => {
                          const parsed = parseModelName(model);
                          const isSelected = value === model;

                          return (
                            <button
                              key={model}
                              onClick={() => {
                                onChange(model);
                                setOpen(false);
                              }}
                              className={cn(
                                'relative flex w-full cursor-pointer select-none items-center rounded-sm px-2 py-2 text-sm outline-none transition-colors',
                                isSelected
                                  ? 'bg-purple-600 text-white'
                                  : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-900 dark:text-slate-300',
                              )}
                            >
                              <Check
                                className={cn(
                                  'mr-2 h-4 w-4',
                                  isSelected ? 'opacity-100' : 'opacity-0',
                                )}
                              />
                              <div className="flex-1 text-left">
                                <div className="font-medium">{parsed.display}</div>
                                {parsed.skirt && parsed.skirt !== 'only' && (
                                  <div className="text-xs opacity-70">
                                    Skirt: {formatName(parsed.skirt)}
                                  </div>
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  );
                })
            )}
          </div>
        </Command>
      </PopoverContent>
    </Popover>
  );
}
