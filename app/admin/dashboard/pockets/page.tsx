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
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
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
import { Plus, Edit, Trash2, DollarSign, Search, Filter, RefreshCw } from 'lucide-react';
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
  const [filteredPockets, setFilteredPockets] = React.useState<PocketOption[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [dialogOpen, setDialogOpen] = React.useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = React.useState(false);
  const [editingPocket, setEditingPocket] = React.useState<PocketOption | null>(null);
  const [deletingPocket, setDeletingPocket] = React.useState<PocketOption | null>(null);
  const [searchTerm, setSearchTerm] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState<'all' | 'active' | 'inactive'>('all');
  const [selectedPockets, setSelectedPockets] = React.useState<string[]>([]);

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

  // Filter and search
  React.useEffect(() => {
    let result = [...pockets];

    // Apply search filter
    if (searchTerm) {
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          p.description?.toLowerCase().includes(searchTerm.toLowerCase()),
      );
    }

    // Apply status filter
    if (statusFilter === 'active') {
      result = result.filter((p) => p.is_active);
    } else if (statusFilter === 'inactive') {
      result = result.filter((p) => !p.is_active);
    }

    setFilteredPockets(result);
  }, [pockets, searchTerm, statusFilter]);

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

  const handleDeleteClick = (pocket: PocketOption) => {
    setDeletingPocket(pocket);
    setDeleteDialogOpen(true);
  };

  const handleDelete = async () => {
    if (!deletingPocket) return;

    try {
      const res = await fetch(`/api/admin/pockets?id=${deletingPocket.id}`, {
        method: 'DELETE',
      });

      if (res.ok) {
        toast.success('Pocket option deleted');
        fetchPockets();
        setDeleteDialogOpen(false);
        setDeletingPocket(null);
      } else {
        const json = await res.json();
        toast.error(json.error || 'Failed to delete pocket option');
      }
    } catch (error) {
      console.error('Error deleting pocket:', error);
      toast.error('An error occurred');
    }
  };

  const handleBulkDelete = async () => {
    if (selectedPockets.length === 0) return;

    if (!confirm(`Delete ${selectedPockets.length} pocket option(s)?`)) return;

    try {
      await Promise.all(
        selectedPockets.map((id) => fetch(`/api/admin/pockets?id=${id}`, { method: 'DELETE' })),
      );
      toast.success(`Deleted ${selectedPockets.length} pocket option(s)`);
      setSelectedPockets([]);
      fetchPockets();
    } catch (error) {
      console.error('Error bulk deleting:', error);
      toast.error('An error occurred during bulk delete');
    }
  };

  const handleBulkToggleStatus = async (active: boolean) => {
    if (selectedPockets.length === 0) return;

    try {
      await Promise.all(
        selectedPockets.map((id) =>
          fetch('/api/admin/pockets', {
            method: 'PATCH',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id, is_active: active }),
          }),
        ),
      );
      toast.success(`Updated ${selectedPockets.length} pocket option(s)`);
      setSelectedPockets([]);
      fetchPockets();
    } catch (error) {
      console.error('Error bulk updating:', error);
      toast.error('An error occurred during bulk update');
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
        <div className="flex gap-2">
          <Button variant="outline" onClick={fetchPockets} size="sm">
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <Button onClick={() => handleOpenDialog()}>
            <Plus className="h-4 w-4 mr-2" />
            Add Pocket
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
                  placeholder="Search pockets by name or description..."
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
      {selectedPockets.length > 0 && (
        <Alert className="mb-4">
          <AlertDescription className="flex items-center justify-between">
            <span className="font-medium">{selectedPockets.length} pocket(s) selected</span>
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
          <CardTitle>Pocket Options</CardTitle>
          <CardDescription>
            {filteredPockets.length} of {pockets.length} pocket option
            {pockets.length !== 1 ? 's' : ''}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[50px]">
                  <Checkbox
                    checked={
                      selectedPockets.length === filteredPockets.length &&
                      filteredPockets.length > 0
                    }
                    onCheckedChange={(checked) => {
                      if (checked) {
                        setSelectedPockets(filteredPockets.map((p) => p.id));
                      } else {
                        setSelectedPockets([]);
                      }
                    }}
                  />
                </TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Description</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredPockets.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                    {searchTerm || statusFilter !== 'all'
                      ? 'No pockets match your filters'
                      : 'No pocket options found. Add your first one!'}
                  </TableCell>
                </TableRow>
              ) : (
                filteredPockets.map((pocket) => (
                  <TableRow key={pocket.id}>
                    <TableCell>
                      <Checkbox
                        checked={selectedPockets.includes(pocket.id)}
                        onCheckedChange={(checked) => {
                          if (checked) {
                            setSelectedPockets([...selectedPockets, pocket.id]);
                          } else {
                            setSelectedPockets(selectedPockets.filter((id) => id !== pocket.id));
                          }
                        }}
                      />
                    </TableCell>
                    <TableCell className="font-medium">{pocket.name}</TableCell>
                    <TableCell className="max-w-xs truncate">{pocket.description || '—'}</TableCell>
                    <TableCell>
                      <Badge variant="secondary" className="flex items-center gap-1 w-fit">
                        <DollarSign className="h-3 w-3" />
                        {pocket.price.toFixed(2)} AED
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={pocket.is_active}
                          onCheckedChange={() => toggleActive(pocket)}
                        />
                        <Badge variant={pocket.is_active ? 'default' : 'secondary'}>
                          {pocket.is_active ? 'Active' : 'Inactive'}
                        </Badge>
                      </div>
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
                          onClick={() => handleDeleteClick(pocket)}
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
            <DialogTitle>
              {editingPocket ? 'Edit Pocket Option' : 'Add New Pocket Option'}
            </DialogTitle>
            <DialogDescription>
              {editingPocket
                ? 'Update the pocket option details'
                : 'Add a new pocket option for customers to choose from'}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <Label htmlFor="name">Pocket Name *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="e.g., Single Chest Pocket, Double Side Pockets"
                />
              </div>
              <div className="col-span-2">
                <Label htmlFor="description">Description</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Describe the pocket style, placement, and features..."
                  rows={3}
                />
              </div>
              <div>
                <Label htmlFor="price">Additional Price (AED) *</Label>
                <div className="relative">
                  <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="price"
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData.price}
                    onChange={(e) =>
                      setFormData({ ...formData, price: parseFloat(e.target.value) || 0 })
                    }
                    className="pl-10"
                    placeholder="0.00"
                  />
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Price added to the base garment price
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
            <Button onClick={handleSubmit}>
              {editingPocket ? 'Update Pocket' : 'Create Pocket'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Pocket Option</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{deletingPocket?.name}"? This action cannot be
              undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel onClick={() => setDeletingPocket(null)}>Cancel</AlertDialogCancel>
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
