'use client';

import { Suspense, useMemo, useState, useEffect, useRef } from 'react';
import { useSearchParams } from 'next/navigation';
import dynamic from 'next/dynamic';
import { 
  Palette, 
  Ruler, 
  Scissors, 
  Package, 
  ChevronDown,
  ChevronUp,
  Copy,
  Check,
  Maximize2,
  Download,
  RefreshCw,
  Eye
} from 'lucide-react';
import type { GarmentConfig } from '@/lib/types/garment';

// Dynamically import the LazyCanvas to avoid SSR issues
const LazyCanvas = dynamic(() => import('@/components/lazy-canvas').then(mod => mod.LazyCanvas), {
  ssr: false,
  loading: () => (
    <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100">
      <div className="text-center space-y-4">
        <div className="w-16 h-16 border-4 border-purple-500/30 border-t-purple-500 rounded-full animate-spin mx-auto" />
        <p className="text-slate-500 text-sm font-medium">Loading 3D Engine...</p>
      </div>
    </div>
  ),
});

function PreviewContent() {
  const searchParams = useSearchParams();
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [copiedJson, setCopiedJson] = useState(false);
  const [expandedSections, setExpandedSections] = useState({
    design: true,
    colors: true,
    sizing: false,
    json: false,
  });
  const [canvasReady, setCanvasReady] = useState(false);
  const [canvasKey, setCanvasKey] = useState(0); // For force refresh
  const [loadError, setLoadError] = useState(false);
  const loadTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Parse config from URL parameter (base64 encoded JSON)
  const { config, model, orderId, rawConfig } = useMemo(() => {
    const configParam = searchParams.get('config');
    const modelParam = searchParams.get('model');
    const orderIdParam = searchParams.get('orderId');

    let parsedConfig: GarmentConfig = {
      body: { color: '#cdede0', texture: null, textureScale: undefined },
      sleeves: { color: '#cdede0', texture: null, textureScale: undefined },
      neckTrim: { color: '#cdede0', texture: null, textureScale: undefined },
      logo: null,
      variant: '',
    };

    let modelFromConfig = '';
    let rawConfigData: any = {};

    if (configParam) {
      try {
        const decoded = atob(configParam);
        const parsed = JSON.parse(decoded);
        rawConfigData = parsed;
        
        // Handle nested configuration structure
        if (parsed.body || parsed.sleeves || parsed.neckTrim) {
          parsedConfig = {
            ...parsedConfig,
            body: parsed.body || parsedConfig.body,
            sleeves: parsed.sleeves || parsedConfig.sleeves,
            neckTrim: parsed.neckTrim || parsedConfig.neckTrim,
            logo: parsed.logo || null,
            variant: parsed.variant || '',
            size: parsed.size,
            measurements: parsed.measurements,
            addPocket: parsed.addPocket,
            podiumColor: parsed.podiumColor,
          };
          modelFromConfig = parsed.model || '';
        }
      } catch (e) {
        console.error('Failed to parse config:', e);
      }
    }

    return {
      config: parsedConfig,
      model: modelParam || modelFromConfig || 'neck-cowl_sleeve-sleeveless_skirt-midifullcircle.gltf',
      orderId: orderIdParam,
      rawConfig: rawConfigData,
    };
  }, [searchParams]);

  // Initialize canvas after a brief delay to let React hydrate properly
  useEffect(() => {
    // Shorter delay since we want to show immediately
    const timer = setTimeout(() => setCanvasReady(true), 100);
    return () => clearTimeout(timer);
  }, []);

  // Timeout to detect if loading is taking too long
  useEffect(() => {
    if (!canvasReady) return;
    
    // Clear any existing timeout
    if (loadTimeoutRef.current) {
      clearTimeout(loadTimeoutRef.current);
    }
    
    loadTimeoutRef.current = setTimeout(() => {
      setLoadError(true);
    }, 30000); // 30 second timeout (increased from 15)
    
    return () => {
      if (loadTimeoutRef.current) {
        clearTimeout(loadTimeoutRef.current);
      }
    };
  }, [canvasReady, canvasKey]);

  // Clear timeout when we detect model is loaded (via LazyCanvas internal state)
  // This is handled by the LazyCanvas showing/hiding its own loading overlay

  const handleRetry = () => {
    setLoadError(false);
    if (loadTimeoutRef.current) {
      clearTimeout(loadTimeoutRef.current);
    }
    setCanvasKey(prev => prev + 1);
  };

  const toggleSection = (section: keyof typeof expandedSections) => {
    setExpandedSections(prev => ({ ...prev, [section]: !prev[section] }));
  };

  const copyJsonToClipboard = async () => {
    try {
      await navigator.clipboard.writeText(JSON.stringify(rawConfig, null, 2));
      setCopiedJson(true);
      setTimeout(() => setCopiedJson(false), 2000);
    } catch (e) {
      console.error('Failed to copy:', e);
    }
  };

  const formatModelName = (name: string) => {
    return name
      .replace(/\.(gltf|glb)$/i, '')
      .replace(/[-_]/g, ' ')
      .split(' ')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  // Color card component
  const ColorCard = ({ color, label }: { color: string; label: string }) => (
    <div className="flex items-center gap-3 p-3 bg-white/5 rounded-xl border border-white/10 hover:border-white/20 transition-colors">
      <div
        className="w-10 h-10 rounded-xl shadow-lg ring-2 ring-white/20"
        style={{ backgroundColor: color }}
      />
      <div className="flex-1 min-w-0">
        <p className="text-xs text-white/50 uppercase tracking-wider">{label}</p>
        <p className="text-sm font-mono font-medium text-white truncate">{color.toUpperCase()}</p>
      </div>
    </div>
  );

  // Info row component
  const InfoRow = ({ label, value }: { label: string; value: string }) => (
    <div className="flex items-center justify-between py-2.5 border-b border-white/5 last:border-0">
      <span className="text-sm text-white/60">{label}</span>
      <span className="text-sm font-medium text-white capitalize truncate max-w-[200px]">{value}</span>
    </div>
  );

  // Section header component
  const SectionHeader = ({ 
    icon: Icon, 
    title, 
    expanded, 
    onToggle,
    iconColor = 'text-purple-400'
  }: { 
    icon: any; 
    title: string; 
    expanded: boolean; 
    onToggle: () => void;
    iconColor?: string;
  }) => (
    <button 
      onClick={onToggle}
      className="w-full flex items-center justify-between p-4 hover:bg-white/5 transition-colors rounded-t-xl"
    >
      <div className="flex items-center gap-2">
        <Icon className={`w-4 h-4 ${iconColor}`} />
        <span className="text-sm font-semibold text-white">{title}</span>
      </div>
      {expanded ? (
        <ChevronUp className="w-4 h-4 text-white/40" />
      ) : (
        <ChevronDown className="w-4 h-4 text-white/40" />
      )}
    </button>
  );

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900">
      {/* Compact Header */}
      <header className="sticky top-0 z-50 bg-slate-900/80 backdrop-blur-xl border-b border-white/10">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
              <Package className="w-4 h-4 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white">Design Preview</h1>
              {orderId && (
                <p className="text-xs text-white/50">Order #{orderId}</p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-purple-500/20 text-purple-300 text-xs font-medium">
              3D View
            </span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto p-4 lg:p-6">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-6">
          
          {/* 3D Viewer - Main Focus */}
          <div className={`${isFullscreen ? 'fixed inset-0 z-50 bg-slate-900' : 'lg:col-span-8'}`}>
            <div className={`relative rounded-2xl overflow-hidden bg-gradient-to-br from-white to-slate-100 shadow-2xl ${isFullscreen ? 'h-full' : 'h-[400px] sm:h-[500px] lg:h-[600px]'}`}>
              
              {/* 3D Canvas */}
              {canvasReady && !loadError ? (
                <LazyCanvas
                  key={canvasKey}
                  config={config}
                  selectedModel={model}
                  autoRotate={true}
                  showBody={true}
                />
              ) : loadError ? (
                <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100">
                  <div className="text-center space-y-4 p-6">
                    <div className="w-16 h-16 rounded-full bg-amber-100 flex items-center justify-center mx-auto">
                      <Eye className="w-8 h-8 text-amber-600" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-slate-800">Model Taking Too Long</h3>
                      <p className="text-slate-500 text-sm mt-1">The 3D model is taking longer than expected to load.</p>
                    </div>
                    <button 
                      onClick={handleRetry}
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-purple-600 text-white hover:bg-purple-700 transition-colors"
                    >
                      <RefreshCw className="w-4 h-4" />
                      Retry Loading
                    </button>
                    <p className="text-xs text-slate-400">Model: {model}</p>
                  </div>
                </div>
              ) : (
                <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100">
                  <div className="text-center space-y-4">
                    <div className="w-16 h-16 border-4 border-purple-500/30 border-t-purple-500 rounded-full animate-spin mx-auto" />
                    <p className="text-slate-500 text-sm font-medium">Initializing 3D Viewer...</p>
                  </div>
                </div>
              )}

              {/* Viewer Controls */}
              <div className="absolute bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-2 px-4 py-2 rounded-full bg-black/40 backdrop-blur-md">
                <span className="text-xs text-white/70">Drag to rotate</span>
                <span className="text-white/30">•</span>
                <span className="text-xs text-white/70">Scroll to zoom</span>
              </div>

              {/* Fullscreen Toggle */}
              <button 
                onClick={() => setIsFullscreen(!isFullscreen)}
                className="absolute top-4 right-4 p-2 rounded-lg bg-black/40 backdrop-blur-md hover:bg-black/60 transition-colors"
              >
                <Maximize2 className="w-4 h-4 text-white" />
              </button>

              {/* Close fullscreen */}
              {isFullscreen && (
                <button 
                  onClick={() => setIsFullscreen(false)}
                  className="absolute top-4 left-4 px-4 py-2 rounded-lg bg-black/40 backdrop-blur-md hover:bg-black/60 transition-colors text-white text-sm"
                >
                  ← Back
                </button>
              )}
            </div>
          </div>

          {/* Configuration Panel */}
          {!isFullscreen && (
            <div className="lg:col-span-4 space-y-3">
              
              {/* Design Configuration */}
              <div className="rounded-xl bg-white/5 border border-white/10 overflow-hidden">
                <SectionHeader 
                  icon={Scissors} 
                  title="Design Configuration" 
                  expanded={expandedSections.design}
                  onToggle={() => toggleSection('design')}
                />
                {expandedSections.design && (
                  <div className="px-4 pb-4 space-y-1">
                    <InfoRow label="Model" value={formatModelName(model)} />
                    {config.variant && (
                      <InfoRow label="Variant" value={formatModelName(String(config.variant))} />
                    )}
                    {config.size && <InfoRow label="Size" value={String(config.size)} />}
                    {config.addPocket && <InfoRow label="Pockets" value="Included" />}
                  </div>
                )}
              </div>

              {/* Colors & Materials */}
              <div className="rounded-xl bg-white/5 border border-white/10 overflow-hidden">
                <SectionHeader 
                  icon={Palette} 
                  title="Colors & Materials" 
                  expanded={expandedSections.colors}
                  onToggle={() => toggleSection('colors')}
                  iconColor="text-pink-400"
                />
                {expandedSections.colors && (
                  <div className="px-4 pb-4 space-y-2">
                    {config.body?.color && (
                      <ColorCard color={config.body.color} label="Body Color" />
                    )}
                    {config.sleeves?.color && (
                      <ColorCard color={config.sleeves.color} label="Sleeve Color" />
                    )}
                    {config.neckTrim?.color && (
                      <ColorCard color={config.neckTrim.color} label="Neck Trim Color" />
                    )}
                    {config.body?.texture && (
                      <div className="pt-2 border-t border-white/10">
                        <InfoRow 
                          label="Pattern" 
                          value={
                            typeof config.body.texture === 'string' && config.body.texture.includes('http')
                              ? config.body.texture.split('/').pop()?.split('?')[0] || 'Custom'
                              : String(config.body.texture)
                          } 
                        />
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Sizing */}
              {(config.size || config.measurements) && (
                <div className="rounded-xl bg-white/5 border border-white/10 overflow-hidden">
                  <SectionHeader 
                    icon={Ruler} 
                    title="Size & Measurements" 
                    expanded={expandedSections.sizing}
                    onToggle={() => toggleSection('sizing')}
                    iconColor="text-cyan-400"
                  />
                  {expandedSections.sizing && (
                    <div className="px-4 pb-4">
                      {config.size && <InfoRow label="Selected Size" value={String(config.size)} />}
                      {config.measurements && (
                        <div className="mt-3 text-xs">
                          <p className="text-white/50 mb-2">Custom Measurements:</p>
                          <pre className="bg-black/20 p-3 rounded-lg overflow-x-auto text-white/70 font-mono">
                            {JSON.stringify(config.measurements, null, 2)}
                          </pre>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Full Configuration JSON */}
              <div className="rounded-xl bg-white/5 border border-white/10 overflow-hidden">
                <SectionHeader 
                  icon={Download} 
                  title="Full Configuration (JSON)" 
                  expanded={expandedSections.json}
                  onToggle={() => toggleSection('json')}
                  iconColor="text-amber-400"
                />
                {expandedSections.json && (
                  <div className="px-4 pb-4">
                    <div className="relative">
                      <pre className="bg-black/30 p-3 rounded-lg overflow-x-auto max-h-60 text-[10px] text-white/60 font-mono">
                        {JSON.stringify(rawConfig, null, 2)}
                      </pre>
                      <button
                        onClick={copyJsonToClipboard}
                        className="absolute top-2 right-2 p-2 rounded-md bg-white/10 hover:bg-white/20 transition-colors"
                        title="Copy to clipboard"
                      >
                        {copiedJson ? (
                          <Check className="w-3 h-3 text-green-400" />
                        ) : (
                          <Copy className="w-3 h-3 text-white/60" />
                        )}
                      </button>
                    </div>
                    <p className="mt-2 text-xs text-white/40">
                      This data contains all configuration details for the tailor.
                    </p>
                  </div>
                )}
              </div>

            </div>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="mt-8 border-t border-white/5">
        <div className="max-w-7xl mx-auto px-4 py-4 text-center">
          <p className="text-xs text-white/30">
            Design preview for tailoring purposes • All configuration details included above
          </p>
        </div>
      </footer>
    </div>
  );
}

export default function PreviewPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-900">
          <div className="text-center space-y-4">
            <div className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-white/50">Loading Preview...</p>
          </div>
        </div>
      }
    >
      <PreviewContent />
    </Suspense>
  );
}
