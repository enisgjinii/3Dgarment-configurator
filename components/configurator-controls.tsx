"use client"

import { Card } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ScrollArea } from "@/components/ui/scroll-area"
import { ModelSelector } from "./model-selector"
import { TextureSelector } from "./texture-selector"
import { LogoPlacement } from "./logo-placement"
import type { GarmentConfig } from "@/lib/types/garment"

interface ConfiguratorControlsProps {
  config: GarmentConfig
  onChange: (config: GarmentConfig) => void
  selectedModel: string
  onModelChange: (model: string) => void
  showGrid?: boolean
  onShowGridChange?: (show: boolean) => void
}

const COLOR_PRESETS = [
  { name: "White", value: "#ffffff" },
  { name: "Black", value: "#000000" },
  { name: "Navy", value: "#1e3a8a" },
  { name: "Red", value: "#dc2626" },
  { name: "Green", value: "#16a34a" },
  { name: "Gray", value: "#6b7280" },
]

export function ConfiguratorControls({ config, onChange, selectedModel, onModelChange, showGrid, onShowGridChange }: ConfiguratorControlsProps) {
  const updatePanel = (panel: keyof Omit<GarmentConfig, "logo" | "variant">, color: string) => {
    onChange({
      ...config,
      [panel]: { ...config[panel], color },
    })
  }

  const updatePanelTexture = (panel: keyof Omit<GarmentConfig, "logo" | "variant">, texture: string | null) => {
    onChange({
      ...config,
      [panel]: { ...config[panel], texture },
    })
  }

  const handleReset = () => {
    onChange({
      body: { color: "#ffffff", texture: null },
      sleeves: { color: "#ffffff", texture: null },
      neckTrim: { color: "#000000", texture: null },
      logo: null,
      variant: "default",
    })
  }

  const handleSave = () => {
    // Export configuration as JSON
    const configJson = JSON.stringify(config, null, 2)
    const blob = new Blob([configJson], { type: "application/json" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `garment-config-${Date.now()}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <Card className="w-full md:w-[400px] h-full rounded-none border-r border-t-0 border-l-0 border-b-0">
      <ScrollArea className="h-full">
        <div className="p-6 space-y-6">
          <div>
            <h2 className="text-2xl font-bold text-foreground">Customize Garment</h2>
            <p className="text-sm text-muted-foreground mt-1">Select colors and textures for each panel</p>
          </div>

          <ModelSelector currentModel={selectedModel} onModelChange={onModelChange} />

          <Tabs defaultValue="colors" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="colors">Colors</TabsTrigger>
              <TabsTrigger value="textures">Textures</TabsTrigger>
              <TabsTrigger value="logo">Logo</TabsTrigger>
            </TabsList>

            <TabsContent value="colors" className="space-y-6 mt-6">
              {/* Body Color */}
              <div className="space-y-3">
                <Label className="text-base font-semibold">Body</Label>
                <div className="grid grid-cols-3 gap-2">
                  {COLOR_PRESETS.map((preset) => (
                    <Button
                      key={preset.value}
                      variant={config.body.color === preset.value ? "default" : "outline"}
                      className="h-auto flex-col gap-2 p-3"
                      onClick={() => updatePanel("body", preset.value)}
                    >
                      <div
                        className="w-full h-8 rounded border-2 border-border"
                        style={{ backgroundColor: preset.value }}
                      />
                      <span className="text-xs">{preset.name}</span>
                    </Button>
                  ))}
                </div>
              </div>

              {/* Sleeves Color */}
              <div className="space-y-3">
                <Label className="text-base font-semibold">Sleeves</Label>
                <div className="grid grid-cols-3 gap-2">
                  {COLOR_PRESETS.map((preset) => (
                    <Button
                      key={preset.value}
                      variant={config.sleeves.color === preset.value ? "default" : "outline"}
                      className="h-auto flex-col gap-2 p-3"
                      onClick={() => updatePanel("sleeves", preset.value)}
                    >
                      <div
                        className="w-full h-8 rounded border-2 border-border"
                        style={{ backgroundColor: preset.value }}
                      />
                      <span className="text-xs">{preset.name}</span>
                    </Button>
                  ))}
                </div>
              </div>

              {/* Neck Trim Color */}
              <div className="space-y-3">
                <Label className="text-base font-semibold">Neck Trim</Label>
                <div className="grid grid-cols-3 gap-2">
                  {COLOR_PRESETS.map((preset) => (
                    <Button
                      key={preset.value}
                      variant={config.neckTrim.color === preset.value ? "default" : "outline"}
                      className="h-auto flex-col gap-2 p-3"
                      onClick={() => updatePanel("neckTrim", preset.value)}
                    >
                      <div
                        className="w-full h-8 rounded border-2 border-border"
                        style={{ backgroundColor: preset.value }}
                      />
                      <span className="text-xs">{preset.name}</span>
                    </Button>
                  ))}
                </div>
              </div>
            </TabsContent>

            <TabsContent value="textures" className="space-y-6 mt-6">
              <div className="space-y-6">
                <div>
                  <Label className="text-sm font-semibold text-muted-foreground mb-3 block">Body Texture</Label>
                  <TextureSelector
                    currentTexture={config.body.texture}
                    onTextureSelect={(texture) => updatePanelTexture("body", texture)}
                  />
                </div>

                <div className="border-t pt-6">
                  <Label className="text-sm font-semibold text-muted-foreground mb-3 block">Sleeves Texture</Label>
                  <TextureSelector
                    currentTexture={config.sleeves.texture}
                    onTextureSelect={(texture) => updatePanelTexture("sleeves", texture)}
                  />
                </div>

                <div className="border-t pt-6">
                  <Label className="text-sm font-semibold text-muted-foreground mb-3 block">Neck Trim Texture</Label>
                  <TextureSelector
                    currentTexture={config.neckTrim.texture}
                    onTextureSelect={(texture) => updatePanelTexture("neckTrim", texture)}
                  />
                </div>
              </div>
            </TabsContent>

            <TabsContent value="logo" className="space-y-4 mt-6">
              <LogoPlacement logo={config.logo} onLogoChange={(logo) => onChange({ ...config, logo })} />
            </TabsContent>
          </Tabs>

          <div className="pt-4 border-t space-y-3">
            {onShowGridChange && (
              <Button
                className="w-full"
                variant={showGrid ? "default" : "outline"}
                size="lg"
                onClick={() => onShowGridChange(!showGrid)}
              >
                {showGrid ? "Hide Grid" : "Show Grid"}
              </Button>
            )}
            <Button className="w-full" size="lg" onClick={handleSave}>
              Save Configuration
            </Button>
            <Button className="w-full bg-transparent" variant="outline" size="lg" onClick={handleReset}>
              Reset to Default
            </Button>
          </div>
        </div>
      </ScrollArea>
    </Card>
  )
}