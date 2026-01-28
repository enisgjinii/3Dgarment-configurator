'use client';

import type React from 'react';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Upload } from 'lucide-react';
import Image from 'next/image';

interface TextureSelectorProps {
  onTextureSelect: (textureUrl: string | null) => void;
  onFileUpload?: (fileUrl: string | null, applyToModel: boolean) => void;
  currentTexture: string | null;
  uploadedFileUrl?: string | null;
}
import { Checkbox } from '@/components/ui/checkbox';

export function TextureSelector({
  onTextureSelect,
  onFileUpload,
  currentTexture,
  uploadedFileUrl,
}: TextureSelectorProps) {
  const [activeCategory, setActiveCategory] = useState<'fabric' | 'pattern' | 'custom'>('fabric');
  const [applyToModel, setApplyToModel] = useState(false);

  const [supabasePatterns, setSupabasePatterns] = useState<any[]>([]);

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
              category: p.category || 'pattern',
            }));
            setSupabasePatterns(mapped);
            return;
          }

          // If response doesn't include patterns, clear list so UI shows empty state
          setSupabasePatterns([]);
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
                category: p.category || 'pattern',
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
    } catch {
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
      } catch {
        // ignore
      }
    };
  }, []);

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Validate file size (50MB limit)
      if (file.size > 50 * 1024 * 1024) {
        alert('File size exceeds 50MB limit. Please upload a smaller file.');
        return;
      }

      try {
        const fileExt = file.name.split('.').pop();
        const fileName = `${Math.random().toString(36).substring(2)}_${Date.now()}.${fileExt}`;
        const filePath = `custom/${fileName}`;

        // We'll proceed with this URL for now, but in a real app you'd upload:
        // const { error: uploadError } = await supabase.storage.from('patterns').upload(filePath, file);
        // if (uploadError) throw uploadError;
        // const { data } = supabase.storage.from('patterns').getPublicUrl(filePath);
        // onTextureSelect(data.publicUrl);

        // For now, since we don't have the supabase client initialized here, we'll use the object URL
        // BUT we need to make sure the parent component handles this or we initialize supabase here.
        // Given the requirement is to "attach it as a file for us/our vendors to look at",
        // we MUST upload it.

        // Deprecated block removed in favor of the clearer logic above

        // Initialize supabase client
        const { createClient } = await import('@/lib/supabase/client');
        const supabase = createClient();

        console.log('Starting custom pattern upload to "patterns" bucket...');

        const { error: uploadError } = await supabase.storage
          .from('patterns')
          .upload(filePath, file, {
            cacheControl: '3600',
            upsert: false,
          });

        if (uploadError) {
          console.error('Supabase upload error:', uploadError);
          // If the user isn't logged in, RLS might block this.
          // However, for a configurator, we often need public uploads or a specialized signed URL.
          // Try to alert specific error
          alert(`Failed to upload custom pattern: ${uploadError.message}`);
          return;
        }

        const { data: publicUrlData } = supabase.storage.from('patterns').getPublicUrl(filePath);
        console.log('Uploaded custom pattern successfully:', publicUrlData.publicUrl);

        if (onFileUpload) {
          onFileUpload(publicUrlData.publicUrl, applyToModel);
        }

        if (applyToModel) {
          onTextureSelect(publicUrlData.publicUrl);
        } else {
          // Just clear the current texture if they uploaded something but didn't want it applied
          // onTextureSelect(null); // Optional: keep current texture or clear it? Let's keep current.
        }
      } catch (err: any) {
        console.error('Error handling file upload:', err);
        alert(`An error occurred while uploading: ${err.message || 'Unknown error'}`);
      }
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
            {/* None option - clears texture */}
            <Button
              variant={currentTexture === null ? 'default' : 'outline'}
              className="h-auto flex-col gap-2 p-2"
              onClick={() => onTextureSelect(null)}
            >
              <div className="w-full h-16 rounded overflow-hidden bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-800 dark:to-gray-700 flex items-center justify-center border-2 border-dashed border-muted-foreground/30">
                <span className="text-2xl text-muted-foreground">✕</span>
              </div>
              <span className="text-xs">None</span>
            </Button>
            {/* Only show fabrics from Supabase (admins). Local fabricTextures are not shown to stay in sync with admin-managed fabrics */}
            {(supabasePatterns.filter((p) => p.category === 'fabric') || []).length === 0 ? (
              <div className="col-span-1 text-center text-sm text-muted-foreground">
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
                ),
              )
            )}
          </div>
        </TabsContent>

        <TabsContent value="pattern" className="space-y-3 mt-4">
          <div className="grid grid-cols-2 gap-2">
            {/* None option - clears texture */}
            <Button
              variant={currentTexture === null ? 'default' : 'outline'}
              className="h-auto flex-col gap-2 p-2"
              onClick={() => onTextureSelect(null)}
            >
              <div className="w-full h-16 rounded overflow-hidden bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-800 dark:to-gray-700 flex items-center justify-center border-2 border-dashed border-muted-foreground/30">
                <span className="text-2xl text-muted-foreground">✕</span>
              </div>
              <span className="text-xs">None</span>
            </Button>
            {/* Only show patterns from Supabase (admins). Local patternTextures are not shown to stay in sync with admin-managed patterns */}
            {(supabasePatterns.filter((p) => p.category === 'pattern') || []).length === 0 ? (
              <div className="col-span-1 text-center text-sm text-muted-foreground">
                No patterns available — add patterns in the admin console.
              </div>
            ) : (
              (supabasePatterns.filter((p) => p.category === 'pattern') || []).map(
                (texture: any) => (
                  <Button
                    key={texture.url}
                    variant={currentTexture === texture.url ? 'default' : 'outline'}
                    className="h-auto flex-col gap-2 p-2"
                    onClick={() => {
                      console.log(
                        'TextureSelector (Pattern): selecting',
                        texture.name,
                        texture.url,
                      );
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
              <p className="text-xs text-muted-foreground mt-1">
                All image formats supported (up to 50MB)
              </p>
            </label>
          </div>

          {uploadedFileUrl && (
            <div className="bg-slate-50 dark:bg-slate-800 p-3 rounded-lg flex items-center gap-3">
              <div className="w-12 h-12 rounded bg-slate-200 relative overflow-hidden shrink-0">
                <Image
                  src={uploadedFileUrl}
                  alt="Uploaded file"
                  fill
                  className="object-cover"
                />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">Custom File Uploaded</p>
                <p className="text-xs text-muted-foreground truncate">Attached to order</p>
              </div>
            </div>
          )}

          <div className="flex items-start space-x-2 pt-2">
            <Checkbox
              id="apply-model"
              checked={applyToModel}
              onCheckedChange={(checked) => {
                const newVal = checked === true;
                setApplyToModel(newVal);
                // If we have an uploaded file, update its application state immediately
                if (uploadedFileUrl && onFileUpload) {
                  onFileUpload(uploadedFileUrl, newVal);
                }
              }}
            />
            <div className="grid gap-1.5 leading-none">
              <label
                htmlFor="apply-model"
                className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
              >
                Apply to 3D Model
              </label>
              <p className="text-xs text-muted-foreground">
                Uncheck this if you only want to attach the file for reference without visualizing it on the mannequin.
              </p>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
