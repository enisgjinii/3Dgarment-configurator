'use client'

import { useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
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
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Users, Search, Eye, Trash2, Download } from 'lucide-react'
import { format } from 'date-fns'

interface UserConfiguration {
  id: string
  user_email: string | null
  session_id: string | null
  model_id: string
  configuration: any
  screenshot_url: string | null
  created_at: string
}

export default function ConfigurationsPage() {
  const [configurations, setConfigurations] = useState<UserConfiguration[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedConfig, setSelectedConfig] = useState<UserConfiguration | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)
  const supabase = createClient()

  useEffect(() => {
    fetchConfigurations()
  }, [])

  const fetchConfigurations = async () => {
    setLoading(true)
    setError(null)
    
    try {
      const { data, error } = await supabase
        .from('user_configurations')
        .select('*')
        .order('created_at', { ascending: false })

      if (error) throw error
      setConfigurations(data || [])
    } catch (err: any) {
      setError(err.message || 'Failed to fetch configurations')
    } finally {
      setLoading(false)
    }
  }

  const deleteConfiguration = async (id: string) => {
    if (!confirm('Are you sure you want to delete this configuration?')) return

    setError(null)
    setSuccess(null)

    try {
      const { error } = await supabase
        .from('user_configurations')
        .delete()
        .eq('id', id)

      if (error) throw error

      setConfigurations(configurations.filter(config => config.id !== id))
      setSuccess('Configuration deleted successfully')
      setTimeout(() => setSuccess(null), 3000)
    } catch (err: any) {
      setError(err.message || 'Failed to delete configuration')
    }
  }

  const exportConfiguration = (config: UserConfiguration) => {
    const dataStr = JSON.stringify(config, null, 2)
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr)
    
    const exportFileDefaultName = `config_${config.id}_${Date.now()}.json`
    
    const linkElement = document.createElement('a')
    linkElement.setAttribute('href', dataUri)
    linkElement.setAttribute('download', exportFileDefaultName)
    linkElement.click()
  }

  const filteredConfigurations = configurations.filter(config =>
    (config.user_email?.toLowerCase().includes(searchTerm.toLowerCase()) || false) ||
    config.model_id.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (config.session_id?.toLowerCase().includes(searchTerm.toLowerCase()) || false)
  )

  return (
    <div className="min-h-screen bg-gray-50 lg:pl-64">
      <main className="py-8 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="mb-8">
            <h2 className="text-3xl font-bold text-gray-900">User Configurations</h2>
            <p className="mt-2 text-gray-600">
              View and manage saved user configurations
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
                <CardTitle className="text-sm font-medium">Total Saves</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{configurations.length}</div>
                <p className="text-xs text-muted-foreground">
                  User configurations
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">With Email</CardTitle>
                <Badge variant="default">
                  {configurations.filter(c => c.user_email).length}
                </Badge>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {configurations.filter(c => c.user_email).length}
                </div>
                <p className="text-xs text-muted-foreground">
                  Registered users
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Anonymous</CardTitle>
                <Badge variant="secondary">
                  {configurations.filter(c => !c.user_email).length}
                </Badge>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {configurations.filter(c => !c.user_email).length}
                </div>
                <p className="text-xs text-muted-foreground">
                  Guest sessions
                </p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Saved Configurations</CardTitle>
              <CardDescription>
                All user-saved garment configurations
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="mb-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Search by email, model, or session..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              {loading ? (
                <div className="text-center py-8">
                  <p className="text-muted-foreground">Loading configurations...</p>
                </div>
              ) : filteredConfigurations.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-muted-foreground">No configurations found</p>
                </div>
              ) : (
                <div className="border rounded-md">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>User</TableHead>
                        <TableHead>Model ID</TableHead>
                        <TableHead>Created</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredConfigurations.map((config) => (
                        <TableRow key={config.id}>
                          <TableCell className="font-medium">
                            {config.user_email || (
                              <span className="text-muted-foreground">
                                Anonymous ({config.session_id?.substring(0, 8)}...)
                              </span>
                            )}
                          </TableCell>
                          <TableCell>
                            <code className="text-xs bg-gray-100 px-2 py-1 rounded">
                              {config.model_id}
                            </code>
                          </TableCell>
                          <TableCell>
                            {format(new Date(config.created_at), 'MMM d, yyyy HH:mm')}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-2">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => setSelectedConfig(config)}
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => exportConfiguration(config)}
                              >
                                <Download className="h-4 w-4" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => deleteConfiguration(config.id)}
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

      {/* Configuration Detail Dialog */}
      <Dialog open={!!selectedConfig} onOpenChange={() => setSelectedConfig(null)}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Configuration Details</DialogTitle>
            <DialogDescription>
              View the complete configuration data
            </DialogDescription>
          </DialogHeader>
          {selectedConfig && (
            <div className="space-y-4">
              <div>
                <h4 className="font-semibold mb-2">User Information</h4>
                <div className="bg-gray-50 p-4 rounded-md space-y-2">
                  <p><strong>Email:</strong> {selectedConfig.user_email || 'Anonymous'}</p>
                  <p><strong>Session ID:</strong> {selectedConfig.session_id || 'N/A'}</p>
                  <p><strong>Created:</strong> {format(new Date(selectedConfig.created_at), 'PPpp')}</p>
                </div>
              </div>

              <div>
                <h4 className="font-semibold mb-2">Model & Configuration</h4>
                <div className="bg-gray-50 p-4 rounded-md">
                  <p className="mb-2"><strong>Model ID:</strong> {selectedConfig.model_id}</p>
                  <pre className="bg-white p-3 rounded border overflow-x-auto text-xs">
                    {JSON.stringify(selectedConfig.configuration, null, 2)}
                  </pre>
                </div>
              </div>

              {selectedConfig.screenshot_url && (
                <div>
                  <h4 className="font-semibold mb-2">Screenshot</h4>
                  <img 
                    src={selectedConfig.screenshot_url} 
                    alt="Configuration screenshot"
                    className="w-full rounded-md border"
                  />
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  )
}
