'use client';

import * as React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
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
  Plus,
  Edit,
  Trash2,
  DollarSign,
  Search,
  Filter,
  GripVertical,
  RefreshCw,
  ArrowUpDown,
} from 'lucide-react';
import toast from 'react-hot-toast';

interface SizeOption {
  id: string;
  name: string;
  description?: string | null;
  display_order: number;
  price_modifier: number;
  is_active: boolean;
}

export default function SizesManagementPage() {
  const [sizes, setSizes] = React.useState<SizeOption[]>([]);
  const [filteredSizes, setFilteredSizes] = React.useState<SizeOption[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = React.useState(false);
  const [editingSize, setEditingSize] = React.useState<SizeOption | null>(null);
  const [deletingSize, setDeletingSize] = React.useState<SizeOption | null>(null);
  const [searchTerm, setSearchTerm] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState<'all' | 'active' | 'inactive'>('all');
  const [selectedSizes, setSelectedSizes] = React.useState<string[]>([]);
  const [draggedIndex, setDraggedIndex] = React.useState<number | null>(null);

  const [formData, setFormData] = React.useState({
    name: '',
    description: '',
    display_order: 0,
    price_modifier: 0,
    is_active: true,
  });

  const fetchSizes = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/admin/sizes');
      const json = await res.json();
      if (json.data) {
        setSizes(json.data);
      }
    } catch (error) {
      console.error('Error fetching sizes:', error);
      toast.error('Failed to load size options');
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    fetchSizes();
  }, []);

  // Filter and search
  React.useEffect(() => {
    let result = [...sizes].sort((a, b) => a.display_order - b.display_order);

    if (searchTerm) {
      result = result.filter(
        (s) =>
          s.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          s.description?.toLowerCase().includes(searchTerm.toLowerCase()),
      );
    }

    if (statusFilter === 'active') {
      result = result.filter((s) => s.is_active);
    } else if (statusFilter === 'inactive') {
      result = result.filter((s) => !s.is_active);
    }

    setFilteredSizes(result);
  }, [sizes, searchTerm, statusFilter]);

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      display_order: sizes.length,
      price_modifier: 0,
      is_active: true,
    });
    setEditingSize(null);
  };

  const handleOpenDialog = (size?: SizeOption) => {
    if (size) {
      setEditingSize(size);
      setFormData({
        name: size.name,
        description: size.description || '',
        display_order: size.display_order,
        price_modifier: size.price_modifier,
        is_active: size.is_active,
      });
    } else {
      resetForm();
    }
    setDialogOpen(true);
  };

  const handleSubmit = async () => {
    try {
      if (!formData.name.trim()) {
        toast.error('Name is required');
        return;
      }

      const method = editingSize ? 'PATCH' : 'POST';
      const body = editingSize ? { id: editingSize.id, ...formData } : formData;

      const res = await fetch('/api/admin/sizes', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const json = await res.json();

      if (res.ok) {
        toast.success(
          editingSize ? 'Size option updated successfully' : 'Size option created successfully',
        );
        setDialogOpen(false);
        resetForm();
        fetchSizes();
      } else {
        toast.error(json.error || 'Failed to save size option');
      }
    } catch (error) {
      console.error('Error saving size:', error);
      toast.error('An error occurred');
    }
  };

  const handleDeleteClick = (size: SizeOption) => {
    setDeletingSize(size);
    setDeleteDialogOpen(true);
  };

  const handleDelete = async () => {
    if (!deletingSize) return;

    try {
      const res = await fetch(`/api/admin/sizes?id=${deletingSize.id}`, {
        method: 'DELETE',
      });

      if (res.ok) {
        toast.success('Size option deleted');
        fetchSizes();
        setDeleteDialogOpen(false);
        setDeletingSize(null);
      } else {
        const json = await res.json();
        toast.error(json.error || 'Failed to delete size option');
      }
    } catch (error) {
      console.error('Error deleting size:', error);
      toast.error('An error occurred');
    }
  };

  const handleBulkDelete = async () => {
    if (selectedSizes.length === 0) return;
    if (!confirm(`Delete ${selectedSizes.length} size option(s)?`)) return;

    try {
      await Promise.all(
        selectedSizes.map((id) => fetch(`/api/admin/sizes?id=${id}`, { method: 'DELETE' })),
      );
      toast.success(`Deleted ${selectedSizes.length} size option(s)`);
      setSelectedSizes([]);
      fetchSizes();
    } catch (error) {
      console.error('Error bulk deleting:', error);
      toast.error('An error occurred during bulk delete');
    }
  };

  const handleBulkToggleStatus = async (active: boolean) => {
    if (selectedSizes.length === 0) return;

    try {
      await Promise.all(
        selectedSizes.map((id) =>
          fetch('/api/admin/sizes', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id, is_active: active }),
          }),
        ),
      );
      toast.success(`Updated ${selectedSizes.length} size option(s)`);
      setSelectedSizes([]);
      fetchSizes();
    } catch (error) {
      console.error('Error bulk updating:', error);
      toast.error('An error occurred during bulk update');
    }
  };

  const handleDragStart = (index: number) => {
    setDraggedIndex(index);
  };

  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
  };

  const handleDrop = async (e: React.DragEvent, dropIndex: number) => {
    e.preventDefault();
    if (draggedIndex === null || draggedIndex === dropIndex) {
      setDraggedIndex(null);
      return;
    }

    const reorderedSizes = [...filteredSizes];
    const [draggedItem] = reorderedSizes.splice(draggedIndex, 1);
    reorderedSizes.splice(dropIndex, 0, draggedItem);

    const updates = reorderedSizes.map((size, index) => ({
      id: size.id,
      display_order: index,
    }));

    try {
      await Promise.all(
        updates.map((update) =>
          fetch('/api/admin/sizes', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(update),
          }),
        ),
      );
      toast.success('Size order updated');
      fetchSizes();
    } catch (error) {
      console.error('Error reordering sizes:', error);
      toast.error('Failed to update order');
    }

    setDraggedIndex(null);
  };

  const toggleActive = async (size: SizeOption) => {
    try {
      const res = await fetch('/api/admin/sizes', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: size.id,
          is_active: !size.is_active,
        }),
      });

      if (res.ok) {
        toast.success('Status updated');
        fetchSizes();
      } else {
        toast.error('Failed to update status');
      }
    } catch (error) {
      console.error('Error toggling active:', error);
      toast.error('An error occurred');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 px-4">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h1 className="text-3xl font-bold">Size Options Management</h1>
          <p className="text-muted-foreground mt-1">Manage size options and price modifiers</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={fetchSizes} size="sm">
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <Button onClick={() => handleOpenDialog()}>
            <Plus className="h-4 w-4 mr-2" />
            Add Size
          </Button>
        </div>
      </div>

      {/* Search and Filters */}
      <Card className="mb-4">
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search sizes by name..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <Select value={statusFilter} onValueChange={(v: any) => setStatusFilter(v)}>
              <SelectTrigger className="w-[180px]">
                <Filter className="h-4 w-4 mr-2" />
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="active">Active Only</SelectItem>
                <SelectItem value="inactive">Inactive Only</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Bulk Actions */}
      {selectedSizes.length > 0 && (
        <Alert className="mb-4">
          <AlertDescription className="flex items-center justify-between">
            <span className="font-medium">{selectedSizes.length} size(s) selected</span>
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

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            Size Options
            <Badge variant="secondary" className="ml-2">
              <ArrowUpDown className="h-3 w-3 mr-1" />
              Drag to reorder
            </Badge>
          </CardTitle>
          <CardDescription>
            {filteredSizes.length} of {sizes.length} size option{sizes.length !== 1 ? 's' : ''}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[50px]">
                  <Checkbox
                    checked={
                      selectedSizes.length === filteredSizes.length && filteredSizes.length > 0
                    }
                    onCheckedChange={(checked) => {
                      if (checked) {
                        setSelectedSizes(filteredSizes.map((s) => s.id));
                      } else {
                        setSelectedSizes([]);
                      }
                    }}
                  />
                </TableHead>
                <TableHead className="w-[50px]"></TableHead>
                <TableHead>Order</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Price Modifier</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredSizes.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center text-muted-foreground py-8">
                    {searchTerm || statusFilter !== 'all'
                      ? 'No sizes match your filters'
                      : 'No size options found. Add your first one!'}
                  </TableCell>
                </TableRow>
              ) : (
                filteredSizes.map((size, index) => (
                  <TableRow
                    key={size.id}
                    draggable
                    onDragStart={() => handleDragStart(index)}
                    onDragOver={(e) => handleDragOver(e, index)}
                    onDrop={(e) => handleDrop(e, index)}
                    className={draggedIndex === index ? 'opacity-50' : 'cursor-move'}
                  >
                    <TableCell>
                      <Checkbox
                        checked={selectedSizes.includes(size.id)}
                        onCheckedChange={(checked) => {
                          if (checked) {
                            setSelectedSizes([...selectedSizes, size.id]);
                          } else {
                            setSelectedSizes(selectedSizes.filter((id) => id !== size.id));
                          }
                        }}
                      />
                    </TableCell>
                    <TableCell>
                      <GripVertical className="h-4 w-4 text-muted-foreground" />
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline">{size.display_order}</Badge>
                    </TableCell>
                    <TableCell className="font-medium">{size.name}</TableCell>
                    <TableCell className="max-w-xs truncate">{size.description || '—'}</TableCell>
                    <TableCell>
                      <Badge
                        variant={size.price_modifier >= 0 ? 'default' : 'destructive'}
                        className="flex items-center gap-1 w-fit"
                      >
                        {size.price_modifier > 0 ? '+' : ''}
                        <DollarSign className="h-3 w-3" />
                        {size.price_modifier.toFixed(2)} AED
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={size.is_active}
                          onCheckedChange={() => toggleActive(size)}
                        />
                        <Badge variant={size.is_active ? 'default' : 'secondary'}>
                          {size.is_active ? 'Active' : 'Inactive'}
                        </Badge>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button size="sm" variant="outline" onClick={() => handleOpenDialog(size)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleDeleteClick(size)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editingSize ? 'Edit Size Option' : 'Add New Size Option'}</DialogTitle>
            <DialogDescription>
              {editingSize
                ? 'Update the size option details'
                : 'Add a new size option with pricing modifier'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="name">Size Name *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., XS, S, M, L, XL, XXL"
                />
              </div>
              <div>
                <Label htmlFor="display_order">Display Order</Label>
                <Input
                  id="display_order"
                  type="number"
                  min="0"
                  value={formData.display_order}
                  onChange={(e) =>
                    setFormData({ ...formData, display_order: parseInt(e.target.value) || 0 })
                  }
                />
                <p className="text-xs text-muted-foreground mt-1">Lower numbers appear first</p>
              </div>
              <div className="col-span-2">
                <Label htmlFor="description">Description (Optional)</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="e.g., Measurements: Bust 34-36, Waist 28-30"
                  rows={2}
                />
              </div>
              <div>
                <Label htmlFor="price_modifier">Price Modifier (AED)</Label>
                <div className="relative">
                  <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="price_modifier"
                    type="number"
                    step="0.01"
                    value={formData.price_modifier}
                    onChange={(e) =>
                      setFormData({ ...formData, price_modifier: parseFloat(e.target.value) || 0 })
                    }
                    className="pl-10"
                    placeholder="0.00"
                  />
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Extra cost (positive) or discount (negative) for this size
                </p>
              </div>
              <div>
                <Label htmlFor="is_active">Status</Label>
                <div className="flex items-center space-x-3 h-10">
                  <Switch
                    id="is_active"
                    checked={formData.is_active}
                    onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
                  />
                  <span className="text-sm">
                    {formData.is_active ? 'Active (Visible to customers)' : 'Inactive (Hidden)'}
                  </span>
                </div>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSubmit}>{editingSize ? 'Update Size' : 'Create Size'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Size Option</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{deletingSize?.name}"? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setDeletingSize(null)}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
