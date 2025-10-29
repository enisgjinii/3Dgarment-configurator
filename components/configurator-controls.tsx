'use client';

import { Card } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { ModelSelector } from './model-selector';
import type { GarmentConfig } from '@/lib/types/garment';

interface ConfiguratorControlsProps {
  config: GarmentConfig;
  onChange: (config: GarmentConfig) => void;
  selectedModel: string;
  onModelChange: (model: string) => void;
}



export function ConfiguratorControls({
  config: _config,
  onChange: _onChange,
  selectedModel,
  onModelChange,
}: ConfiguratorControlsProps) {

  return (
    <Card className="w-full md:w-[400px] h-full rounded-none border-r border-t-0 border-l-0 border-b-0">
      <ScrollArea className="h-full">
        <div className="p-6 space-y-6">
          <div>
            <h2 className="text-2xl font-bold text-foreground">Customize Garment</h2>
            <p className="text-sm text-muted-foreground mt-1">Select a garment model</p>
          </div>

          <ModelSelector currentModel={selectedModel} onModelChange={onModelChange} />

          {/* Save/Reset controls removed for now */}
        </div>
      </ScrollArea>
    </Card>
  );
}
