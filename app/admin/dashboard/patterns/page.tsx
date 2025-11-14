'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Badge } from '@/components/ui/badge'
import { Switch } from '@/components/ui/switch'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Palette, Search, Plus, Trash2, Edit, Image as ImageIcon } from 'lucide-react'

interface DesignPattern {
  id: string
  name: string
  category: string
  texture_url: string
  thumbnail_url: string | null
  is_active: boolean
  created_at: string
  updated_at: string
}

const PATTERN_CATEGORIES = [
  'fabric',
  'pattern',
  'texture',
  'custom',
]

export default function PatternsPage() {
  const [patterns, setPatterns] = useState<DesignPattern[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false)
  const [editingPattern, setEditingPattern] = useState<DesignPattern | null>(null)

  const [formData, setFormData] = useState({
    name: '',
    category: 'fabric',
    texture_url: '',
    thumbnail_url: '',
    is_active: true,
  })

  const supabase = createClient()

  useEffect(() => {
    fetchPatterns()
  }, [])

  const fetchPatterns = async () => {
    setLoading(true)
    setError(null)
    
    try {
      const { data, error } = await supabase
        .from('design_patterns')
        .select('*')
        .order('category', { ascending: true })
        .order('name', { ascending: true })

      if (error) throw error
      setPatterns(data || [])
    } catch (err: any) {
      setError(err.message || 'Failed to fetch patterns')
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSuccess(null)

    try {
      if (editingPattern) {
        // Update existing pattern
        const { error } = await supabase
          .from('design_patterns')
          .update({
            ...formData,
            updated_at: new Date().toISOString(),
          })
          .eq('id', editingPattern.id)

        if (error) throw error
        setSuccess('Pattern updated successfully')
      } else {
        // Create new pattern
        const { error } = await supabase
          .from('design_patterns')
          .insert([formData])

        if (error) throw error
        setSuccess('Pattern created successfully')
      }

      fetchPatterns()
      resetForm()
      setIsAddDialogOpen(false)
      setEditingPattern(null)
      setTimeout(() => setSuccess(null), 3000)
    } catch (err: any) {
      setError(err.message || 'Failed to save pattern')
    }
  }

  const deletePattern = async (id: string) => {
    if (!confirm('Are you sure you want to delete this pattern?')) return

    setError(null)
    setSuccess(null)

    try {
      const { error } = await supabase
        .from('design_patterns')
        .delete()
        .eq('id', id)

      if (error) throw error

      setPatterns(patterns.filter(pattern => pattern.id !== id))
      setSuccess('Pattern deleted successfully')
      setTimeout(() => setSuccess(null), 3000)
    } catch (err: any) {
      setError(err.message || 'Failed to delete pattern')
    }
  }

  const togglePattern = async (patternId: string, currentState: boolean) => {
    setError(null)

    try {
      const { error } = await supabase
        .from('design_patterns')
        .update({ 
          is_active: !currentState,
          updated_at: new Date().toISOString()
        })
        .eq('id', patternId)

      if (error) throw error

      setPatterns(patterns.map(pattern => 
        pattern.id === patternId 
          ? { ...pattern, is_active: !currentState }
          : pattern
      ))

      setSuccess('Pattern status updated')
      setTimeout(() => setSuccess(null), 3000)
    } catch (err: any) {
      setError(err.message || 'Failed to update pattern')
    }
  }

  const resetForm = () => {
    setFormData({
      name: '',
      category: 'fabric',
      texture_url: '',
      thumbnail_url: '',
      is_active: true,
    })
  }

  const openEditDialog = (pattern: DesignPattern) => {
    setEditingPattern(pattern)
    setFormData({
      name: pattern.name,
      category: pattern.category,
      texture_url: pattern.texture_url,
      thumbnail_url: pattern.thumbnail_url || '',
      is_active: pattern.is_active,
    })
    setIsAddDialogOpen(true)
  }

  const filteredPatterns = patterns.filter(pattern =>
    pattern.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    pattern.category.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const activeCount = patterns.filter(p => p.is_active).length
  const inactiveCount = patterns.filter(p => !p.is_active).length

  return (
    <div className="min-h-screen bg-gray-50 lg:pl-64">
      <main className="py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="mb-8">
            <h2 className="text-3xl font-bold text-gray-900">Design Patterns</h2>
            <p className="mt-2 text-gray-600">
              Manage textures and patterns for garment customization
            </p>
          </div>

          {error && (
            <Alert variant="destructive" className="mb-4">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {success && (
            <Alert className="mb-4">
              <AlertDescription>{success}</AlertDescription>
            </Alert>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Patterns</CardTitle>
                <Palette className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{patterns.length}</div>
                <p className="text-xs text-muted-foreground">
                  In database
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Active</CardTitle>
                <Badge variant="default">{activeCount}</Badge>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{activeCount}</div>
                <p className="text-xs text-muted-foreground">
                  Available to users
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Inactive</CardTitle>
                <Badge variant="secondary">{inactiveCount}</Badge>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{inactiveCount}</div>
                <p className="text-xs text-muted-foreground">
                  Hidden patterns
                </p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <CardTitle>Design Patterns</CardTitle>
                  <CardDescription>
                    Add, edit, or remove design patterns
                  </CardDescription>
                </div>
                <Button onClick={() => {
                  resetForm()
                  setEditingPattern(null)
                  setIsAddDialogOpen(true)
                }}>
                  <Plus className="mr-2 h-4 w-4" />
                  Add Pattern
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="mb-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search patterns..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              {loading ? (
                <div className="text-center py-8">
                  <p className="text-muted-foreground">Loading patterns...</p>
                </div>
              ) : filteredPatterns.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-muted-foreground">No patterns found</p>
                </div>
              ) : (
                <div className="border rounded-md">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Preview</TableHead>
                        <TableHead>Name</TableHead>
                        <TableHead>Category</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredPatterns.map((pattern) => (
                        <TableRow key={pattern.id}>
                          <TableCell>
                            {pattern.thumbnail_url ? (
                              <img 
                                src={pattern.thumbnail_url} 
                                alt={pattern.name}
                                className="w-12 h-12 object-cover rounded"
                              />
                            ) : (
                              <div className="w-12 h-12 bg-gray-200 rounded flex items-center justify-center">
                                <ImageIcon className="h-6 w-6 text-gray-400" />
                              </div>
                            )}
                          </TableCell>
                          <TableCell className="font-medium">
                            {pattern.name}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">{pattern.category}</Badge>
                          </TableCell>
                          <TableCell>
                            <Switch
                              checked={pattern.is_active}
                              onCheckedChange={() => togglePattern(pattern.id, pattern.is_active)}
                            />
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-2">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => openEditDialog(pattern)}
                              >
                                <Edit className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => deletePattern(pattern.id)}
                              >
                                <Trash2 className="h-4 w-4 text-red-500" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </main>

      {/* Add/Edit Dialog */}
      <Dialog open={isAddDialogOpen} onOpenChange={(open) => {
        setIsAddDialogOpen(open)
        if (!open) {
          setEditingPattern(null)
          resetForm()
        }
      }}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingPattern ? 'Edit Pattern' : 'Add New Pattern'}
            </DialogTitle>
            <DialogDescription>
              {editingPattern ? 'Update pattern information' : 'Add a new design pattern to the library'}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <Label htmlFor="name">Pattern Name</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g., Navy Stripes"
                required
              />
            </div>

            <div>
              <Label htmlFor="category">Category</Label>
              <Select
                value={formData.category}
                onValueChange={(value) => setFormData({ ...formData, category: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select category" />
                </SelectTrigger>
                <SelectContent>
                  {PATTERN_CATEGORIES.map(cat => (
                    <SelectItem key={cat} value={cat}>
                      {cat.charAt(0).toUpperCase() + cat.slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label htmlFor="texture_url">Texture URL</Label>
              <Input
                id="texture_url"
                value={formData.texture_url}
                onChange={(e) => setFormData({ ...formData, texture_url: e.target.value })}
                placeholder="/textures/pattern.jpg"
                required
              />
            </div>

            <div>
              <Label htmlFor="thumbnail_url">Thumbnail URL (Optional)</Label>
              <Input
                id="thumbnail_url"
                value={formData.thumbnail_url}
                onChange={(e) => setFormData({ ...formData, thumbnail_url: e.target.value })}
                placeholder="/textures/pattern-thumb.jpg"
              />
            </div>

            <div className="flex items-center space-x-2">
              <Switch
                id="is_active"
                checked={formData.is_active}
                onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
              />
              <Label htmlFor="is_active">Active (visible to users)</Label>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => {
                setIsAddDialogOpen(false)
                setEditingPattern(null)
                resetForm()
              }}>
                Cancel
              </Button>
              <Button type="submit">
                {editingPattern ? 'Update' : 'Create'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
