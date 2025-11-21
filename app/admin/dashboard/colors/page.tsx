'use client';

import * as React from 'react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
import { Trash, Plus, RefreshCw, Edit, Search, Filter, DollarSign } from 'lucide-react';
import toast from 'react-hot-toast';

interface DesignColor {
  id: string;
  name: string;
  hex: string;
  category: string | null;
  price: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

const CATEGORIES = ['palette', 'premium', 'seasonal', 'custom'];

export default function ColorsPage() {
  const [colors, setColors] = React.useState<DesignColor[]>([]);
  const [filteredColors, setFilteredColors] = React.useState<DesignColor[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = React.useState(false);
  const [editingColor, setEditingColor] = React.useState<DesignColor | null>(null);
  const [deletingColor, setDeletingColor] = React.useState<DesignColor | null>(null);
  const [searchTerm, setSearchTerm] = React.useState('');
  const [categoryFilter, setCategoryFilter] = React.useState<string>('all');
  const [statusFilter, setStatusFilter] = React.useState<'all' | 'active' | 'inactive'>('all');
  const [selectedColors, setSelectedColors] = React.useState<string[]>([]);

  const [formData, setFormData] = React.useState({
    name: '',
    hex: '#ffffff',
    category: 'palette',
    price: 0,
    is_active: true,
  });

  const supabase = createClient();

  React.useEffect(() => {
    fetchColors();
  }, []);

  // Filter and search
  React.useEffect(() => {
    let result = [...colors];

    if (searchTerm) {
      result = result.filter(
        (c) =>
          c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          c.hex.toLowerCase().includes(searchTerm.toLowerCase()),
      );
    }

    if (categoryFilter !== 'all') {
      result = result.filter((c) => c.category === categoryFilter);
    }

    if (statusFilter === 'active') {
      result = result.filter((c) => c.is_active);
    } else if (statusFilter === 'inactive') {
      result = result.filter((c) => !c.is_active);
    }

    setFilteredColors(result);
  }, [colors, searchTerm, categoryFilter, statusFilter]);

  const resetForm = () => {
    setFormData({
      name: '',
      hex: '#ffffff',
      category: 'palette',
      price: 0,
      is_active: true,
    });
    setEditingColor(null);
  };

  async function fetchColors() {
    setLoading(true);
    const { data, error } = await supabase
      .from('design_colors')
      .select('*')
      .order('created_at', { ascending: false });
    if (!error && data) setColors(data as DesignColor[]);
    setLoading(false);
  }

  const handleOpenDialog = (color?: DesignColor) => {
    if (color) {
      setEditingColor(color);
      setFormData({
        name: color.name,
        hex: color.hex,
        category: color.category || 'palette',
        price: color.price || 0,
        is_active: color.is_active,
      });
    } else {
      resetForm();
    }
    setDialogOpen(true);
  };

  async function handleSubmit() {
    if (!formData.name.trim()) {
      toast.error('Name is required');
      return;
    }

    try {
      if (editingColor) {
        const { error } = await supabase
          .from('design_colors')
          .update(formData)
          .eq('id', editingColor.id);

        if (error) throw error;
        toast.success('Color updated successfully');
      } else {
        const { error } = await supabase.from('design_colors').insert(formData);

        if (error) throw error;
        toast.success('Color created successfully');
      }

      setDialogOpen(false);
      resetForm();
      fetchColors();
      window.dispatchEvent(new Event('colorsChanged'));
    } catch (error) {
      console.error('Error saving color:', error);
      toast.error('Failed to save color');
    }
  }

  const handleDeleteClick = (color: DesignColor) => {
    setDeletingColor(color);
    setDeleteDialogOpen(true);
  };

  async function handleDelete() {
    if (!deletingColor) return;

    try {
      const { error } = await supabase.from('design_colors').delete().eq('id', deletingColor.id);

      if (error) throw error;

      toast.success('Color deleted successfully');
      fetchColors();
      setDeleteDialogOpen(false);
      setDeletingColor(null);
      window.dispatchEvent(new Event('colorsChanged'));
    } catch (error) {
      console.error('Error deleting color:', error);
      toast.error('Failed to delete color');
    }
  }

  const handleBulkDelete = async () => {
    if (selectedColors.length === 0) return;
    if (!confirm(`Delete ${selectedColors.length} color(s)?`)) return;

    try {
      await Promise.all(
        selectedColors.map((id) => supabase.from('design_colors').delete().eq('id', id)),
      );
      toast.success(`Deleted ${selectedColors.length} color(s)`);
      setSelectedColors([]);
      fetchColors();
      window.dispatchEvent(new Event('colorsChanged'));
    } catch (error) {
      console.error('Error bulk deleting:', error);
      toast.error('An error occurred during bulk delete');
    }
  };

  const handleBulkToggleStatus = async (active: boolean) => {
    if (selectedColors.length === 0) return;

    try {
      await Promise.all(
        selectedColors.map((id) =>
          supabase.from('design_colors').update({ is_active: active }).eq('id', id),
        ),
      );
      toast.success(`Updated ${selectedColors.length} color(s)`);
      setSelectedColors([]);
      fetchColors();
      window.dispatchEvent(new Event('colorsChanged'));
    } catch (error) {
      console.error('Error bulk updating:', error);
      toast.error('An error occurred during bulk update');
    }
  };

  async function toggleActive(color: DesignColor) {
    try {
      const { error } = await supabase
        .from('design_colors')
        .update({ is_active: !color.is_active })
        .eq('id', color.id);

      if (error) throw error;

      toast.success('Status updated');
      fetchColors();
      window.dispatchEvent(new Event('colorsChanged'));
    } catch (error) {
      console.error('Error toggling active:', error);
      toast.error('Failed to update status');
    }
  }

  const allSelected = filteredColors.length > 0 && selectedColors.length === filteredColors.length;

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedColors([]);
    } else {
      setSelectedColors(filteredColors.map((c) => c.id));
    }
  };

  const toggleSelectColor = (id: string) => {
    setSelectedColors((prev) =>
      prev.includes(id) ? prev.filter((cId) => cId !== id) : [...prev, id],
    );
  };

  return (
    <div className="p-6 space-y-4">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold">Design Colors</h1>
        <div className="flex gap-2">
          <Button onClick={fetchColors} size="sm" variant="outline">
            <RefreshCw className="w-4 h-4 mr-1" />
            Refresh
          </Button>
          <Button onClick={() => handleOpenDialog()} size="sm">
            <Plus className="w-4 h-4 mr-1" />
            Add Color
          </Button>
        </div>
      </div>

      {/* Search and Filters */}
      <Card className="p-4">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by name or hex..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-8"
            />
          </div>
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="w-[180px]">
              <Filter className="w-4 h-4 mr-2" />
              <SelectValue placeholder="Category" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {CATEGORIES.map((cat) => (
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
      {selectedColors.length > 0 && (
        <Alert>
          <AlertDescription className="flex items-center justify-between">
            <span>{selectedColors.length} color(s) selected</span>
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

      {/* Colors Table */}
      {loading ? (
        <div className="text-center py-8">Loading...</div>
      ) : (
        <Card>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-12">
                  <Checkbox checked={allSelected} onCheckedChange={toggleSelectAll} />
                </TableHead>
                <TableHead className="w-20">Color</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Hex</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-24">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredColors.map((color) => (
                <TableRow key={color.id}>
                  <TableCell>
                    <Checkbox
                      checked={selectedColors.includes(color.id)}
                      onCheckedChange={() => toggleSelectColor(color.id)}
                    />
                  </TableCell>
                  <TableCell>
                    <div
                      className="w-12 h-12 rounded border"
                      style={{ backgroundColor: color.hex }}
                      title={color.hex}
                    />
                  </TableCell>
                  <TableCell className="font-medium">{color.name}</TableCell>
                  <TableCell className="font-mono text-sm">{color.hex}</TableCell>
                  <TableCell>
                    <Badge variant="outline">
                      {color.category?.charAt(0).toUpperCase() + color.category?.slice(1)}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {color.price > 0 ? (
                      <Badge variant="default">+{color.price} AED</Badge>
                    ) : (
                      <span className="text-muted-foreground">No charge</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <Switch checked={color.is_active} onCheckedChange={() => toggleActive(color)} />
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleOpenDialog(color)}
                        title="Edit"
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleDeleteClick(color)}
                        title="Delete"
                      >
                        <Trash className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </Card>
      )}

      {/* Add/Edit Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingColor ? 'Edit Color' : 'Add New Color'}</DialogTitle>
            <DialogDescription>
              {editingColor ? 'Update color information' : 'Add a new color to the design palette'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>Color Name</Label>
              <Input
                placeholder="e.g., Royal Blue"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Hex Code</Label>
                <Input
                  type="text"
                  placeholder="#ffffff"
                  value={formData.hex}
                  onChange={(e) => setFormData({ ...formData, hex: e.target.value })}
                />
              </div>
              <div>
                <Label>Color Picker</Label>
                <Input
                  type="color"
                  value={formData.hex}
                  onChange={(e) => setFormData({ ...formData, hex: e.target.value })}
                  className="h-10 cursor-pointer"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Category</Label>
                <Select
                  value={formData.category}
                  onValueChange={(val) => setFormData({ ...formData, category: val })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map((cat) => (
                      <SelectItem key={cat} value={cat}>
                        {cat.charAt(0).toUpperCase() + cat.slice(1)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Price</Label>
                <div className="relative">
                  <DollarSign className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    type="number"
                    placeholder="0"
                    value={formData.price}
                    onChange={(e) => setFormData({ ...formData, price: Number(e.target.value) })}
                    className="pl-8"
                  />
                </div>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Switch
                checked={formData.is_active}
                onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
              />
              <Label>Active (Visible to customers)</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSubmit}>{editingColor ? 'Update' : 'Create'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Are you sure?</AlertDialogTitle>
            <AlertDialogDescription>
              This will permanently delete &quot;{deletingColor?.name}&quot;. This action cannot be
              undone.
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
