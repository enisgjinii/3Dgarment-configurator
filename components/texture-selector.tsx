'use client';

import type React from 'react';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { getTexturesByCategory } from '@/lib/texture-manager';
import { Upload } from 'lucide-react';
import Image from 'next/image';

interface TextureSelectorProps {
  onTextureSelect: (textureUrl: string | null) => void;
  currentTexture: string | null;
}

export function TextureSelector({ onTextureSelect, currentTexture }: TextureSelectorProps) {
  const [activeCategory, setActiveCategory] = useState<'fabric' | 'pattern' | 'custom'>('fabric');

  const fabricTextures = getTexturesByCategory('fabric');
  const patternTextures = getTexturesByCategory('pattern');
  const [supabasePatterns, setSupabasePatterns] = useState(null as any);

  useEffect(() => {
    let mounted = true;
    fetch('/api/models')
      .then((r) => r.json())
      .then((data) => {
        if (!mounted) return;
        if (data && Array.isArray(data.patterns)) {
          // Map Supabase pattern objects to the local texture shape
          const mapped = data.patterns.map((p: any) => ({
            name: p.name,
            url: p.texture_url,
            preview: p.thumbnail_url || p.texture_url,
            category: 'pattern',
          }));
          setSupabasePatterns(mapped);
        }
      })
      .catch(() => {})
      .finally(() => {});
    // Listen for pattern changes from admin UI to refresh list
    const handler = () => {
      fetch('/api/models')
        .then((r) => r.json())
        .then((data) => {
          if (!mounted) return;
          if (data && Array.isArray(data.patterns)) {
            const mapped = data.patterns.map((p: any) => ({
              name: p.name,
              url: p.texture_url,
              preview: p.thumbnail_url || p.texture_url,
              category: 'pattern',
            }));
            setSupabasePatterns(mapped);
          }
        })
        .catch(() => {});
    };
    window.addEventListener('patternsChanged', handler as any);
    return () => {
      mounted = false;
      window.removeEventListener('patternsChanged', handler as any);
    };
  }, []);

  const handleFileUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      onTextureSelect(url);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Label className="text-base font-semibold">Texture</Label>
        <Button variant="ghost" size="sm" onClick={() => onTextureSelect(null)}>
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
            {fabricTextures.map((texture) => (
              <Button
                key={texture.url}
                variant={currentTexture === texture.url ? 'default' : 'outline'}
                className="h-auto flex-col gap-2 p-2"
                onClick={() => {
                  console.log('TextureSelector (Fabric): selecting', texture.name, texture.url);
                  onTextureSelect(texture.url);
                }}
              >
                <div className="w-full h-16 rounded overflow-hidden bg-muted relative">
                  <Image
                    src={texture.preview || '/placeholder.svg?height=64&width=64'}
                    alt={texture.name}
                    fill
                    className="object-cover"
                  />
                </div>
                <span className="text-xs">{texture.name}</span>
              </Button>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="pattern" className="space-y-3 mt-4">
          <div className="grid grid-cols-2 gap-2">
            {[...(supabasePatterns || patternTextures)].map((texture: any) => (
              <Button
                key={texture.url}
                variant={currentTexture === texture.url ? 'default' : 'outline'}
                className="h-auto flex-col gap-2 p-2"
                onClick={() => onTextureSelect(texture.url)}
              >
                <div className="w-full h-16 rounded overflow-hidden bg-muted relative">
                  <Image
                    src={texture.preview || '/placeholder.svg?height=64&width=64'}
                    alt={texture.name}
                    fill
                    className="object-cover"
                  />
                </div>
                <span className="text-xs">{texture.name}</span>
              </Button>
            ))}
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
    </div>
  );
}
