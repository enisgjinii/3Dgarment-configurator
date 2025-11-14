'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Package, Search, RefreshCw } from 'lucide-react'

interface ModelSetting {
  id: string
  model_id: string
  model_name: string
  category: string
  is_enabled: boolean
  updated_at: string
}

export default function ModelManagementPage() {
  const [models, setModels] = useState<ModelSetting[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const supabase = createClient()

  useEffect(() => {
    fetchModels()
  }, [])

  const fetchModels = async () => {
    setLoading(true)
    setError(null)
    
    try {
      const { data, error } = await supabase
        .from('model_settings')
        .select('*')
        .order('category', { ascending: true })
        .order('model_name', { ascending: true })

      if (error) throw error
      setModels(data || [])
    } catch (err: any) {
      setError(err.message || 'Failed to fetch models')
    } finally {
      setLoading(false)
    }
  }

  const toggleModel = async (modelId: string, currentState: boolean) => {
    setError(null)
    setSuccess(null)

    try {
      const { error } = await supabase
        .from('model_settings')
        .update({ 
          is_enabled: !currentState,
          updated_at: new Date().toISOString()
        })
        .eq('id', modelId)

      if (error) throw error

      setModels(models.map(model => 
        model.id === modelId 
          ? { ...model, is_enabled: !currentState }
          : model
      ))

      setSuccess('Model status updated successfully')
      setTimeout(() => setSuccess(null), 3000)
    } catch (err: any) {
      setError(err.message || 'Failed to update model')
    }
  }

  const syncModelsFromFiles = async () => {
    setLoading(true)
    setError(null)

    try {
      // This would call an API route to sync models from the file system
      const response = await fetch('/api/admin/sync-models', {
        method: 'POST',
      })

      if (!response.ok) throw new Error('Failed to sync models')

      const data = await response.json()
      setSuccess(`Synced ${data.count} models successfully`)
      fetchModels()
    } catch (err: any) {
      setError(err.message || 'Failed to sync models')
    } finally {
      setLoading(false)
    }
  }

  const filteredModels = models.filter(model =>
    model.model_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    model.category.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const enabledCount = models.filter(m => m.is_enabled).length
  const disabledCount = models.filter(m => !m.is_enabled).length

  return (
    <div className="min-h-screen bg-gray-50 lg:pl-64">
      <main className="py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="mb-8">
            <h2 className="text-3xl font-bold text-gray-900">Model Management</h2>
            <p className="mt-2 text-gray-600">
              Enable or disable 3D models in the configurator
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
                <CardTitle className="text-sm font-medium">Total Models</CardTitle>
                <Package className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{models.length}</div>
                <p className="text-xs text-muted-foreground">
                  In database
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Enabled</CardTitle>
                <Badge variant="default">{enabledCount}</Badge>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{enabledCount}</div>
                <p className="text-xs text-muted-foreground">
                  Active in configurator
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Disabled</CardTitle>
                <Badge variant="secondary">{disabledCount}</Badge>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{disabledCount}</div>
                <p className="text-xs text-muted-foreground">
                  Hidden from users
                </p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <CardTitle>Models</CardTitle>
                  <CardDescription>
                    Manage which models appear in the configurator
                  </CardDescription>
                </div>
                <Button onClick={syncModelsFromFiles} disabled={loading}>
                  <RefreshCw className="mr-2 h-4 w-4" />
                  Sync Models
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="mb-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search models..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              {loading ? (
                <div className="text-center py-8">
                  <p className="text-muted-foreground">Loading models...</p>
                </div>
              ) : filteredModels.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-muted-foreground">No models found</p>
                </div>
              ) : (
                <div className="border rounded-md">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Model Name</TableHead>
                        <TableHead>Category</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredModels.map((model) => (
                        <TableRow key={model.id}>
                          <TableCell className="font-medium">
                            {model.model_name}
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline">{model.category}</Badge>
                          </TableCell>
                          <TableCell>
                            <Badge variant={model.is_enabled ? 'default' : 'secondary'}>
                              {model.is_enabled ? 'Enabled' : 'Disabled'}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <Switch
                              checked={model.is_enabled}
                              onCheckedChange={() => toggleModel(model.id, model.is_enabled)}
                            />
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
    </div>
  )
}
