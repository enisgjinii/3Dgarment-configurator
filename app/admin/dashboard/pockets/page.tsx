'use client';

import * as React from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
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
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Plus, Edit, Trash2, DollarSign } from 'lucide-react';
import toast from 'react-hot-toast';

interface PocketOption {
  id: string;
  name: string;
  description: string | null;
  price: number;
  is_active: boolean;
}

export default function PocketsManagementPage() {
  const [pockets, setPockets] = React.useState<PocketOption[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [editingPocket, setEditingPocket] = React.useState<PocketOption | null>(null);

  const [formData, setFormData] = React.useState({
    name: '',
    description: '',
    price: 0,
    is_active: true,
  });

  const fetchPockets = async () => {
    try {
      setLoading(true);
      const res = await fetch('/api/admin/pockets');
      const json = await res.json();
      if (json.data) {
        setPockets(json.data);
      }
    } catch (error) {
      console.error('Error fetching pockets:', error);
      toast.error('Failed to load pocket options');
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    fetchPockets();
  }, []);

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      price: 0,
      is_active: true,
    });
    setEditingPocket(null);
  };

  const handleOpenDialog = (pocket?: PocketOption) => {
    if (pocket) {
      setEditingPocket(pocket);
      setFormData({
        name: pocket.name,
        description: pocket.description || '',
        price: pocket.price,
        is_active: pocket.is_active,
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

      const method = editingPocket ? 'PATCH' : 'POST';
      const body = editingPocket ? { id: editingPocket.id, ...formData } : formData;

      const res = await fetch('/api/admin/pockets', {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const json = await res.json();

      if (res.ok) {
        toast.success(
          editingPocket
            ? 'Pocket option updated successfully'
            : 'Pocket option created successfully',
        );
        setDialogOpen(false);
        resetForm();
        fetchPockets();
      } else {
        toast.error(json.error || 'Failed to save pocket option');
      }
    } catch (error) {
      console.error('Error saving pocket:', error);
      toast.error('An error occurred');
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this pocket option?')) return;

    try {
      const res = await fetch(`/api/admin/pockets?id=${id}`, {
        method: 'DELETE',
      });

      if (res.ok) {
        toast.success('Pocket option deleted');
        fetchPockets();
      } else {
        const json = await res.json();
        toast.error(json.error || 'Failed to delete pocket option');
      }
    } catch (error) {
      console.error('Error deleting pocket:', error);
      toast.error('An error occurred');
    }
  };

  const toggleActive = async (pocket: PocketOption) => {
    try {
      const res = await fetch('/api/admin/pockets', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: pocket.id,
          is_active: !pocket.is_active,
        }),
      });

      if (res.ok) {
        toast.success('Status updated');
        fetchPockets();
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
          <h1 className="text-3xl font-bold">Pocket Options Management</h1>
          <p className="text-muted-foreground mt-1">
            Manage pocket options and pricing for garments
          </p>
        </div>
        <Button onClick={() => handleOpenDialog()}>
          <Plus className="h-4 w-4 mr-2" />
          Add Pocket Option
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Pocket Options</CardTitle>
          <CardDescription>
            {pockets.length} pocket option{pockets.length !== 1 ? 's' : ''} available
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pockets.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-muted-foreground">
                    No pocket options found
                  </TableCell>
                </TableRow>
              ) : (
                pockets.map((pocket) => (
                  <TableRow key={pocket.id}>
                    <TableCell className="font-medium">{pocket.name}</TableCell>
                    <TableCell>{pocket.description || '—'}</TableCell>
                    <TableCell>
                      <div className="flex items-center">
                        <DollarSign className="h-4 w-4 mr-1" />
                        {pocket.price.toFixed(2)}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Switch
                        checked={pocket.is_active}
                        onCheckedChange={() => toggleActive(pocket)}
                      />
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleOpenDialog(pocket)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleDelete(pocket.id)}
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
            <DialogTitle>{editingPocket ? 'Edit Pocket Option' : 'Add Pocket Option'}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="name">Name *</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., Single Chest Pocket"
              />
            </div>
            <div>
              <Label htmlFor="description">Description</Label>
              <Input
                id="description"
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Optional description"
              />
            </div>
            <div>
              <Label htmlFor="price">Price ($)</Label>
              <Input
                id="price"
                type="number"
                step="0.01"
                min="0"
                value={formData.price}
                onChange={(e) =>
                  setFormData({ ...formData, price: parseFloat(e.target.value) || 0 })
                }
              />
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
            <Button onClick={handleSubmit}>{editingPocket ? 'Update' : 'Create'}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
