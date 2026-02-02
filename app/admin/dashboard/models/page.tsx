'use client';

import * as React from 'react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Package,
  Search,
  RefreshCw,
  Shirt,
  Eye,
  Plus,
  TableIcon,
  Grid3X3,
  Trash2,
  Edit3,
} from 'lucide-react';
import { Pagination } from '@/components/ui/pagination';
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface ModelPreviewProps {
  modelId: string;
  modelName: string;
}

function ModelPreview({ modelId, modelName }: ModelPreviewProps) {
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const engineRef = React.useRef<any>(null); // Using any to avoid import issues
  const sceneRef = React.useRef<any>(null); // Using any to avoid import issues
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    if (!canvasRef.current) return;

    let cancelled = false;

    const init3DPreview = async () => {
      try {
        const { Engine, Scene, ArcRotateCamera, Vector3, HemisphericLight, SceneLoader, Color4 } =
          await import('@babylonjs/core');
        const { DefaultRenderingPipeline } =
          await import('@babylonjs/core/PostProcesses/RenderPipeline/Pipelines/defaultRenderingPipeline');
        await import('@babylonjs/loaders/glTF');

        if (cancelled) return;

        // Create engine with high quality settings
        const engine = new Engine(canvasRef.current!, true, {
          preserveDrawingBuffer: true,
          stencil: true,
          antialias: true,
          adaptToDeviceRatio: true,
          powerPreference: 'high-performance',
        });

        if (cancelled) {
          engine.dispose();
          return;
        }

        engineRef.current = engine;

        if (!engine) {
          console.error('Failed to create Babylon.js engine');
          setError('Failed to initialize 3D engine - WebGL not supported or canvas not ready');
          return;
        }

        // Completely hide Babylon.js default loading UI
        engine.hideLoadingUI();
        engine.displayLoadingUI = () => {}; // Override to prevent it from showing

        // Set high quality rendering options
        engine.setHardwareScalingLevel(1);
        engine.enableOfflineSupport = false;

        // Create scene
        const scene = new Scene(engine);

        if (cancelled) {
          scene.dispose();
          engine.dispose();
          return;
        }

        sceneRef.current = scene;
        scene.clearColor = new Color4(0.95, 0.95, 0.95, 1);

        // Create camera
        const camera = new ArcRotateCamera(
          'camera',
          -Math.PI / 2,
          Math.PI / 2.5,
          3,
          Vector3.Zero(),
          scene,
        );
        camera.attachControl(canvasRef.current!, true);
        camera.minZ = 0.1;
        camera.maxZ = 10;
        camera.wheelPrecision = 3.0;

        // Create light
        const light = new HemisphericLight('light', new Vector3(0, 1, 0), scene);
        light.intensity = 0.7;

        // Load model - try .gltf first, then .glb as fallback
        let modelUrl = `/models/${modelId}.gltf`;
        console.log('Loading 3D preview from:', modelUrl);
        setIsLoading(true);

        try {
          const result = await SceneLoader.AppendAsync(modelUrl, '', scene);

          if (cancelled) {
            scene.dispose();
            engine.dispose();
            return;
          }

          engine.hideLoadingUI(); // Ensure loading UI is hidden after model loads
          setIsLoading(false);

          // Auto-center the camera on the loaded model
          if (result && result.meshes && result.meshes.length > 0) {
            // Calculate bounding box of all meshes
            let min = new Vector3(Number.MAX_VALUE, Number.MAX_VALUE, Number.MAX_VALUE);
            let max = new Vector3(-Number.MAX_VALUE, -Number.MAX_VALUE, -Number.MAX_VALUE);

            result.meshes.forEach((mesh) => {
              if (mesh && mesh.name !== '__root__') {
                // Skip root nodes
                const boundingInfo = mesh.getBoundingInfo();
                if (boundingInfo) {
                  min = Vector3.Minimize(min, boundingInfo.minimum);
                  max = Vector3.Maximize(max, boundingInfo.maximum);
                }
              }
            });

            // Calculate center and radius
            const center = Vector3.Center(min, max);
            const radius = Vector3.Distance(min, max) / 2;

            // Set camera target to center
            camera.setTarget(center);

            // Adjust camera distance based on model size
            const distance = radius * 2.5;
            camera.radius = distance;
            camera.lowerRadiusLimit = radius * 1.5;
            camera.upperRadiusLimit = radius * 4;
          }
        } catch (modelError) {
          console.warn('Failed to load GLTF, trying GLB:', modelError);
          try {
            modelUrl = `/models/${modelId}.glb`;
            const result = await SceneLoader.AppendAsync(modelUrl, '', scene);
            // If not found on local filesystem, try Supabase storage public URL
            if (!result || !result.meshes || result.meshes.length === 0) {
              const supabase = createClient();
              try {
                const pubGltf = supabase.storage
                  .from('models')
                  .getPublicUrl(`models/${modelId}.gltf`).data?.publicUrl;
                const pubGlb = supabase.storage.from('models').getPublicUrl(`models/${modelId}.glb`)
                  .data?.publicUrl;
                // Try glTF storage URL
                try {
                  const result2 = await SceneLoader.AppendAsync(pubGltf, '', scene);
                  if (result2 && result2.meshes && result2.meshes.length > 0) {
                    setIsLoading(false);
                  }
                } catch (err) {
                  // try glb storage url
                  await SceneLoader.AppendAsync(pubGlb, '', scene);
                  setIsLoading(false);
                }
              } catch (err) {
                // ignore storage fallback errors
              }
            }

            if (cancelled) {
              scene.dispose();
              engine.dispose();
              return;
            }

            setIsLoading(false);

            // Auto-center for GLB as well
            if (result && result.meshes && result.meshes.length > 0) {
              let min = new Vector3(Number.MAX_VALUE, Number.MAX_VALUE, Number.MAX_VALUE);
              let max = new Vector3(-Number.MAX_VALUE, -Number.MAX_VALUE, -Number.MAX_VALUE);

              result.meshes.forEach((mesh) => {
                if (mesh && mesh.name !== '__root__') {
                  const boundingInfo = mesh.getBoundingInfo();
                  if (boundingInfo) {
                    min = Vector3.Minimize(min, boundingInfo.minimum);
                    max = Vector3.Maximize(max, boundingInfo.maximum);
                  }
                }
              });

              const center = Vector3.Center(min, max);
              const radius = Vector3.Distance(min, max) / 2;
              camera.setTarget(center);
              const distance = radius * 2.5;
              camera.radius = distance;
              camera.lowerRadiusLimit = radius * 1.5;
              camera.upperRadiusLimit = radius * 4;
            }
          } catch (glbError) {
            console.error('Failed to load both GLTF and GLB:', glbError);
            setError('Failed to load 3D model');
            setIsLoading(false);
            return; // Don't start render loop if model failed to load
          }
        }

        if (cancelled) {
          scene.dispose();
          engine.dispose();
          return;
        }

        // Setup rendering pipeline for better quality
        const pipeline = new DefaultRenderingPipeline('defaultPipeline', true, scene, [camera]);
        pipeline.samples = 8; // Increased for better quality
        pipeline.fxaaEnabled = true;
        pipeline.bloomEnabled = true;
        pipeline.bloomThreshold = 0.8;
        pipeline.bloomWeight = 0.3;
        pipeline.bloomKernel = 64;
        pipeline.bloomScale = 0.5;

        // Enable high quality rendering
        scene.imageProcessingConfiguration.exposure = 1.2;
        scene.imageProcessingConfiguration.contrast = 1.1;
        scene.imageProcessingConfiguration.toneMappingEnabled = true;

        // Start render loop with proper error handling
        if (!cancelled && engine && scene && !engine.isDisposed && !scene.isDisposed) {
          const renderCallback = () => {
            try {
              if (scene && !scene.isDisposed) {
                scene.render();
              }
            } catch (renderError) {
              console.error('Render loop error:', renderError);
              // Stop render loop on error
              if (engine && !engine.isDisposed) {
                engine.stopRenderLoop();
              }
            }
          };

          engine.runRenderLoop(renderCallback);
        } else {
          console.error('Engine or scene not properly initialized');
          setError('Failed to initialize 3D engine');
          return;
        }

        // Handle resize
        const handleResize = () => {
          engine.resize();
        };
        window.addEventListener('resize', handleResize);

        return () => {
          window.removeEventListener('resize', handleResize);
        };
      } catch (error) {
        console.error('Failed to load 3D preview:', error);
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        setError(`Failed to load 3D model: ${errorMessage}`);
        setIsLoading(false);
      }
    };

    init3DPreview();

    return () => {
      cancelled = true;
      if (sceneRef.current) {
        sceneRef.current.dispose();
        sceneRef.current = null;
      }
      if (engineRef.current) {
        engineRef.current.stopRenderLoop();
        engineRef.current.dispose();
        engineRef.current = null;
      }
    };
  }, [modelId]);

  return (
    <div className="w-64 h-48 relative">
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-muted rounded border z-10">
          <div className="text-sm text-muted-foreground text-center p-2">Loading 3D model...</div>
        </div>
      )}
      {error && (
        <div className="absolute inset-0 flex items-center justify-center bg-muted rounded border z-10">
          <div className="text-sm text-muted-foreground text-center p-2">{error}</div>
        </div>
      )}
      <canvas
        ref={canvasRef}
        className="w-full h-full rounded border"
        style={{
          background: 'linear-gradient(135deg, #f5f5f5 0%, #e8e8e8 100%)',
          visibility: isLoading || error ? 'hidden' : 'visible',
        }}
        width={640}
        height={480}
      />
      <div className="absolute bottom-2 left-2 text-xs text-muted-foreground bg-background/90 px-2 py-1 rounded backdrop-blur-sm">
        {modelName}
      </div>
    </div>
  );
}

interface ModelSetting {
  id: string;
  model_id: string;
  model_name: string;
  category: string;
  is_enabled: boolean;
  is_trashed?: boolean;
  base_price?: number;
  currency?: string;
  updated_at: string;
}

export default function ModelsPage() {
  const [models, setModels] = React.useState<ModelSetting[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [searchTerm, setSearchTerm] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState<string | null>(null);
  const [viewMode, setViewMode] = React.useState<'table' | 'cards'>('table');
  const [currentPage, setCurrentPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(25);
  const supabase = createClient();
  const [showAdd, setShowAdd] = React.useState(false);
  const [addForm, setAddForm] = React.useState({
    model_id: '',
    model_name: '',
    category: '',
    base_price: 29.99,
    currency: 'USD',
    is_enabled: true,
  });
  const [showEdit, setShowEdit] = React.useState(false);
  const [editForm, setEditForm] = React.useState<{
    id: string;
    model_id: string;
    model_name: string;
    category: string;
    base_price: number;
    currency: string;
    is_enabled: boolean;
  } | null>(null);
  const [isReuploadingModel, setIsReuploadingModel] = React.useState(false);
  const [showTrashed, setShowTrashed] = React.useState(false);

  React.useEffect(() => {
    fetchModels();
  }, []);

  React.useEffect(() => {
    fetchModels();
  }, [showTrashed]);

  const fetchModels = async () => {
    setLoading(true);
    setError(null);

    try {
      const allModels: ModelSetting[] = [];
      const batchSize = 1000;
      let from = 0;

      // Fetch models in batches due to Supabase's 1000 row limit
      while (true) {
        let query = supabase
          .from('model_settings')
          .select('*')
          .order('category', { ascending: true });
        query = query.range(from, from + batchSize - 1);

        // Apply trash filter in the query
        if (showTrashed) {
          query = query.eq('is_trashed', true);
        } else {
          query = query.eq('is_trashed', false);
        }

        const { data, error } = await query;

        if (error) throw error;

        if (!data || data.length === 0) break;

        allModels.push(...data);
        from += batchSize;

        // Safety check to prevent infinite loops
        if (data.length < batchSize) break;
      }

      setModels(allModels);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch models');
    } finally {
      setLoading(false);
    }
  };

  const createModel = async () => {
    try {
      const res = await fetch('/api/admin/models', {
        method: 'POST',
        body: JSON.stringify(addForm),
        headers: { 'Content-Type': 'application/json' },
      });

      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to add model');

      setSuccess('Model added');
      setShowAdd(false);
      setAddForm({ model_id: '', model_name: '', category: '', is_enabled: true });
      fetchModels();
    } catch (err: any) {
      setError(err.message || 'Failed to add model');
    }
  };

  const ensureBucket = async () => {
    try {
      const res = await fetch('/api/admin/storage', { method: 'POST' });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to ensure bucket');
      return true;
    } catch (e) {
      setError((e as Error).message);
      return false;
    }
  };

  const handleDropFile = async (file?: File) => {
    if (!file) return;
    setLoading(true);
    try {
      // Create bucket first
      const created = await ensureBucket();
      if (!created) return;

      // Upload file
      const extMatch = file.name.match(/\.(gltf|glb)$/i);
      const ext = extMatch ? extMatch[0] : '';
      const modelIdSanitized = file.name
        .replace(/\.(glb|gltf)$/i, '')
        .replace(/[^a-z0-9_-]/gi, '_')
        .toLowerCase();
      const path = `models/${modelIdSanitized}${ext}`;
      const client = createClient();
      const { data: uploadData, error: uploadError } = await client.storage
        .from('models')
        .upload(path, file);
      if (uploadError) throw uploadError;

      // get public url
      const { data: publicUrlData } = client.storage.from('models').getPublicUrl(path);
      const publicUrl = publicUrlData?.publicUrl;

      // Create model record
      const modelId = modelIdSanitized;
      const res = await fetch('/api/admin/models', {
        method: 'POST',
        body: JSON.stringify({
          model_id: modelId,
          model_name: addForm.model_name || file.name,
          category: addForm.category || 'garment',
          is_enabled: addForm.is_enabled ?? true,
          model_url: publicUrl,
        }),
        headers: { 'Content-Type': 'application/json' },
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to create model');

      // Optionally store public url somewhere (not required, but can be useful)
      setSuccess('Model uploaded successfully');
      fetchModels();
    } catch (err: any) {
      setError(err.message || 'File upload failed');
    } finally {
      setLoading(false);
      setTimeout(() => setSuccess(null), 3000);
    }
  };

  const trashModel = async (id: string) => {
    if (!confirm('Send this model to trash?')) return;
    try {
      const res = await fetch(`/api/admin/models?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to trash model');
      setSuccess('Model moved to trash');
      fetchModels();
    } catch (err: any) {
      setError(err.message || 'Failed to trash model');
    }
  };

  const updateModel = async () => {
    if (!editForm) return;
    try {
      const res = await fetch('/api/admin/models', {
        method: 'PATCH',
        body: JSON.stringify({
          id: editForm.id,
          model_name: editForm.model_name,
          category: editForm.category,
          base_price: editForm.base_price,
          currency: editForm.currency,
          is_enabled: editForm.is_enabled,
        }),
        headers: { 'Content-Type': 'application/json' },
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to update model');
      setSuccess('Model updated successfully');
      setShowEdit(false);
      setEditForm(null);
      fetchModels();
    } catch (err: any) {
      setError(err.message || 'Failed to update model');
    }
  };

  // Reupload model file to fix glitchy models
  const handleReuploadModel = async (file?: File) => {
    if (!file || !editForm) return;
    
    setIsReuploadingModel(true);
    try {
      // Validate file type
      const extMatch = file.name.match(/\.(gltf|glb)$/i);
      if (!extMatch) {
        throw new Error('Please upload a .glb or .gltf file');
      }

      // Ensure bucket exists
      const created = await ensureBucket();
      if (!created) {
        throw new Error('Could not access storage');
      }

      const ext = extMatch[0].toLowerCase();
      const modelId = editForm.model_id;
      const path = `models/${modelId}${ext}`;

      // Delete old file first (both extensions)
      try {
        await supabase.storage.from('models').remove([`models/${modelId}.glb`]);
        await supabase.storage.from('models').remove([`models/${modelId}.gltf`]);
      } catch (e) {
        // Ignore delete errors - file might not exist
      }

      // Upload new file
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('models')
        .upload(path, file, { upsert: true });

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: publicUrlData } = supabase.storage.from('models').getPublicUrl(path);
      const publicUrl = publicUrlData?.publicUrl;

      // Update model record with new URL
      const res = await fetch('/api/admin/models', {
        method: 'PATCH',
        body: JSON.stringify({
          id: editForm.id,
          model_url: publicUrl,
        }),
        headers: { 'Content-Type': 'application/json' },
      });

      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to update model');

      setSuccess('Model file replaced successfully! The new file should now display correctly.');
      fetchModels();
    } catch (err: any) {
      setError(err.message || 'Failed to reupload model');
    } finally {
      setIsReuploadingModel(false);
    }
  };

  const restoreModel = async (id: string) => {
    try {
      const res = await fetch('/api/admin/models', {
        method: 'PATCH',
        body: JSON.stringify({ id, is_trashed: false, is_enabled: true }),
        headers: { 'Content-Type': 'application/json' },
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to restore model');
      setSuccess('Model restored');
      fetchModels();
    } catch (err: any) {
      setError(err.message || 'Failed to restore model');
    }
  };

  const permanentlyDeleteModel = async (id: string) => {
    if (!confirm('Permanently delete this model? This cannot be undone.')) return;
    try {
      const res = await fetch(`/api/admin/models?id=${encodeURIComponent(id)}&permanent=true`, {
        method: 'DELETE',
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to delete model');
      setSuccess('Model permanently deleted');
      fetchModels();
    } catch (err: any) {
      setError(err.message || 'Failed to delete model');
    }
  };

  const toggleModelStatus = async (modelId: string, isEnabled: boolean) => {
    try {
      const res = await fetch('/api/admin/models', {
        method: 'PATCH',
        body: JSON.stringify({ id: modelId, is_enabled: isEnabled }),
        headers: { 'Content-Type': 'application/json' },
      });

      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to update model');

      setModels(
        models.map((model) => (model.id === modelId ? { ...model, is_enabled: isEnabled } : model)),
      );
      setSuccess(`Model ${isEnabled ? 'enabled' : 'disabled'} successfully`);
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update model status');
    }
  };

  const filteredModels = models.filter(
    (model) =>
      model.model_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      model.category.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  // Pagination logic
  const totalItems = filteredModels.length;
  const totalPages = Math.ceil(totalItems / pageSize);
  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = startIndex + pageSize;
  const paginatedModels = filteredModels.slice(startIndex, endIndex);

  // Reset to first page when search changes
  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const handlePageSizeChange = (newPageSize: number) => {
    setPageSize(newPageSize);
    setCurrentPage(1); // Reset to first page when page size changes
  };

  const stats = React.useMemo(() => {
    const total = models.length;
    const enabled = models.filter((m) => m.is_enabled).length;
    const categories = [...new Set(models.map((m) => m.category))].length;

    return { total, enabled, categories };
  }, [models]);

  return (
    <TooltipProvider>
      <div className="space-y-6">
        <div className="space-y-2">
          <h2 className="text-3xl font-bold tracking-tight">Models</h2>
          <p className="text-muted-foreground">
            Manage and configure 3D garment models in your system
          </p>
        </div>

        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {success && (
          <Alert>
            <AlertDescription>{success}</AlertDescription>
          </Alert>
        )}

        {/* Stats Cards */}
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <Card className="transition-all hover:shadow-md">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Models</CardTitle>
              <Package className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.total}</div>
              <p className="text-xs text-muted-foreground">{stats.enabled} enabled</p>
            </CardContent>
          </Card>

          <Card className="transition-all hover:shadow-md">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Categories</CardTitle>
              <Shirt className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.categories}</div>
              <p className="text-xs text-muted-foreground">Model types</p>
            </CardContent>
          </Card>

          <Card className="transition-all hover:shadow-md">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active Models</CardTitle>
              <Eye className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.enabled}</div>
              <p className="text-xs text-muted-foreground">Currently enabled</p>
            </CardContent>
          </Card>
        </div>

        {/* Search and Actions */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="relative max-w-md">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search models..."
              className="pl-8"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="flex gap-2">
            <Button
              onClick={() => setViewMode(viewMode === 'table' ? 'cards' : 'table')}
              variant="outline"
              size="sm"
            >
              {viewMode === 'table' ? (
                <>
                  <Grid3X3 className="h-4 w-4 mr-2" />
                  Cards
                </>
              ) : (
                <>
                  <TableIcon className="h-4 w-4 mr-2" />
                  Table
                </>
              )}
            </Button>
            <Button onClick={fetchModels} variant="outline" size="sm">
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
            <Dialog open={showAdd} onOpenChange={setShowAdd}>
              <DialogTrigger asChild>
                <Button size="sm">
                  <Plus className="h-4 w-4 mr-2" />
                  Add Model
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>Add Model</DialogTitle>
                </DialogHeader>
                <div className="grid gap-2">
                  <Input
                    placeholder="model id (filename)"
                    value={addForm.model_id}
                    onChange={(e) => setAddForm({ ...addForm, model_id: e.target.value })}
                  />
                  <Input
                    placeholder="Model name"
                    value={addForm.model_name}
                    onChange={(e) => setAddForm({ ...addForm, model_name: e.target.value })}
                  />
                  <Input
                    placeholder="Category"
                    value={addForm.category}
                    onChange={(e) => setAddForm({ ...addForm, category: e.target.value })}
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      placeholder="Base Price"
                      type="number"
                      step="0.01"
                      min="0"
                      value={addForm.base_price}
                      onChange={(e) =>
                        setAddForm({ ...addForm, base_price: parseFloat(e.target.value) || 0 })
                      }
                    />
                    <select
                      value={addForm.currency}
                      onChange={(e) => setAddForm({ ...addForm, currency: e.target.value })}
                      className="px-3 py-2 border border-input bg-background rounded-md text-sm"
                    >
                      <option value="USD">USD</option>
                      <option value="EUR">EUR</option>
                      <option value="GBP">GBP</option>
                    </select>
                  </div>
                  <div className="py-2">
                    <input
                      id="model-upload"
                      type="file"
                      accept=".glb,.gltf"
                      onChange={(e) => handleDropFile(e.target.files?.[0])}
                      className="hidden"
                    />
                    <label
                      htmlFor="model-upload"
                      className="cursor-pointer block rounded border border-dashed p-6 text-center"
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.preventDefault();
                        handleDropFile(e.dataTransfer.files?.[0]);
                      }}
                    >
                      Drag & drop your GLB/GLTF file here or click to select
                    </label>
                  </div>
                </div>
                <DialogFooter>
                  <Button onClick={createModel}>Create</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
            <Dialog open={showEdit} onOpenChange={setShowEdit}>
              <DialogContent className="max-w-lg">
                <DialogHeader>
                  <DialogTitle>Edit Model</DialogTitle>
                </DialogHeader>
                {editForm && (
                  <div className="grid gap-4">
                    <div className="grid gap-2">
                      <label className="text-sm font-medium">Model Name</label>
                      <Input
                        placeholder="Model name"
                        value={editForm.model_name}
                        onChange={(e) => setEditForm({ ...editForm, model_name: e.target.value })}
                      />
                    </div>
                    <div className="grid gap-2">
                      <label className="text-sm font-medium">Category</label>
                      <Input
                        placeholder="Category"
                        value={editForm.category}
                        onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
                      />
                    </div>
                    <div className="grid gap-2">
                      <label className="text-sm font-medium">Pricing</label>
                      <div className="grid grid-cols-2 gap-2">
                        <Input
                          placeholder="Base Price"
                          type="number"
                          step="0.01"
                          min="0"
                          value={editForm.base_price}
                          onChange={(e) =>
                            setEditForm({
                              ...editForm,
                              base_price: parseFloat(e.target.value) || 0,
                            })
                          }
                        />
                        <select
                          value={editForm.currency}
                          onChange={(e) => setEditForm({ ...editForm, currency: e.target.value })}
                          className="px-3 py-2 border border-input bg-background rounded-md text-sm"
                        >
                          <option value="USD">USD</option>
                          <option value="EUR">EUR</option>
                          <option value="GBP">GBP</option>
                        </select>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={editForm.is_enabled}
                        onCheckedChange={(checked) =>
                          setEditForm({ ...editForm, is_enabled: checked })
                        }
                      />
                      <label className="text-sm font-medium">Enabled</label>
                    </div>

                    {/* Model File Reupload Section */}
                    <div className="border-t pt-4 mt-2">
                      <div className="grid gap-2">
                        <label className="text-sm font-medium flex items-center gap-2">
                          <RefreshCw className="h-4 w-4" />
                          Replace Model File
                        </label>
                        <p className="text-xs text-muted-foreground">
                          If the 3D model is displaying incorrectly (turning black or glitchy), 
                          you can re-export from CLO3D and upload the new file here.
                        </p>
                        <div className="mt-2">
                          <input
                            id={`model-reupload-${editForm.id}`}
                            type="file"
                            accept=".glb,.gltf"
                            onChange={(e) => handleReuploadModel(e.target.files?.[0])}
                            className="hidden"
                            disabled={isReuploadingModel}
                          />
                          <label
                            htmlFor={`model-reupload-${editForm.id}`}
                            className={`cursor-pointer block rounded border-2 border-dashed p-4 text-center transition-colors ${
                              isReuploadingModel 
                                ? 'bg-muted border-muted-foreground/20 cursor-not-allowed' 
                                : 'hover:border-primary hover:bg-muted/50'
                            }`}
                            onDragOver={(e) => { e.preventDefault(); }}
                            onDrop={(e) => {
                              e.preventDefault();
                              if (!isReuploadingModel) {
                                handleReuploadModel(e.dataTransfer.files?.[0]);
                              }
                            }}
                          >
                            {isReuploadingModel ? (
                              <span className="flex items-center justify-center gap-2">
                                <RefreshCw className="h-4 w-4 animate-spin" />
                                Uploading new model...
                              </span>
                            ) : (
                              <span className="text-sm">
                                📁 Drag & drop new GLB/GLTF file here or click to select
                              </span>
                            )}
                          </label>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
                <DialogFooter>
                  <Button variant="outline" onClick={() => setShowEdit(false)}>
                    Cancel
                  </Button>
                  <Button onClick={updateModel}>Save Changes</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
            <Button
              size="sm"
              variant={showTrashed ? 'default' : 'outline'}
              onClick={() => setShowTrashed(!showTrashed)}
            >
              <Trash2 className="h-4 w-4 mr-2" />
              {showTrashed ? 'Hide Trash' : 'View Trash'}
            </Button>
            {showTrashed && (
              <Button
                size="sm"
                variant="destructive"
                onClick={async () => {
                  if (!confirm('Are you sure you want to restore all trashed models?')) return;
                  try {
                    const res = await fetch('/api/admin/models/clear-trash', { method: 'POST' });
                    const json = await res.json();
                    if (!res.ok) throw new Error(json.error || 'Failed');
                    setSuccess('All trashed models restored');
                    fetchModels();
                  } catch (err: any) {
                    setError(err.message || 'Failed to restore models');
                  }
                }}
              >
                Restore All Trashed
              </Button>
            )}
          </div>
        </div>

        {/* Models Display */}
        {loading ? (
          viewMode === 'table' ? (
            <div className="border rounded-lg">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Model Name</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Last Updated</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {[...Array(6)].map((_, i) => (
                    <TableRow key={i}>
                      <TableCell>
                        <div className="h-4 bg-muted rounded w-32 animate-pulse"></div>
                      </TableCell>
                      <TableCell>
                        <div className="h-4 bg-muted rounded w-24 animate-pulse"></div>
                      </TableCell>
                      <TableCell>
                        <div className="h-4 bg-muted rounded w-16 animate-pulse"></div>
                      </TableCell>
                      <TableCell>
                        <div className="h-4 bg-muted rounded w-20 animate-pulse"></div>
                      </TableCell>
                      <TableCell>
                        <div className="h-8 bg-muted rounded w-12 animate-pulse"></div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {[...Array(6)].map((_, i) => (
                <Card key={i} className="animate-pulse">
                  <CardHeader>
                    <div className="h-4 bg-muted rounded w-3/4"></div>
                    <div className="h-3 bg-muted rounded w-1/2"></div>
                  </CardHeader>
                  <CardContent>
                    <div className="h-8 bg-muted rounded w-full mb-2"></div>
                    <div className="h-3 bg-muted rounded w-2/3"></div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )
        ) : viewMode === 'table' ? (
          <div className="border rounded-lg">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Model Name</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Last Updated</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedModels.map((model) => (
                  <TableRow key={model.id}>
                    <TableCell className="font-medium">
                      <Tooltip delayDuration={300}>
                        <TooltipTrigger asChild>
                          <button className="text-left hover:text-primary transition-colors underline decoration-dotted underline-offset-2 flex items-center gap-1">
                            {model.model_name}
                            <Eye className="h-3 w-3 opacity-50" />
                          </button>
                        </TooltipTrigger>
                        <TooltipContent className="w-auto p-0" side="bottom" align="center">
                          <ModelPreview modelId={model.model_id} modelName={model.model_name} />
                        </TooltipContent>
                      </Tooltip>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{model.category}</Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant={model.is_enabled ? 'default' : 'secondary'}>
                        {model.is_enabled ? 'Enabled' : 'Disabled'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {new Date(model.updated_at).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={model.is_enabled}
                          onCheckedChange={(checked) => toggleModelStatus(model.id, checked)}
                        />
                        {!model.is_trashed ? (
                          <>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  size="icon"
                                  variant="ghost"
                                  onClick={() => {
                                    setEditForm({
                                      id: model.id,
                                      model_id: model.model_id,
                                      model_name: model.model_name,
                                      category: model.category,
                                      base_price: model.base_price || 29.99,
                                      currency: model.currency || 'USD',
                                      is_enabled: model.is_enabled,
                                    });
                                    setShowEdit(true);
                                  }}
                                >
                                  <Edit3 className="h-4 w-4" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>Edit Model</TooltipContent>
                            </Tooltip>
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() => trashModel(model.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </>
                        ) : (
                          <>
                            <Button
                              size="icon"
                              variant="ghost"
                              onClick={() => restoreModel(model.id)}
                            >
                              <Edit3 className="h-4 w-4" />
                            </Button>
                            <Button
                              size="icon"
                              variant="destructive"
                              onClick={() => permanentlyDeleteModel(model.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {paginatedModels.map((model) => (
              <Card key={model.id} className="transition-all hover:shadow-md">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Tooltip delayDuration={300}>
                        <TooltipTrigger asChild>
                          <CardTitle className="text-lg cursor-pointer hover:text-primary transition-colors underline decoration-dotted underline-offset-2 flex items-center gap-1">
                            {model.model_name}
                            <Eye className="h-3 w-3 opacity-50" />
                          </CardTitle>
                        </TooltipTrigger>
                        <TooltipContent className="w-auto p-0" side="bottom" align="center">
                          <ModelPreview modelId={model.model_id} modelName={model.model_name} />
                        </TooltipContent>
                      </Tooltip>
                    </div>
                    <Badge variant={model.is_enabled ? 'default' : 'secondary'}>
                      {model.is_enabled ? 'Enabled' : 'Disabled'}
                    </Badge>
                    <div className="absolute right-2 top-2 z-10 flex gap-2">
                      {!model.is_trashed ? (
                        <>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <Button
                                size="icon"
                                variant="ghost"
                                onClick={() => {
                                  setEditForm({
                                    id: model.id,
                                    model_id: model.model_id,
                                    model_name: model.model_name,
                                    category: model.category,
                                    base_price: model.base_price || 29.99,
                                    currency: model.currency || 'USD',
                                    is_enabled: model.is_enabled,
                                  });
                                  setShowEdit(true);
                                }}
                              >
                                <Edit3 className="h-4 w-4" />
                              </Button>
                            </TooltipTrigger>
                            <TooltipContent>Edit Model</TooltipContent>
                          </Tooltip>
                          <Button size="icon" variant="ghost" onClick={() => trashModel(model.id)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </>
                      ) : (
                        <>
                          <Button
                            size="icon"
                            variant="ghost"
                            onClick={() => restoreModel(model.id)}
                          >
                            <Edit3 className="h-4 w-4" />
                          </Button>
                          <Button
                            size="icon"
                            variant="destructive"
                            onClick={() => permanentlyDeleteModel(model.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </>
                      )}
                    </div>
                  </div>
                  <CardDescription>Category: {model.category}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-medium">Status</span>
                      <Switch
                        checked={model.is_enabled}
                        onCheckedChange={(checked) => toggleModelStatus(model.id, checked)}
                      />
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Updated: {new Date(model.updated_at).toLocaleDateString()}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {paginatedModels.length === 0 && !loading && (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Package className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No models found</h3>
              <p className="text-muted-foreground text-center mb-4">
                {searchTerm
                  ? 'Try adjusting your search terms'
                  : 'Get started by adding your first model'}
              </p>
              <Button>
                <Plus className="h-4 w-4 mr-2" />
                Add Model
              </Button>
              <Dialog open={showAdd} onOpenChange={setShowAdd}>
                <DialogTrigger asChild>
                  <Button className="hidden" />
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Add Model</DialogTitle>
                  </DialogHeader>
                  <div className="grid gap-2">
                    <Input
                      placeholder="model id (filename)"
                      value={addForm.model_id}
                      onChange={(e) => setAddForm({ ...addForm, model_id: e.target.value })}
                    />
                    <Input
                      placeholder="Model name"
                      value={addForm.model_name}
                      onChange={(e) => setAddForm({ ...addForm, model_name: e.target.value })}
                    />
                    <Input
                      placeholder="Category"
                      value={addForm.category}
                      onChange={(e) => setAddForm({ ...addForm, category: e.target.value })}
                    />
                  </div>
                  <DialogFooter>
                    <Button onClick={createModel}>Create</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </CardContent>
          </Card>
        )}

        {/* Pagination */}
        {!loading && totalItems > 0 && (
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            pageSize={pageSize}
            totalItems={totalItems}
            onPageChange={handlePageChange}
            onPageSizeChange={handlePageSizeChange}
          />
        )}
      </div>
    </TooltipProvider>
  );
}
