'use client';

import * as React from 'react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Checkbox } from '@/components/ui/checkbox';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Palette,
  Search,
  RefreshCw,
  Image as ImageIcon,
  Plus,
  Eye,
  Upload,
  X,
  Loader2,
  Trash,
  Filter,
} from 'lucide-react';
import { generateThumbnail } from '@/lib/image-utils';
import { Pagination } from '@/components/ui/pagination';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import toast from 'react-hot-toast';

interface DesignPattern {
  id: string;
  name: string;
  category: string;
  texture_url: string;
  thumbnail_url: string | null;
  price: number;
  scale: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

const PATTERN_CATEGORIES = ['fabric', 'print', 'embroidery', 'solid', 'gradient', 'pattern'];

export default function PatternsPage() {
  const [patterns, setPatterns] = React.useState<DesignPattern[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [searchTerm, setSearchTerm] = React.useState('');
  const [selectedCategory, setSelectedCategory] = React.useState<string>('all');
  const [statusFilter, setStatusFilter] = React.useState<'all' | 'active' | 'inactive'>('all');
  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState<string | null>(null);
  const [currentPage, setCurrentPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(25);
  const [selectedPatterns, setSelectedPatterns] = React.useState<string[]>([]);
  const [deleteDialogOpen, setDeleteDialogOpen] = React.useState(false);
  const [deletingPattern, setDeletingPattern] = React.useState<DesignPattern | null>(null);
  const supabase = createClient();
  const [showAdd, setShowAdd] = React.useState(false);
  const [addForm, setAddForm] = React.useState({
    name: '',
    category: PATTERN_CATEGORIES[0],
    texture_url: '',
    thumbnail_url: '',
    price: 0,
    scale: 1,
    is_active: true,
  });
  const [textureFile, setTextureFile] = React.useState<File | null>(null);
  const [thumbnailFile, setThumbnailFile] = React.useState<File | null>(null);
  const [uploading, setUploading] = React.useState(false);
  const [editing, setEditing] = React.useState<string | null>(null);
  const [editingForm, setEditingForm] = React.useState<any>(null);

  React.useEffect(() => {
    fetchPatterns();
  }, []);

  const uploadFile = async (file: File, path: string) => {
    const fileExt = file.name.split('.').pop();
    const fileName = `${Math.random().toString(36).substring(2)}_${Date.now()}.${fileExt}`;
    const filePath = `${path}/${fileName}`;

    const { error: uploadError } = await supabase.storage.from('patterns').upload(filePath, file);

    if (uploadError) throw uploadError;

    const { data } = supabase.storage.from('patterns').getPublicUrl(filePath);
    return data.publicUrl;
  };

  const handleCreate = async () => {
    if (!addForm.name) {
      toast.error('Please enter a pattern name');
      return;
    }
    if (!textureFile && !addForm.texture_url) {
      toast.error('Please upload a texture or provide a URL');
      return;
    }

    setLoading(true);
    setUploading(true);
    try {
      let textureUrl = addForm.texture_url;
      let thumbnailUrl = addForm.thumbnail_url;

      if (textureFile) {
        textureUrl = await uploadFile(textureFile, 'textures');
      }

      if (thumbnailFile) {
        thumbnailUrl = await uploadFile(thumbnailFile, 'thumbnails');
      } else if (textureFile) {
        // Auto-generate thumbnail if not provided
        try {
          const generatedThumb = await generateThumbnail(textureFile);
          thumbnailUrl = await uploadFile(generatedThumb, 'thumbnails');
        } catch (e) {
          console.error('Thumbnail generation failed', e);
          // Fallback will use texture_url in UI
        }
      }

      const payload = {
        ...addForm,
        texture_url: textureUrl,
        thumbnail_url: thumbnailUrl,
      };

      const res = await fetch('/api/admin/patterns', {
        method: 'POST',
        body: JSON.stringify(payload),
        headers: { 'Content-Type': 'application/json' },
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to create pattern');

      toast.success('Pattern created successfully');
      setShowAdd(false);
      setAddForm({
        name: '',
        category: PATTERN_CATEGORIES[0],
        texture_url: '',
        thumbnail_url: '',
        price: 0,
        scale: 1,
        is_active: true,
      });
      setTextureFile(null);
      setThumbnailFile(null);

      window.dispatchEvent(new Event('patternsChanged'));
      try {
        if (typeof BroadcastChannel !== 'undefined') {
          const bc = new BroadcastChannel('patterns-updates');
          bc.postMessage({ event: 'patternsChanged' });
          bc.close();
        }
      } catch (e) {
        // ignore
      }
      fetchPatterns();
    } catch (err: any) {
      console.error(err);
      toast.error(err.message || 'Failed to create pattern');
      setError(err.message || 'Failed to create pattern');
    } finally {
      setLoading(false);
      setUploading(false);
    }
  };

  const fetchPatterns = async () => {
    setLoading(true);
    setError(null);

    try {
      const { data, error } = await supabase
        .from('design_patterns')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setPatterns(data || []);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to fetch patterns');
      setError(err instanceof Error ? err.message : 'Failed to fetch patterns');
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = async (id: string) => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/patterns', {
        method: 'PATCH',
        body: JSON.stringify({ id, ...editingForm }),
        headers: { 'Content-Type': 'application/json' },
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to update');
      toast.success('Pattern updated successfully');
      setEditing(null);
      window.dispatchEvent(new Event('patternsChanged'));
      fetchPatterns();
    } catch (err: any) {
      toast.error(err.message || 'Failed to update pattern');
      setError(err.message || 'Failed to update pattern');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteClick = (pattern: DesignPattern) => {
    setDeletingPattern(pattern);
    setDeleteDialogOpen(true);
  };

  const handleDelete = async () => {
    if (!deletingPattern) return;

    try {
      const res = await fetch(`/api/admin/patterns?id=${encodeURIComponent(deletingPattern.id)}`, {
        method: 'DELETE',
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to delete');
      toast.success('Pattern deleted successfully');
      window.dispatchEvent(new Event('patternsChanged'));
      setDeleteDialogOpen(false);
      setDeletingPattern(null);
      fetchPatterns();
    } catch (err: any) {
      toast.error(err.message || 'Failed to delete pattern');
      setError(err.message || 'Failed to delete pattern');
    }
  };

  const handleBulkDelete = async () => {
    if (selectedPatterns.length === 0) return;
    if (!confirm(`Delete ${selectedPatterns.length} pattern(s)?`)) return;

    try {
      await Promise.all(
        selectedPatterns.map((id) =>
          fetch(`/api/admin/patterns?id=${encodeURIComponent(id)}`, { method: 'DELETE' }),
        ),
      );
      toast.success(`Deleted ${selectedPatterns.length} pattern(s)`);
      setSelectedPatterns([]);
      window.dispatchEvent(new Event('patternsChanged'));
      fetchPatterns();
    } catch (err: any) {
      toast.error('An error occurred during bulk delete');
      setError('An error occurred during bulk delete');
    }
  };

  const handleBulkToggleStatus = async (active: boolean) => {
    if (selectedPatterns.length === 0) return;

    try {
      await Promise.all(
        selectedPatterns.map((id) =>
          fetch('/api/admin/patterns', {
            method: 'PATCH',
            body: JSON.stringify({ id, is_active: active }),
            headers: { 'Content-Type': 'application/json' },
          }),
        ),
      );
      toast.success(`Updated ${selectedPatterns.length} pattern(s)`);
      setSelectedPatterns([]);
      window.dispatchEvent(new Event('patternsChanged'));
      fetchPatterns();
    } catch (err: any) {
      toast.error('An error occurred during bulk update');
      setError('An error occurred during bulk update');
    }
  };

  const toggleActive = async (patternId: string, current: boolean) => {
    try {
      const res = await fetch('/api/admin/patterns', {
        method: 'PATCH',
        body: JSON.stringify({ id: patternId, is_active: !current }),
        headers: { 'Content-Type': 'application/json' },
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to update status');
      toast.success(`Pattern ${!current ? 'enabled' : 'disabled'}`);
      window.dispatchEvent(new Event('patternsChanged'));
      fetchPatterns();
    } catch (err: any) {
      toast.error(err.message || 'Failed to toggle active');
      setError(err.message || 'Failed to toggle active');
    }
  };

  const filteredPatterns = patterns.filter((pattern) => {
    const matchesSearch =
      pattern.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      pattern.category.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || pattern.category === selectedCategory;
    const matchesStatus =
      statusFilter === 'all' ||
      (statusFilter === 'active' && pattern.is_active) ||
      (statusFilter === 'inactive' && !pattern.is_active);
    return matchesSearch && matchesCategory && matchesStatus;
  });

  // Pagination logic
  const totalItems = filteredPatterns.length;
  const totalPages = Math.ceil(totalItems / pageSize);
  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = startIndex + pageSize;
  const paginatedPatterns = filteredPatterns.slice(startIndex, endIndex);

  // Reset to first page when search or category changes
  React.useEffect(() => {
    setCurrentPage(1);
    setSelectedPatterns([]); // Clear selection on filter change
  }, [searchTerm, selectedCategory, statusFilter]);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const handlePageSizeChange = (newPageSize: number) => {
    setPageSize(newPageSize);
    setCurrentPage(1); // Reset to first page when page size changes
  };

  const stats = React.useMemo(() => {
    const total = patterns.length;
    const active = patterns.filter((p) => p.is_active).length;
    const categories = [...new Set(patterns.map((p) => p.category))].length;

    return { total, active, categories };
  }, [patterns]);

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h2 className="text-3xl font-bold tracking-tight">Patterns</h2>
        <p className="text-muted-foreground">
          Manage design patterns and textures for your 3D garments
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
            <CardTitle className="text-sm font-medium">Total Patterns</CardTitle>
            <Palette className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
            <p className="text-xs text-muted-foreground">{stats.active} active</p>
          </CardContent>
        </Card>

        <Card className="transition-all hover:shadow-md">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Categories</CardTitle>
            <ImageIcon className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.categories}</div>
            <p className="text-xs text-muted-foreground">Pattern types</p>
          </CardContent>
        </Card>

        <Card className="transition-all hover:shadow-md">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Patterns</CardTitle>
            <Eye className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.active}</div>
            <p className="text-xs text-muted-foreground">Currently available</p>
          </CardContent>
        </Card>
      </div>

      {/* Filters and Actions */}
      <Card className="p-4">
        <div className="flex flex-col gap-4 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search patterns..."
              className="pl-8"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <Select value={selectedCategory} onValueChange={setSelectedCategory}>
            <SelectTrigger className="w-[180px]">
              <Filter className="w-4 h-4 mr-2" />
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {PATTERN_CATEGORIES.map((cat) => (
                <SelectItem key={cat} value={cat}>
                  {cat.charAt(0).toUpperCase() + cat.slice(1)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={(val: any) => setStatusFilter(val)}>
            <SelectTrigger className="w-[150px]">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="inactive">Inactive</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </Card>

      {/* Bulk Actions */}
      {selectedPatterns.length > 0 && (
        <Alert>
          <AlertDescription className="flex items-center justify-between">
            <span>{selectedPatterns.length} pattern(s) selected</span>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={() => handleBulkToggleStatus(true)}>
                Activate Selected
              </Button>
              <Button size="sm" variant="outline" onClick={() => handleBulkToggleStatus(false)}>
                Deactivate Selected
              </Button>
              <Button size="sm" variant="destructive" onClick={handleBulkDelete}>
                Delete Selected
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      )}

      {/* Actions */}
      <div className="flex gap-2">
        <Button onClick={fetchPatterns} variant="outline" size="sm">
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh
        </Button>
        <Dialog open={showAdd} onOpenChange={setShowAdd}>
          <DialogTrigger asChild>
            <Button size="sm">
              <Plus className="h-4 w-4 mr-2" />
              Add Pattern
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Add New Pattern</DialogTitle>
              <DialogDescription>Upload a pattern image or provide a URL</DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="name">Pattern Name *</Label>
                <Input
                  id="name"
                  placeholder="e.g., Floral Print"
                  value={addForm.name}
                  onChange={(e) => setAddForm({ ...addForm, name: e.target.value })}
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="category">Category *</Label>
                <select
                  id="category"
                  value={addForm.category}
                  onChange={(e) => setAddForm({ ...addForm, category: e.target.value })}
                  className="px-3 py-2 border border-input bg-background rounded-md text-sm"
                >
                  {PATTERN_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c.charAt(0).toUpperCase() + c.slice(1)}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="price">Price ($)</Label>
                <Input
                  id="price"
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="0.00"
                  value={addForm.price}
                  onChange={(e) =>
                    setAddForm({ ...addForm, price: parseFloat(e.target.value) || 0 })
                  }
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="scale">Texture Scale (1 = Normal, 6 = Standard Pattern)</Label>
                <Input
                  id="scale"
                  type="number"
                  step="0.1"
                  min="0.1"
                  placeholder="1.0"
                  value={addForm.scale}
                  onChange={(e) =>
                    setAddForm({ ...addForm, scale: parseFloat(e.target.value) || 1 })
                  }
                />
              </div>

              <div className="grid gap-2">
                <Label htmlFor="texture-upload">Texture Image *</Label>
                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-2">
                    <Input
                      id="texture-upload"
                      type="file"
                      accept="image/*"
                      onChange={(e) => setTextureFile(e.target.files?.[0] || null)}
                      className="flex-1"
                    />
                    {textureFile && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setTextureFile(null)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                  {textureFile && (
                    <div className="text-xs text-muted-foreground">
                      Selected: {textureFile.name}
                    </div>
                  )}
                  <div className="text-xs text-muted-foreground">Or provide URL:</div>
                  <Input
                    placeholder="https://example.com/texture.jpg"
                    value={addForm.texture_url}
                    onChange={(e) => setAddForm({ ...addForm, texture_url: e.target.value })}
                    disabled={!!textureFile}
                  />
                </div>
              </div>

              <div className="grid gap-2">
                <Label htmlFor="thumbnail-upload">Thumbnail (Optional)</Label>
                <div className="flex flex-col gap-2">
                  <div className="flex items-center gap-2">
                    <Input
                      id="thumbnail-upload"
                      type="file"
                      accept="image/*"
                      onChange={(e) => setThumbnailFile(e.target.files?.[0] || null)}
                      className="flex-1"
                    />
                    {thumbnailFile && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setThumbnailFile(null)}
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    )}
                  </div>
                  {thumbnailFile && (
                    <div className="text-xs text-muted-foreground">
                      Selected: {thumbnailFile.name}
                    </div>
                  )}
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowAdd(false)} disabled={uploading}>
                Cancel
              </Button>
              <Button onClick={handleCreate} disabled={uploading}>
                {uploading ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Uploading...
                  </>
                ) : (
                  <>
                    <Upload className="h-4 w-4 mr-2" />
                    Create Pattern
                  </>
                )}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Patterns Grid */}
      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {[...Array(8)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader>
                <div className="h-4 bg-muted rounded w-3/4"></div>
                <div className="h-3 bg-muted rounded w-1/2"></div>
              </CardHeader>
              <CardContent>
                <div className="aspect-square bg-muted rounded mb-2"></div>
                <div className="h-3 bg-muted rounded w-2/3"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : paginatedPatterns.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <ImageIcon className="h-12 w-12 text-muted-foreground mb-4" />
            <p className="text-muted-foreground text-center">
              No patterns found. Create your first pattern to get started.
            </p>
            <Button className="mt-4" onClick={() => setShowAdd(true)}>
              <Plus className="h-4 w-4 mr-2" />
              Add Pattern
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {paginatedPatterns.map((pattern) => (
            <Card
              key={pattern.id}
              className="group relative overflow-hidden transition-all hover:shadow-lg"
            >
              {/* Selection Checkbox */}
              <div className="absolute top-2 right-2 z-10">
                <Checkbox
                  checked={selectedPatterns.includes(pattern.id)}
                  onCheckedChange={(checked) => {
                    if (checked) {
                      setSelectedPatterns([...selectedPatterns, pattern.id]);
                    } else {
                      setSelectedPatterns(selectedPatterns.filter((id) => id !== pattern.id));
                    }
                  }}
                  className="bg-white"
                />
              </div>

              {/* Pattern Preview */}
              <div className="aspect-square bg-muted relative overflow-hidden">
                {pattern.thumbnail_url || pattern.texture_url ? (
                  <img
                    src={pattern.thumbnail_url || pattern.texture_url}
                    alt={pattern.name}
                    crossOrigin="anonymous"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                    onError={(e) => {
                      const target = e.currentTarget;
                      if (pattern.texture_url && target.src !== pattern.texture_url) {
                        target.src = pattern.texture_url;
                      } else {
                        // Final fallback if texture also fails
                        target.src = '/placeholder.svg?height=64&width=64';
                      }
                    }}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center">
                    <ImageIcon className="h-12 w-12 text-muted-foreground" />
                  </div>
                )}

                {/* Overlay Badge */}
                <div className="absolute top-2 left-2">
                  <Badge
                    variant={pattern.is_active ? 'default' : 'secondary'}
                    className="shadow-sm"
                  >
                    {pattern.is_active ? 'Active' : 'Inactive'}
                  </Badge>
                </div>

                {/* Quick Actions */}
                <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={() => toggleActive(pattern.id, pattern.is_active)}
                  >
                    {pattern.is_active ? 'Disable' : 'Enable'}
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => handleDeleteClick(pattern)}
                  >
                    <Trash className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <CardContent className="p-4">
                <h3 className="font-semibold text-base truncate mb-1">{pattern.name}</h3>
                <p className="text-xs text-muted-foreground capitalize mb-2">{pattern.category}</p>
                <p className="text-xs text-muted-foreground">
                  {new Date(pattern.created_at).toLocaleDateString()}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {paginatedPatterns.length === 0 && !loading && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Palette className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No patterns found</h3>
            <p className="text-muted-foreground text-center mb-4">
              {searchTerm || selectedCategory !== 'all'
                ? 'Try adjusting your search or filter criteria'
                : 'Get started by adding your first design pattern'}
            </p>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add Pattern
            </Button>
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

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete &quot;{deletingPattern?.name}&quot;. This action cannot
              be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete}>Delete</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
