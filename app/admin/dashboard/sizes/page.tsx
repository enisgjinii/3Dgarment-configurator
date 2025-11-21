'use client';

import * as React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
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
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Plus, Edit, Trash2, DollarSign } from 'lucide-react';
import toast from 'react-hot-toast';

interface SizeOption {
  id: string;
  name: string;
  display_order: number;
  price_modifier: number;
  is_active: boolean;
}

export default function SizesManagementPage() {
  const [sizes, setSizes] = React.useState<SizeOption[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingSize, setEditingSize] = React.useState<SizeOption | null>(null);

  const [formData, setFormData] = React.useState({
    name: '',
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

  const resetForm = () => {
    setFormData({
      name: '',
      display_order: 0,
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

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this size option?')) return;

    try {
      const res = await fetch(`/api/admin/sizes?id=${id}`, {
        method: 'DELETE',
      });

      if (res.ok) {
        toast.success('Size option deleted');
        fetchSizes();
      } else {
        const json = await res.json();
        toast.error(json.error || 'Failed to delete size option');
      }
    } catch (error) {
      console.error('Error deleting size:', error);
      toast.error('An error occurred');
    }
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
        <Button onClick={() => handleOpenDialog()}>
          <Plus className="h-4 w-4 mr-2" />
          Add Size Option
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Size Options</CardTitle>
          <CardDescription>
            {sizes.length} size option{sizes.length !== 1 ? 's' : ''} available
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Price Modifier</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sizes.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-muted-foreground">
                    No size options found
                  </TableCell>
                </TableRow>
              ) : (
                sizes.map((size) => (
                  <TableRow key={size.id}>
                    <TableCell>{size.display_order}</TableCell>
                    <TableCell className="font-medium">{size.name}</TableCell>
                    <TableCell>
                      <div className="flex items-center">
                        <DollarSign className="h-4 w-4 mr-1" />
                        {size.price_modifier > 0 ? '+' : ''}
                        {size.price_modifier.toFixed(2)}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Switch checked={size.is_active} onCheckedChange={() => toggleActive(size)} />
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button size="sm" variant="outline" onClick={() => handleOpenDialog(size)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleDelete(size.id)}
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
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingSize ? 'Edit Size Option' : 'Add Size Option'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="name">Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., XL"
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
            </div>
            <div>
              <Label htmlFor="price_modifier">Price Modifier ($)</Label>
              <Input
                id="price_modifier"
                type="number"
                step="0.01"
                value={formData.price_modifier}
                onChange={(e) =>
                  setFormData({ ...formData, price_modifier: parseFloat(e.target.value) || 0 })
                }
              />
              <p className="text-sm text-muted-foreground mt-1">
                Additional cost for this size (can be negative)
              </p>
            </div>
            <div className="flex items-center space-x-2">
              <Switch
                id="is_active"
                checked={formData.is_active}
                onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
              />
              <Label htmlFor="is_active">Active</Label>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleSubmit}>{editingSize ? 'Update' : 'Create'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
