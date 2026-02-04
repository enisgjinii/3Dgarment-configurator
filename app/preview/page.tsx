'use client';

import { Suspense, useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import dynamic from 'next/dynamic';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Palette, Ruler, Scissors, Package } from 'lucide-react';
import type { GarmentConfig } from '@/lib/types/garment';

// Dynamically import the LazyCanvas to avoid SSR issues
const LazyCanvas = dynamic(() => import('@/components/lazy-canvas').then(mod => mod.LazyCanvas), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full flex items-center justify-center bg-slate-100 dark:bg-slate-900">
      <div className="text-center space-y-4">
        <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-slate-500">Loading 3D Model...</p>
      </div>
    </div>
  ),
});

function PreviewContent() {
  const searchParams = useSearchParams();

  // Parse config from URL parameter (base64 encoded JSON)
  const { config, model, orderId } = useMemo(() => {
    const configParam = searchParams.get('config');
    const modelParam = searchParams.get('model');
    const orderIdParam = searchParams.get('orderId');

    let parsedConfig: GarmentConfig = {
      body: { color: '#ffffff', texture: null, textureScale: undefined },
      sleeves: { color: '#ffffff', texture: null, textureScale: undefined },
      neckTrim: { color: '#000000', texture: null, textureScale: undefined },
      logo: null,
      variant: '',
    };

    let modelFromConfig = '';

    if (configParam) {
      try {
        // Try to parse as base64-encoded JSON
        const decoded = atob(configParam);
        const parsed = JSON.parse(decoded);
        
        // Handle nested configuration structure
        if (parsed.configuration) {
          parsedConfig = {
            ...parsedConfig,
            ...parsed.configuration,
          };
        } else {
          parsedConfig = {
            ...parsedConfig,
            ...parsed,
          };
        }
        
        // Extract model from parsed config
        modelFromConfig = parsed.model || '';
      } catch (e) {
        console.error('Failed to parse config:', e);
      }
    }

    return {
      config: parsedConfig,
      model: modelParam || modelFromConfig || 'neck-cowl_sleeve-sleeveless_skirt-midifullcircle.gltf',
      orderId: orderIdParam,
    };
  }, [searchParams]);

  // Helper to render color preview
  const ColorPreview = ({ color, label }: { color: string; label: string }) => (
    <div className="flex items-center gap-3 bg-slate-50 dark:bg-slate-800/50 p-3 rounded-lg border border-slate-100 dark:border-slate-700/50">
      <div
        className="w-8 h-8 rounded-full border-2 border-white shadow-sm ring-1 ring-slate-100 dark:ring-slate-700"
        style={{ backgroundColor: color }}
      />
      <div>
        <p className="text-[10px] font-medium text-slate-500 uppercase tracking-wider">{label}</p>
        <p className="text-sm font-semibold text-slate-900 dark:text-white uppercase">{color}</p>
      </div>
    </div>
  );

  const DetailRow = ({ label, value }: { label: string; value: string }) => (
    <div className="flex items-center justify-between gap-2 py-2 border-b border-slate-100 dark:border-slate-800 last:border-0">
      <span className="text-sm text-slate-500">{label}</span>
      <span className="text-sm font-semibold text-slate-900 dark:text-white capitalize">
        {value}
      </span>
    </div>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-950 dark:to-slate-900">
      {/* Header */}
      <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 py-4 px-6">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Package className="w-8 h-8 text-purple-500" />
            <div>
              <h1 className="text-xl font-bold text-slate-900 dark:text-white">
                Design Preview
              </h1>
              {orderId && (
                <p className="text-sm text-slate-500">
                  Order Reference: <Badge variant="secondary">#{orderId}</Badge>
                </p>
              )}
            </div>
          </div>
          <Badge className="bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300">
            3D View
          </Badge>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* 3D Viewer */}
          <div className="lg:col-span-2">
            <Card className="overflow-hidden">
              <CardContent className="p-0">
                <div className="w-full h-[500px] lg:h-[600px] bg-gradient-to-br from-slate-100 to-white dark:from-slate-800 dark:to-slate-900">
                  <LazyCanvas
                    config={config}
                    selectedModel={model}
                    autoRotate={true}
                  />
                </div>
              </CardContent>
            </Card>
            <p className="text-xs text-center text-slate-400 mt-2">
              Drag to rotate • Scroll to zoom • Right-click to pan
            </p>
          </div>

          {/* Configuration Details */}
          <div className="space-y-4">
            {/* Design Model */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Scissors className="w-4 h-4 text-purple-500" />
                  Design Configuration
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <DetailRow label="Model" value={model.replace(/\.(gltf|glb)$/i, '').replace(/[-_]/g, ' ')} />
                {config.variant && (
                  <DetailRow label="Variant" value={String(config.variant).replace(/[-_]/g, ' ')} />
                )}
                {config.size && <DetailRow label="Size" value={String(config.size)} />}
                {config.addPocket && <DetailRow label="Pockets" value="Included" />}
              </CardContent>
            </Card>

            {/* Colors */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  <Palette className="w-4 h-4 text-purple-500" />
                  Colors & Materials
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {config.body?.color && (
                  <ColorPreview color={config.body.color} label="Body Color" />
                )}
                {config.sleeves?.color && (
                  <ColorPreview color={config.sleeves.color} label="Sleeve Color" />
                )}
                {config.neckTrim?.color && (
                  <ColorPreview color={config.neckTrim.color} label="Neck Trim Color" />
                )}
                {config.body?.texture && (
                  <DetailRow label="Pattern" value={
                    typeof config.body.texture === 'string' && config.body.texture.includes('http')
                      ? config.body.texture.split('/').pop()?.split('?')[0]?.replace(/\.[^/.]+$/, '').replace(/-/g, ' ') || 'Custom'
                      : String(config.body.texture).replace(/-/g, ' ')
                  } />
                )}
              </CardContent>
            </Card>

            {/* Sizing */}
            {(config.size || config.measurements) && (
              <Card>
                <CardHeader className="pb-3">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2">
                    <Ruler className="w-4 h-4 text-pink-500" />
                    Size & Measurements
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {config.size && <DetailRow label="Selected Size" value={String(config.size)} />}
                  {config.measurements && (
                    <div className="mt-3 text-xs text-slate-500">
                      <p className="font-medium mb-2">Custom Measurements:</p>
                      <pre className="bg-slate-50 dark:bg-slate-800 p-2 rounded overflow-x-auto">
                        {JSON.stringify(config.measurements, null, 2)}
                      </pre>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Full JSON Config (for tailors) */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold flex items-center gap-2">
                  📋 Full Configuration
                </CardTitle>
              </CardHeader>
              <CardContent>
                <pre className="text-[10px] bg-slate-50 dark:bg-slate-800 p-3 rounded-lg overflow-x-auto max-h-48 text-slate-600 dark:text-slate-400">
                  {JSON.stringify(config, null, 2)}
                </pre>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 py-4 px-6 mt-8">
        <div className="max-w-7xl mx-auto text-center text-sm text-slate-500">
          <p>This is a design preview for tailoring purposes. All configuration details are included above.</p>
        </div>
      </footer>
    </div>
  );
}

export default function PreviewPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-100 dark:bg-slate-900">
          <div className="text-center space-y-4">
            <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-slate-500">Loading Preview...</p>
          </div>
        </div>
      }
    >
      <PreviewContent />
    </Suspense>
  );
}
