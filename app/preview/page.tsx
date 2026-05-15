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
  const fullscreenTargetRef = useRef<HTMLDivElement | null>(null);

  const getFullscreenElement = () => {
    const fullscreenDocument = document as Document & {
      webkitFullscreenElement?: Element | null;
      mozFullScreenElement?: Element | null;
      msFullscreenElement?: Element | null;
    };

    return (
      document.fullscreenElement ||
      fullscreenDocument.webkitFullscreenElement ||
      fullscreenDocument.mozFullScreenElement ||
      fullscreenDocument.msFullscreenElement ||
      null
    );
  };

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

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!getFullscreenElement());
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange as EventListener);
    document.addEventListener('mozfullscreenchange', handleFullscreenChange as EventListener);
    document.addEventListener('MSFullscreenChange', handleFullscreenChange as EventListener);

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener(
        'webkitfullscreenchange',
        handleFullscreenChange as EventListener,
      );
      document.removeEventListener('mozfullscreenchange', handleFullscreenChange as EventListener);
      document.removeEventListener('MSFullscreenChange', handleFullscreenChange as EventListener);
    };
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

  const toggleFullscreen = async () => {
    const target = fullscreenTargetRef.current as (HTMLDivElement & {
      webkitRequestFullscreen?: () => Promise<void> | void;
      mozRequestFullScreen?: () => Promise<void> | void;
      msRequestFullscreen?: () => Promise<void> | void;
    }) | null;
    const fullscreenDocument = document as Document & {
      webkitExitFullscreen?: () => Promise<void> | void;
      mozCancelFullScreen?: () => Promise<void> | void;
      msExitFullscreen?: () => Promise<void> | void;
    };

    if (!target) return;

    try {
      if (!getFullscreenElement()) {
        if (target.requestFullscreen) {
          await target.requestFullscreen();
        } else if (fullscreenTargetRef.current && (target as any).webkitRequestFullscreen) {
          await (target as any).webkitRequestFullscreen();
        } else if ((target as any).mozRequestFullScreen) {
          await (target as any).mozRequestFullScreen();
        } else if ((target as any).msRequestFullscreen) {
          await (target as any).msRequestFullscreen();
        } else {
          setIsFullscreen(true);
        }
      } else if (document.exitFullscreen) {
        await document.exitFullscreen();
      } else if (fullscreenDocument.webkitExitFullscreen) {
        await fullscreenDocument.webkitExitFullscreen();
      } else if (fullscreenDocument.mozCancelFullScreen) {
        await fullscreenDocument.mozCancelFullScreen();
      } else if (fullscreenDocument.msExitFullscreen) {
        await fullscreenDocument.msExitFullscreen();
      } else {
        setIsFullscreen(false);
      }
    } catch (error) {
      console.error('Failed to toggle preview fullscreen:', error);
      setIsFullscreen((previous) => !previous);
    }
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

  const [sidebarOpen, setSidebarOpen] = useState(true);

  return (
    <div className="h-screen flex flex-col bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 overflow-hidden">
      {/* Compact Header */}
      <header className="flex-shrink-0 bg-slate-900/80 backdrop-blur-xl border-b border-white/10 z-20">
        <div className="px-3 sm:px-4 py-2 sm:py-3 flex items-center justify-between">
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
              <Package className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white" />
            </div>
            <div>
              <h1 className="text-base sm:text-lg font-bold text-white">Design Preview</h1>
              {orderId && (
                <p className="text-[10px] sm:text-xs text-white/50">Order #{orderId}</p>
              )}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {/* Mobile sidebar toggle */}
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="lg:hidden p-2 rounded-lg bg-white/10 hover:bg-white/20 transition-colors"
              title={sidebarOpen ? 'Hide configuration sidebar' : 'Show configuration sidebar'}
              aria-label={sidebarOpen ? 'Hide configuration sidebar' : 'Show configuration sidebar'}
            >
              <Scissors className="w-4 h-4 text-white" />
            </button>
            <span className="hidden sm:inline-flex px-3 py-1 rounded-full bg-purple-500/20 text-purple-300 text-xs font-medium">
              3D View
            </span>
          </div>
        </div>
      </header>

      {/* Main Content - Full Height */}
      <main className="flex-1 flex overflow-hidden relative">
        {/* Left Sidebar - Responsive */}
        {!isFullscreen && (
          <aside className={`
            ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
            absolute lg:relative z-10 h-full
            w-72 sm:w-80 flex-shrink-0 
            bg-slate-900/95 lg:bg-slate-900/50 
            border-r border-white/10 
            overflow-y-auto p-3 sm:p-4 space-y-2 sm:space-y-3
            transition-transform duration-300 ease-in-out
            backdrop-blur-xl lg:backdrop-blur-none
          `}>
            {/* Mobile close button */}
            <button
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden absolute top-3 right-3 p-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition-colors"
              title="Close configuration sidebar"
              aria-label="Close configuration sidebar"
            >
              <ChevronDown className="w-4 h-4 text-white rotate-90" />
            </button>
            
            {/* Design Configuration */}
            <div className="rounded-xl bg-white/5 border border-white/10 overflow-hidden">
              <SectionHeader 
                icon={Scissors} 
                title="Design Configuration" 
                expanded={expandedSections.design}
                onToggle={() => toggleSection('design')}
              />
              {expandedSections.design && (
                <div className="px-3 sm:px-4 pb-3 sm:pb-4 space-y-1">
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

          </aside>
        )}

        {/* Mobile sidebar overlay */}
        {!isFullscreen && sidebarOpen && (
          <div 
            className="lg:hidden absolute inset-0 bg-black/50 z-[5]"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Right Canvas - Takes remaining space */}
        <div className={`flex-1 relative ${isFullscreen ? '' : 'p-2 sm:p-3 lg:p-4'}`}>
          <div
            ref={fullscreenTargetRef}
            className={`relative w-full h-full rounded-xl sm:rounded-2xl overflow-hidden bg-white shadow-2xl ${isFullscreen ? 'rounded-none' : ''}`}
          >
            
            {/* 3D Canvas */}
            {canvasReady && !loadError ? (
              <LazyCanvas
                key={canvasKey}
                config={config}
                selectedModel={model}
                autoRotate={false}
                showBody={true}
              />
            ) : loadError ? (
              <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100">
                <div className="text-center space-y-4 p-6">
                  <div className="w-12 h-12 sm:w-16 sm:h-16 rounded-full bg-amber-100 flex items-center justify-center mx-auto">
                    <Eye className="w-6 h-6 sm:w-8 sm:h-8 text-amber-600" />
                  </div>
                  <div>
                    <h3 className="text-base sm:text-lg font-semibold text-slate-800">Model Taking Too Long</h3>
                    <p className="text-slate-500 text-xs sm:text-sm mt-1">The 3D model is taking longer than expected to load.</p>
                  </div>
                  <button 
                    onClick={handleRetry}
                    className="inline-flex items-center gap-2 px-3 py-1.5 sm:px-4 sm:py-2 rounded-lg bg-purple-600 text-white text-sm hover:bg-purple-700 transition-colors"
                  >
                    <RefreshCw className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                    Retry Loading
                  </button>
                  <p className="text-[10px] sm:text-xs text-slate-400 max-w-xs mx-auto truncate">Model: {model}</p>
                </div>
              </div>
            ) : (
              <div className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100">
                <div className="text-center space-y-3 sm:space-y-4">
                  <div className="w-12 h-12 sm:w-16 sm:h-16 border-4 border-purple-500/30 border-t-purple-500 rounded-full animate-spin mx-auto" />
                  <p className="text-slate-500 text-xs sm:text-sm font-medium">Initializing 3D Viewer...</p>
                </div>
              </div>
            )}

            {/* Viewer Controls */}
            <div className="absolute bottom-3 sm:bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-1.5 sm:py-2 rounded-full bg-black/40 backdrop-blur-md">
              <span className="text-[10px] sm:text-xs text-white/70">Drag to rotate</span>
              <span className="text-white/30 hidden sm:inline">•</span>
              <span className="text-[10px] sm:text-xs text-white/70 hidden sm:inline">Scroll to zoom</span>
            </div>

            {/* Fullscreen Toggle */}
            <button 
              onClick={toggleFullscreen}
              className="absolute top-3 sm:top-4 right-3 sm:right-4 p-1.5 sm:p-2 rounded-lg bg-black/40 backdrop-blur-md hover:bg-black/60 transition-colors"
              title={isFullscreen ? 'Exit fullscreen' : 'Enter fullscreen'}
            >
              <Maximize2 className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white" />
            </button>

            {/* Close fullscreen */}
            {isFullscreen && (
              <button 
                onClick={toggleFullscreen}
                className="absolute top-3 sm:top-4 left-3 sm:left-4 px-3 sm:px-4 py-1.5 sm:py-2 rounded-lg bg-black/40 backdrop-blur-md hover:bg-black/60 transition-colors text-white text-xs sm:text-sm"
              >
                ← Back
              </button>
            )}
          </div>
        </div>
      </main>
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
