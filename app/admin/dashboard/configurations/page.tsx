'use client';

import * as React from 'react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Users, Search, RefreshCw, Eye, Download, Trash2, Settings } from 'lucide-react';
import { format } from 'date-fns';
import { Pagination } from '@/components/ui/pagination';
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogHeader, 
  DialogTitle 
} from '@/components/ui/dialog';
import { 
  Tabs, 
  TabsContent, 
  TabsList, 
  TabsTrigger 
} from '@/components/ui/tabs';

interface UserConfiguration {
  id: string;
  user_email: string | null;
  first_name: string | null;
  last_name: string | null;
  session_id: string | null;
  model_id: string;
  configuration: any;
  screenshot_url: string | null;
  created_at: string;
}

export default function ConfigurationsPage() {
  const [configurations, setConfigurations] = React.useState<UserConfiguration[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [searchTerm, setSearchTerm] = React.useState('');
  const [selectedConfig, setSelectedConfig] = React.useState<UserConfiguration | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState<string | null>(null);
  const [currentPage, setCurrentPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(25);
  const supabase = createClient();

  React.useEffect(() => {
    fetchConfigurations();
  }, []);

  const fetchConfigurations = async () => {
    setLoading(true);
    setError(null);

    try {
      const { data, error } = await supabase
        .from('user_configurations')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setConfigurations(data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to fetch configurations');
    } finally {
      setLoading(false);
    }
  };

  const deleteConfiguration = async (id: string) => {
    try {
      const { error } = await supabase.from('user_configurations').delete().eq('id', id);

      if (error) throw error;

      setConfigurations(configurations.filter((config) => config.id !== id));
      setSuccess('Configuration deleted successfully');
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete configuration');
    }
  };

  const filteredConfigurations = configurations.filter(
    (config) =>
      config.user_email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      config.first_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      config.last_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      config.session_id?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      config.model_id.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  // Pagination logic
  const totalItems = filteredConfigurations.length;
  const totalPages = Math.ceil(totalItems / pageSize);
  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = startIndex + pageSize;
  const paginatedConfigurations = filteredConfigurations.slice(startIndex, endIndex);

  // Reset to first page when search changes
  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const handlePageSizeChange = (newPageSize: number) => {
    setPageSize(newPageSize);
    setCurrentPage(1); // Reset to first page when page size changes
  };

  const handleExportAll = async () => {
    try {
      const exportData = configurations.map(config => ({
        id: config.id,
        user_email: config.user_email,
        first_name: config.first_name,
        last_name: config.last_name,
        session_id: config.session_id,
        model_id: config.model_id,
        configuration: config.configuration,
        screenshot_url: config.screenshot_url,
        created_at: config.created_at
      }));
      
      const dataStr = JSON.stringify(exportData, null, 2);
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(dataBlob);
      
      const link = document.createElement('a');
      link.href = url;
      link.download = `configurations-export-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      
      setSuccess(`Exported ${configurations.length} configurations`);
      setTimeout(() => setSuccess(null), 3000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to export configurations');
    }
  };

  const stats = React.useMemo(() => {
    const total = configurations.length;
    const withScreenshots = configurations.filter((c) => c.screenshot_url).length;
    const uniqueUsers = [...new Set(configurations.map((c) => c.user_email).filter(Boolean))]
      .length;

    return { total, withScreenshots, uniqueUsers };
  }, [configurations]);

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h2 className="text-3xl font-bold tracking-tight">Configurations</h2>
        <p className="text-muted-foreground">
          View and manage user-generated garment configurations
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
            <CardTitle className="text-sm font-medium">Total Configurations</CardTitle>
            <Settings className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
            <p className="text-xs text-muted-foreground">All saved configs</p>
          </CardContent>
        </Card>

        <Card className="transition-all hover:shadow-md">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">With Screenshots</CardTitle>
            <Eye className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.withScreenshots}</div>
            <p className="text-xs text-muted-foreground">Visual previews available</p>
          </CardContent>
        </Card>

        <Card className="transition-all hover:shadow-md">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Unique Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.uniqueUsers}</div>
            <p className="text-xs text-muted-foreground">Active configurators</p>
          </CardContent>
        </Card>
      </div>

      {/* Search and Actions */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div className="relative max-w-md">
          <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
          <Input
            type="search"
            placeholder="Search configurations..."
            className="pl-8"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex gap-2">
          <Button onClick={fetchConfigurations} variant="outline" size="sm">
            <RefreshCw className="h-4 w-4 mr-2" />
            Refresh
          </Button>
          <Button 
            onClick={handleExportAll} 
            variant="outline" 
            size="sm"
            disabled={configurations.length === 0}
          >
            <Download className="h-4 w-4 mr-2" />
            Export All
          </Button>
        </div>
      </div>

      {/* Configurations Grid */}
      {loading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[...Array(6)].map((_, i) => (
            <Card key={i} className="animate-pulse">
              <CardHeader>
                <div className="h-4 bg-muted rounded w-3/4"></div>
                <div className="h-3 bg-muted rounded w-1/2"></div>
              </CardHeader>
              <CardContent>
                <div className="aspect-video bg-muted rounded mb-2"></div>
                <div className="h-3 bg-muted rounded w-2/3"></div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {paginatedConfigurations.map((config) => (
            <Card key={config.id} className="transition-all hover:shadow-md">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex-1 min-w-0">
                    <CardTitle className="text-lg truncate">
                      {config.first_name || config.last_name ? 
                        `${config.first_name || ''} ${config.last_name || ''}`.trim() || 'Unknown User' :
                        config.user_email || `Session ${config.session_id?.slice(-8)}`
                      }
                    </CardTitle>
                    {config.user_email && (config.first_name || config.last_name) && (
                      <CardDescription className="text-xs truncate">
                        {config.user_email}
                      </CardDescription>
                    )}
                  </div>
                  <Badge variant="outline" className="ml-2 flex-shrink-0">{config.model_id}</Badge>
                </div>
                <CardDescription>
                  Created: {format(new Date(config.created_at), 'MMM dd, yyyy')}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {/* Screenshot Preview */}
                  {config.screenshot_url ? (
                    <div className="aspect-video bg-muted rounded-lg overflow-hidden">
                      <img
                        src={config.screenshot_url}
                        alt="Configuration preview"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="aspect-video bg-muted rounded-lg flex items-center justify-center">
                      <Eye className="h-8 w-8 text-muted-foreground" />
                    </div>
                  )}

                  {/* Configuration Data Preview */}
                  <div className="text-xs text-muted-foreground bg-muted/50 p-2 rounded">
                    <div className="truncate">
                      {JSON.stringify(config.configuration).slice(0, 100)}...
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setSelectedConfig(config)}
                      className="flex-1"
                    >
                      <Eye className="h-4 w-4 mr-2" />
                      View
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => deleteConfiguration(config.id)}
                      className="text-destructive hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {paginatedConfigurations.length === 0 && !loading && (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-12">
            <Settings className="h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">No configurations found</h3>
            <p className="text-muted-foreground text-center mb-4">
              {searchTerm
                ? 'Try adjusting your search terms'
                : 'User configurations will appear here'}
            </p>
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
      {/* Configuration Detail Modal */}
      <Dialog open={!!selectedConfig} onOpenChange={(open) => !open && setSelectedConfig(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Configuration Details</DialogTitle>
            <DialogDescription>
              View complete configuration data and screenshot
            </DialogDescription>
          </DialogHeader>
          
          {selectedConfig && (
            <Tabs defaultValue="user-info" className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="user-info">User Information</TabsTrigger>
                <TabsTrigger value="screenshot">Screenshot</TabsTrigger>
                <TabsTrigger value="config-data">Configuration Data</TabsTrigger>
              </TabsList>
              
              {/* User Information Tab */}
              <TabsContent value="user-info" className="space-y-6 mt-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">User Details</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-1 gap-3">
                        <div className="flex justify-between items-center py-2 border-b">
                          <span className="text-sm font-medium text-muted-foreground">Name</span>
                          <span className="text-sm font-mono">
                            {selectedConfig.first_name || selectedConfig.last_name ? 
                              `${selectedConfig.first_name || ''} ${selectedConfig.last_name || ''}`.trim() || 'N/A' : 'N/A'
                            }
                          </span>
                        </div>
                        <div className="flex justify-between items-center py-2 border-b">
                          <span className="text-sm font-medium text-muted-foreground">Email</span>
                          <span className="text-sm font-mono truncate ml-2">
                            {selectedConfig.user_email || 'N/A'}
                          </span>
                        </div>
                        <div className="flex justify-between items-center py-2 border-b">
                          <span className="text-sm font-medium text-muted-foreground">Session ID</span>
                          <span className="text-sm font-mono text-xs">
                            {selectedConfig.session_id || 'N/A'}
                          </span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                  
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Configuration Info</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-1 gap-3">
                        <div className="flex justify-between items-center py-2 border-b">
                          <span className="text-sm font-medium text-muted-foreground">Model ID</span>
                          <Badge variant="secondary">{selectedConfig.model_id}</Badge>
                        </div>
                        <div className="flex justify-between items-center py-2 border-b">
                          <span className="text-sm font-medium text-muted-foreground">Created</span>
                          <span className="text-sm font-mono">
                            {format(new Date(selectedConfig.created_at), 'PPP p')}
                          </span>
                        </div>
                        <div className="flex justify-between items-center py-2 border-b">
                          <span className="text-sm font-medium text-muted-foreground">Config ID</span>
                          <span className="text-sm font-mono text-xs">
                            {selectedConfig.id}
                          </span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
                
                {/* Quick Actions */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Quick Actions</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        onClick={() => {
                          const dataStr = JSON.stringify(selectedConfig.configuration, null, 2);
                          const dataBlob = new Blob([dataStr], { type: 'application/json' });
                          const url = URL.createObjectURL(dataBlob);
                          
                          const link = document.createElement('a');
                          link.href = url;
                          link.download = `configuration-${selectedConfig.id}.json`;
                          document.body.appendChild(link);
                          link.click();
                          document.body.removeChild(link);
                          URL.revokeObjectURL(url);
                        }}
                        variant="outline"
                        size="sm"
                      >
                        <Download className="h-4 w-4 mr-2" />
                        Download JSON
                      </Button>
                      
                      {selectedConfig.screenshot_url && (
                        <Button
                          onClick={() => {
                            const link = document.createElement('a');
                            link.href = selectedConfig.screenshot_url!;
                            link.download = `screenshot-${selectedConfig.id}.png`;
                            document.body.appendChild(link);
                            link.click();
                            document.body.removeChild(link);
                          }}
                          variant="outline"
                          size="sm"
                        >
                          <Download className="h-4 w-4 mr-2" />
                          Download Screenshot
                        </Button>
                      )}
                      
                      <Button
                        onClick={() => {
                          navigator.clipboard.writeText(selectedConfig.id);
                          setSuccess('Configuration ID copied to clipboard');
                          setTimeout(() => setSuccess(null), 2000);
                        }}
                        variant="outline"
                        size="sm"
                      >
                        Copy ID
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
              
              {/* Screenshot Tab */}
              <TabsContent value="screenshot" className="space-y-6 mt-6">
                {selectedConfig.screenshot_url ? (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Configuration Screenshot</CardTitle>
                      <CardDescription>
                        Visual representation of the garment configuration
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        <div className="border-2 border-muted rounded-lg overflow-hidden bg-muted/20">
                          <img
                            src={selectedConfig.screenshot_url}
                            alt="Configuration screenshot"
                            className="w-full max-h-[600px] object-contain"
                          />
                        </div>
                        <div className="flex justify-center">
                          <Button
                            onClick={() => {
                              const link = document.createElement('a');
                              link.href = selectedConfig.screenshot_url!;
                              link.download = `screenshot-${selectedConfig.id}.png`;
                              document.body.appendChild(link);
                              link.click();
                              document.body.removeChild(link);
                            }}
                            variant="outline"
                          >
                            <Download className="h-4 w-4 mr-2" />
                            Download High Quality
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ) : (
                  <Card>
                    <CardContent className="flex flex-col items-center justify-center py-16">
                      <Eye className="h-16 w-16 text-muted-foreground mb-4" />
                      <h3 className="text-lg font-semibold mb-2">No Screenshot Available</h3>
                      <p className="text-muted-foreground text-center">
                        This configuration doesn't have an associated screenshot.
                      </p>
                    </CardContent>
                  </Card>
                )}
              </TabsContent>
              
              {/* Configuration Data Tab */}
              <TabsContent value="config-data" className="space-y-6 mt-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Configuration JSON Data</CardTitle>
                    <CardDescription>
                      Complete configuration settings and parameters
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <div className="bg-slate-900 text-slate-100 rounded-lg p-4 overflow-x-auto">
                        <pre className="text-xs font-mono whitespace-pre-wrap">
                          {JSON.stringify(selectedConfig.configuration, null, 2)}
                        </pre>
                      </div>
                      <div className="flex justify-between items-center">
                        <div className="text-sm text-muted-foreground">
                          {Object.keys(selectedConfig.configuration || {}).length} properties
                        </div>
                        <div className="flex gap-2">
                          <Button
                            onClick={() => {
                              navigator.clipboard.writeText(JSON.stringify(selectedConfig.configuration, null, 2));
                              setSuccess('Configuration data copied to clipboard');
                              setTimeout(() => setSuccess(null), 2000);
                            }}
                            variant="outline"
                            size="sm"
                          >
                            Copy JSON
                          </Button>
                          <Button
                            onClick={() => {
                              const dataStr = JSON.stringify(selectedConfig.configuration, null, 2);
                              const dataBlob = new Blob([dataStr], { type: 'application/json' });
                              const url = URL.createObjectURL(dataBlob);
                              
                              const link = document.createElement('a');
                              link.href = url;
                              link.download = `configuration-${selectedConfig.id}.json`;
                              document.body.appendChild(link);
                              link.click();
                              document.body.removeChild(link);
                              URL.revokeObjectURL(url);
                            }}
                            variant="outline"
                            size="sm"
                          >
                            <Download className="h-4 w-4 mr-2" />
                            Download JSON
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
