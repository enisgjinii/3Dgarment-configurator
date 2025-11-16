'use client';

import * as React from 'react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Palette, Search, RefreshCw, Image as ImageIcon, Plus, Eye } from 'lucide-react';
import { Pagination } from '@/components/ui/pagination';

interface DesignPattern {
  id: string;
  name: string;
  category: string;
  texture_url: string;
  thumbnail_url: string | null;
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
  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState<string | null>(null);
  const [currentPage, setCurrentPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(25);
  const supabase = createClient();
  const [showAdd, setShowAdd] = React.useState(false);
  const [addForm, setAddForm] = React.useState({
    name: '',
    category: PATTERN_CATEGORIES[0],
    texture_url: '',
    thumbnail_url: '',
    is_active: true,
  });
  const [editing, setEditing] = React.useState<string | null>(null);
  const [editingForm, setEditingForm] = React.useState<any>(null);

  React.useEffect(() => {
    fetchPatterns();
  }, []);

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
      setError(err instanceof Error ? err.message : 'Failed to fetch patterns');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/patterns', {
        method: 'POST',
        body: JSON.stringify(addForm),
        headers: { 'Content-Type': 'application/json' },
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to create pattern');
      setSuccess('Pattern created');
      setShowAdd(false);
      setAddForm({ name: '', category: PATTERN_CATEGORIES[0], texture_url: '', thumbnail_url: '', is_active: true });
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
      setError(err.message || 'Failed to create pattern');
    } finally {
      setLoading(false);
      setTimeout(() => setSuccess(null), 2500);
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
      setSuccess('Pattern updated');
      setEditing(null);
      window.dispatchEvent(new Event('patternsChanged'));
      fetchPatterns();
    } catch (err: any) {
      setError(err.message || 'Failed to update pattern');
    } finally {
      setLoading(false);
      setTimeout(() => setSuccess(null), 2500);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Delete this pattern?')) return;
    try {
      const res = await fetch(`/api/admin/patterns?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to delete');
      setSuccess('Pattern deleted');
      window.dispatchEvent(new Event('patternsChanged'));
      fetchPatterns();
    } catch (err: any) {
      setError(err.message || 'Failed to delete pattern');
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
      setSuccess(`Pattern ${!current ? 'enabled' : 'disabled'}`);
      window.dispatchEvent(new Event('patternsChanged'));
      fetchPatterns();
      setTimeout(() => setSuccess(null), 2500);
    } catch (err: any) {
      setError(err.message || 'Failed to toggle active');
    }
  };

  const filteredPatterns = patterns.filter((pattern) => {
    const matchesSearch =
      pattern.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      pattern.category.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || pattern.category === selectedCategory;
    return matchesSearch && matchesCategory;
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
  }, [searchTerm, selectedCategory]);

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
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-col gap-4 md:flex-row md:items-center">
          <div className="relative max-w-md">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search patterns..."
              className="pl-8"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-3 py-2 border border-input bg-background rounded-md text-sm"
          >
            <option value="all">All Categories</option>
            {PATTERN_CATEGORIES.map((category) => (
              <option key={category} value={category}>
                {category.charAt(0).toUpperCase() + category.slice(1)}
              </option>
            ))}
          </select>
        </div>
          <div className="flex gap-2">
          <Button onClick={fetchPatterns} variant="outline" size="sm">
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <Button size="sm" onClick={() => setShowAdd(!showAdd)}>
            <Plus className="h-4 w-4 mr-2" />
            Add Pattern
          </Button>
        </div>
      </div>
        {showAdd && (
          <Card>
            <CardContent>
              <div className="grid gap-2">
                <Input placeholder="Pattern name" value={addForm.name} onChange={(e) => setAddForm({...addForm, name: e.target.value})} />
                <select value={addForm.category} onChange={(e) => setAddForm({...addForm, category: e.target.value})} className="px-3 py-2 border rounded">
                  {PATTERN_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                </select>
                <Input placeholder="Texture URL" value={addForm.texture_url} onChange={(e) => setAddForm({...addForm, texture_url: e.target.value})} />
                <Input placeholder="Thumbnail URL (optional)" value={addForm.thumbnail_url} onChange={(e) => setAddForm({...addForm, thumbnail_url: e.target.value})} />
                <div className="flex gap-2">
                  <Button onClick={handleCreate}>Create</Button>
                  <Button variant="outline" onClick={() => setShowAdd(false)}>Cancel</Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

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
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {paginatedPatterns.map((pattern) => (
            <Card key={pattern.id} className="transition-all hover:shadow-md">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-lg truncate">{pattern.name}</CardTitle>
                  <Badge variant={pattern.is_active ? 'default' : 'secondary'}>
                    {pattern.is_active ? 'Active' : 'Inactive'}
                  </Badge>
                </div>
                <CardDescription>Category: {pattern.category}</CardDescription>
              </CardHeader>
                  <div className="absolute right-2 top-2 z-10 flex gap-2">
                    <Button size="icon" variant="ghost" onClick={() => { setEditing(pattern.id); setEditingForm(pattern); }}>
                      <Palette className="h-4 w-4" />
                    </Button>
                    <Button size="icon" variant="ghost" onClick={() => toggleActive(pattern.id, pattern.is_active)}>
                      <Eye className="h-4 w-4" />
                    </Button>
                    <Button size="icon" variant="ghost" onClick={() => handleDelete(pattern.id)}>
                      <ImageIcon className="h-4 w-4" />
                    </Button>
                  </div>
              <CardContent>
                <div className="space-y-4">
                  {/* Pattern Preview */}
                  <div className="aspect-square bg-muted rounded-lg flex items-center justify-center">
                    {pattern.thumbnail_url ? (
                      <img
                        src={pattern.thumbnail_url}
                        alt={pattern.name}
                        className="w-full h-full object-cover rounded-lg"
                      />
                    ) : (
                      <ImageIcon className="h-12 w-12 text-muted-foreground" />
                    )}
                  </div>

                  <div className="text-xs text-muted-foreground">
                    Created: {new Date(pattern.created_at).toLocaleDateString()}
                  </div>
                </div>
              </CardContent>
              {editing === pattern.id && editingForm && (
                <div className="p-4 border-t">
                  <div className="grid gap-2">
                    <Input placeholder="Name" value={editingForm.name} onChange={(e) => setEditingForm({...editingForm, name: e.target.value})} />
                    <select value={editingForm.category} onChange={(e) => setEditingForm({...editingForm, category: e.target.value})} className="px-3 py-2 border rounded">
                      {PATTERN_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                    <Input placeholder="Texture URL" value={editingForm.texture_url} onChange={(e) => setEditingForm({...editingForm, texture_url: e.target.value})} />
                    <Input placeholder="Thumbnail URL" value={editingForm.thumbnail_url || ''} onChange={(e) => setEditingForm({...editingForm, thumbnail_url: e.target.value})} />
                    <div className="flex gap-2">
                      <Button size="sm" onClick={() => handleEdit(pattern.id)}>Save</Button>
                      <Button size="sm" variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
                    </div>
                  </div>
                </div>
              )}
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
    </div>
  );
}
