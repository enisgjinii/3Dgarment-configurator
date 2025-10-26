"use client"

import { Button } from "@/components/ui/button"
import { getAvailableModels } from "@/lib/garment-models"

interface ModelSelectorProps {
  currentModel: string
  onModelChange: (model: string) => void
}

export function ModelSelector({ currentModel, onModelChange }: ModelSelectorProps) {
  const models = getAvailableModels()

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-semibold text-foreground">Garment Type</h3>
      <div className="grid grid-cols-2 gap-2">
        {models.map((model) => (
          <Button
            key={model}
            variant={currentModel === model ? "default" : "outline"}
            className="capitalize"
            onClick={() => onModelChange(model)}
          >
            {model}
          </Button>
        ))}
      </div>
    </div>
  )
}
