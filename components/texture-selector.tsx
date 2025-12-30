'use client';

import type React from 'react';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Slider } from '@/components/ui/slider';
import { Upload } from 'lucide-react';
import Image from 'next/image';
import { Skeleton } from '@/components/ui/skeleton';

interface TextureSelectorProps {
  onTextureSelect: (textureUrl: string | null, suggestedScale?: number) => void;
  currentTexture: string | null;
  textureScale?: number;
  onScaleChange?: (scale: number) => void;
}

export function TextureSelector({
  onTextureSelect,
  currentTexture,
  textureScale,
  onScaleChange,
}: TextureSelectorProps) {
  const [activeCategory, setActiveCategory] = useState<'fabric' | 'pattern' | 'custom'>('fabric');

  const [supabasePatterns, setSupabasePatterns] = useState<any[]>([]);
  const [loadingPatterns, setLoadingPatterns] = useState(true);

  useEffect(() => {
    let mounted = true;
    let pollId: any = null;
    let bc: any = null;
    fetch('/api/models')
      .then((r) => r.json())
      .then((data) => {
        if (!mounted) return;
        try {
          // Log for debugging in dev to see what's returned

          console.debug('TextureSelector: /api/models response', data);

          if (data && Array.isArray(data.patterns)) {
            // Map Supabase pattern objects to the local texture shape
            const mapped = data.patterns.map((p: any) => ({
              name: p.name,
              url: p.texture_url,
              preview: p.thumbnail_url || p.texture_url,
              category: p.category === 'print' ? 'pattern' : (p.category || 'pattern'),
              scale: p.scale || (p.category === 'fabric' ? 2 : 6),
            }));
            setSupabasePatterns(mapped);
            setLoadingPatterns(false);
            return;
          }

          // If response doesn't include patterns, clear list so UI shows empty state
          setSupabasePatterns([]);
          setLoadingPatterns(false);
        } catch (err) {
          console.warn('TextureSelector: error parsing /api/models response', err);
          setSupabasePatterns([]);
        }
      })
      .catch((err) => {
        console.warn('TextureSelector: /api/models fetch failed', err);
        setSupabasePatterns([]);
      });
    // Listen for pattern changes from admin UI to refresh list
    const handler = () => {
      fetch('/api/models')
        .then((r) => r.json())
        .then((data) => {
          if (!mounted) return;
          try {
            if (data && Array.isArray(data.patterns)) {
              const mapped = data.patterns.map((p: any) => ({
                name: p.name,
                url: p.texture_url,
                preview: p.thumbnail_url || p.texture_url,
                category: p.category === 'print' ? 'pattern' : (p.category || 'pattern'),
                scale: p.scale || (p.category === 'fabric' ? 2 : 6),
              }));
              setSupabasePatterns(mapped);
              return;
            }
            setSupabasePatterns([]);
          } catch (err) {
            console.warn('TextureSelector: patternsChanged handler error', err);
            setSupabasePatterns([]);
          }
        })
        .catch((err) => {
          console.warn('TextureSelector: patternsChanged fetch failed', err);
        });
    };
    window.addEventListener('patternsChanged', handler as any);

    // BroadcastChannel: receive updates from other tabs
    try {
      if (typeof BroadcastChannel !== 'undefined') {
        bc = new BroadcastChannel('patterns-updates');
        bc.onmessage = (_msg: any) => {
          handler();
        };
      }
    } catch (e) {
      // ignore
    }

    // Poll periodically (every 60s) so remote admin changes show up
    pollId = setInterval(() => {
      handler();
    }, 60000);

    // Refresh when tab becomes visible
    const onVisibility = () => {
      if (document.visibilityState === 'visible') handler();
    };
    document.addEventListener('visibilitychange', onVisibility);

    return () => {
      mounted = false;
      window.removeEventListener('patternsChanged', handler as any);
      document.removeEventListener('visibilitychange', onVisibility);
      if (pollId) clearInterval(pollId);
      try {
        if (bc) bc.close();
      } catch (e) {
        // ignore
      }
    };
  }, []);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      onTextureSelect(url, 3); // Default scale for custom uploads
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Label className="text-base font-semibold">Texture</Label>
        <Button variant="ghost" size="sm" onClick={() => onTextureSelect(null, 1)}>
          Clear
        </Button>
      </div>

      <Tabs
        value={activeCategory}
        onValueChange={(v) => setActiveCategory(v as typeof activeCategory)}
      >
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="fabric">Fabric</TabsTrigger>
          <TabsTrigger value="pattern">Pattern</TabsTrigger>
          <TabsTrigger value="custom">Custom</TabsTrigger>
        </TabsList>

        <TabsContent value="fabric" className="space-y-3 mt-4">
          <div className="grid grid-cols-2 gap-2">
            {loadingPatterns ? (
              <>
                {[1, 2, 3, 4].map((i) => (
                  <Skeleton key={i} className="h-24 rounded-lg" />
                ))}
              </>
            ) : (supabasePatterns.filter((p) => p.category === 'fabric') || []).length === 0 ? (
              <div className="col-span-2 text-center text-sm text-muted-foreground">
                No fabrics available — add fabrics in the admin console.
              </div>
            ) : (
              (supabasePatterns.filter((p) => p.category === 'fabric') || []).map(
                (texture: any) => (
                  <Button
                    key={texture.url}
                    variant={currentTexture === texture.url ? 'default' : 'outline'}
                    className="h-auto flex-col gap-2 p-2"
                    onClick={() => {
                      console.log('TextureSelector (Fabric): selecting', texture.name, texture.url);
                      // Use stored scale or fallback
                      onTextureSelect(texture.url, texture.scale);
                    }}
                  >
                    <div className="w-full h-16 rounded overflow-hidden bg-muted relative">
                      <img
                        src={texture.preview || '/placeholder.svg?height=64&width=64'}
                        alt={texture.name}
                        crossOrigin="anonymous"
                        referrerPolicy="no-referrer"
                        className="absolute inset-0 w-full h-full object-cover"
                        onError={(e) => {
                          const target = e.currentTarget;
                          if (texture.url && target.src !== texture.url) {
                            target.src = texture.url;
                          }
                        }}
                      />
                    </div>
                    <span className="text-xs">{texture.name}</span>
                  </Button>
                ),
              )
            )}
          </div>
        </TabsContent>

        <TabsContent value="pattern" className="space-y-3 mt-4">
          <div className="grid grid-cols-2 gap-2">
            {loadingPatterns ? (
              <>
                {[1, 2, 3, 4].map((i) => (
                  <Skeleton key={i} className="h-24 rounded-lg" />
                ))}
              </>
            ) : (supabasePatterns.filter((p) => p.category === 'pattern') || []).length === 0 ? (
              <div className="col-span-2 text-center text-sm text-muted-foreground">
                No patterns available — add patterns in the admin console.
              </div>
            ) : (
              (supabasePatterns.filter((p) => p.category === 'pattern') || []).map(
                (texture: any) => (
                  <Button
                    key={texture.url}
                    variant={currentTexture === texture.url ? 'default' : 'outline'}
                    className="h-auto flex-col gap-2 p-2"
                    // Use stored scale
                    onClick={() => onTextureSelect(texture.url, texture.scale)}
                  >
                    <div className="w-full h-16 rounded overflow-hidden bg-muted relative">
                      <img
                        src={texture.preview || '/placeholder.svg?height=64&width=64'}
                        alt={texture.name}
                        className="absolute inset-0 w-full h-full object-cover"
                        onError={(e) => {
                          const target = e.currentTarget;
                          if (texture.url && target.src !== texture.url) {
                            target.src = texture.url;
                          }
                        }}
                      />
                    </div>
                    <span className="text-xs">{texture.name}</span>
                  </Button>
                ),
              )
            )}
          </div>
        </TabsContent>

        <TabsContent value="custom" className="space-y-3 mt-4">
          <div className="border-2 border-dashed border-border rounded-lg p-8 text-center">
            <input
              type="file"
              accept="image/*"
              onChange={handleFileUpload}
              className="hidden"
              id="texture-upload"
            />
            <label htmlFor="texture-upload" className="cursor-pointer">
              <Upload className="w-8 h-8 mx-auto mb-2 text-muted-foreground" />
              <p className="text-sm text-muted-foreground">Click to upload custom texture</p>
              <p className="text-xs text-muted-foreground mt-1">PNG, JPG up to 10MB</p>
            </label>
          </div>
        </TabsContent>
      </Tabs>

      {currentTexture && onScaleChange && (
        <div className="pt-4 border-t space-y-3">
          <div className="flex items-center justify-between">
            <Label>Texture Scale (Tiling)</Label>
            <span className="text-xs text-muted-foreground">{Number(textureScale ?? 1).toFixed(1)}x</span>
          </div>
          <Slider
            value={[textureScale ?? 1]}
            min={0.5}
            max={10}
            step={0.1}
            onValueChange={(vals) => onScaleChange(vals[0])}
          />
        </div>
      )}
    </div>
  );
}
