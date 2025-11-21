'use client';

import * as React from 'react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  Users,
  Search,
  RefreshCw,
  Eye,
  Download,
  Trash2,
  Settings,
  ArrowUpDown,
  Info,
} from 'lucide-react';
import { format } from 'date-fns';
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
} from '@/components/ui/dialog';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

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

type SortField = 'created_at' | 'user_email' | 'model_id';
type SortDirection = 'asc' | 'desc';

export default function ConfigurationsPage() {
  const [configurations, setConfigurations] = React.useState<UserConfiguration[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [searchTerm, setSearchTerm] = React.useState('');
  const [error, setError] = React.useState<string | null>(null);
  const [success, setSuccess] = React.useState<string | null>(null);
  const [currentPage, setCurrentPage] = React.useState(1);
  const [pageSize, setPageSize] = React.useState(25);
  const [sortField, setSortField] = React.useState<SortField>('created_at');
  const [sortDirection, setSortDirection] = React.useState<SortDirection>('desc');
  const [screenshotModal, setScreenshotModal] = React.useState<{
    open: boolean;
    url: string | null;
    configId: string | null;
  }>({ open: false, url: null, configId: null });
  const supabase = createClient();

  React.useEffect(() => {
    fetchConfigurations();
  }, []);

  const fetchConfigurations = async () => {
    setLoading(true);
    setError(null);

    try {
      const { data: configurations, error } = await supabase
        .from('user_configurations')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      setConfigurations((configurations as UserConfiguration[]) || []);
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
      config.model_id.toLowerCase().includes(searchTerm.toLowerCase()),
  );

  // Sorting logic
  const sortedConfigurations = React.useMemo(() => {
    return [...filteredConfigurations].sort((a, b) => {
      let aValue: string | number;
      let bValue: string | number;

      switch (sortField) {
        case 'created_at':
          aValue = new Date(a.created_at).getTime();
          bValue = new Date(b.created_at).getTime();
          break;
        case 'user_email':
          aValue = a.user_email || '';
          bValue = b.user_email || '';
          break;
        case 'model_id':
          aValue = a.model_id;
          bValue = b.model_id;
          break;
        default:
          return 0;
      }

      if (aValue < bValue) return sortDirection === 'asc' ? -1 : 1;
      if (aValue > bValue) return sortDirection === 'asc' ? 1 : -1;
      return 0;
    });
  }, [filteredConfigurations, sortField, sortDirection]);

  // Pagination logic
  const totalItems = sortedConfigurations.length;
  const totalPages = Math.ceil(totalItems / pageSize);
  const startIndex = (currentPage - 1) * pageSize;
  const endIndex = startIndex + pageSize;
  const paginatedConfigurations = sortedConfigurations.slice(startIndex, endIndex);

  // Reset to first page when search or sort changes
  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, sortField, sortDirection]);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const handlePageSizeChange = (newPageSize: number) => {
    setPageSize(newPageSize);
    setCurrentPage(1);
  };

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDirection('asc');
    }
  };

  const handleExportAll = async () => {
    try {
      const exportData = configurations.map((config) => ({
        id: config.id,
        user_email: config.user_email,
        first_name: config.first_name,
        last_name: config.last_name,
        session_id: config.session_id,
        model_id: config.model_id,
        configuration: config.configuration,
        screenshot_url: config.screenshot_url,
        created_at: config.created_at,
      }));

      const dataStr = JSON.stringify(exportData, null, 2);
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(dataBlob);

      const link = document.createElement('a');
      link.href = url;
      link.download = `all-configurations-${new Date().toISOString().split('T')[0]}.json`;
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
    <TooltipProvider>
      <div className="space-y-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <h2 className="text-3xl font-bold tracking-tight">Configurations</h2>
            <Tooltip>
              <TooltipTrigger>
                <Info className="h-5 w-5 text-muted-foreground" />
              </TooltipTrigger>
              <TooltipContent>
                <p>
                  View and manage all user-generated garment configurations, including screenshots
                  and design data.
                </p>
              </TooltipContent>
            </Tooltip>
          </div>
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
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <div className="flex items-center gap-2">
                <CardTitle className="text-sm font-medium">Total Configurations</CardTitle>
                <Tooltip>
                  <TooltipTrigger>
                    <Info className="h-3 w-3 text-muted-foreground" />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Total number of all saved garment designs by users.</p>
                  </TooltipContent>
                </Tooltip>
              </div>
              <Settings className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.total}</div>
              <p className="text-xs text-muted-foreground">All saved designs</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <div className="flex items-center gap-2">
                <CardTitle className="text-sm font-medium">With Screenshots</CardTitle>
                <Tooltip>
                  <TooltipTrigger>
                    <Info className="h-3 w-3 text-muted-foreground" />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Number of configurations that include screenshot images.</p>
                  </TooltipContent>
                </Tooltip>
              </div>
              <Eye className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.withScreenshots}</div>
              <p className="text-xs text-muted-foreground">
                {stats.total > 0 ? Math.round((stats.withScreenshots / stats.total) * 100) : 0}% of
                total
              </p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <div className="flex items-center gap-2">
                <CardTitle className="text-sm font-medium">Unique Users</CardTitle>
                <Tooltip>
                  <TooltipTrigger>
                    <Info className="h-3 w-3 text-muted-foreground" />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Number of different users who have created configurations.</p>
                  </TooltipContent>
                </Tooltip>
              </div>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.uniqueUsers}</div>
              <p className="text-xs text-muted-foreground">Different creators</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <div className="flex items-center gap-2">
                <CardTitle className="text-sm font-medium">Page Size</CardTitle>
                <Tooltip>
                  <TooltipTrigger>
                    <Info className="h-3 w-3 text-muted-foreground" />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Number of configurations displayed per page in the table.</p>
                  </TooltipContent>
                </Tooltip>
              </div>
              <Settings className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{pageSize}</div>
              <p className="text-xs text-muted-foreground">Items per page</p>
            </CardContent>
          </Card>
        </div>

        {/* Search and Controls */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search by email, name, or model..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-8"
            />
            <Tooltip>
              <TooltipTrigger asChild>
                <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                  <Info className="h-3 w-3 text-muted-foreground" />
                </div>
              </TooltipTrigger>
              <TooltipContent>
                <p>
                  Search configurations by user email, name, or model ID. Search is
                  case-insensitive.
                </p>
              </TooltipContent>
            </Tooltip>
          </div>
          <div className="flex gap-2">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button onClick={fetchConfigurations} variant="outline" size="sm">
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Refresh
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Reload all configurations from the database</p>
              </TooltipContent>
            </Tooltip>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button onClick={handleExportAll} variant="default" className="w-full sm:w-auto">
                  <Download className="h-4 w-4 mr-2" />
                  Export All Configurations
                </Button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Download all configurations as a JSON file for backup or analysis</p>
              </TooltipContent>
            </Tooltip>
          </div>
        </div>

        {/* Configurations Table */}
        <Card>
          <CardHeader>
            <CardTitle>Configurations Table</CardTitle>
            <CardDescription>
              Showing {startIndex + 1} to {Math.min(endIndex, totalItems)} of {totalItems}{' '}
              configurations
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-2">
                {[...Array(5)].map((_, i) => (
                  <div
                    key={i}
                    className="flex items-center space-x-4 p-4 border rounded animate-pulse"
                  >
                    <div className="flex-1 space-y-2">
                      <div className="h-4 bg-muted rounded w-1/4"></div>
                      <div className="h-3 bg-muted rounded w-1/3"></div>
                    </div>
                    <div className="flex space-x-2">
                      <div className="h-8 w-16 bg-muted rounded"></div>
                      <div className="h-8 w-16 bg-muted rounded"></div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-[200px]">
                        <div className="flex items-center gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleSort('user_email')}
                            className="h-auto p-0 font-semibold hover:bg-transparent"
                          >
                            User
                            <ArrowUpDown className="ml-2 h-4 w-4" />
                          </Button>
                          <Tooltip>
                            <TooltipTrigger>
                              <Info className="h-3 w-3 text-muted-foreground" />
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>User name and email who created this configuration</p>
                            </TooltipContent>
                          </Tooltip>
                        </div>
                      </TableHead>
                      <TableHead className="w-[150px]">
                        <div className="flex items-center gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleSort('model_id')}
                            className="h-auto p-0 font-semibold hover:bg-transparent"
                          >
                            Model
                            <ArrowUpDown className="ml-2 h-4 w-4" />
                          </Button>
                          <Tooltip>
                            <TooltipTrigger>
                              <Info className="h-3 w-3 text-muted-foreground" />
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>Garmet model ID used for this configuration</p>
                            </TooltipContent>
                          </Tooltip>
                        </div>
                      </TableHead>
                      <TableHead className="w-[200px]">
                        <div className="flex items-center gap-2">
                          Configuration Data
                          <Tooltip>
                            <TooltipTrigger>
                              <Info className="h-3 w-3 text-muted-foreground" />
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>JSON configuration data with garment settings and measurements</p>
                            </TooltipContent>
                          </Tooltip>
                        </div>
                      </TableHead>
                      <TableHead className="w-[120px]">
                        <div className="flex items-center gap-2">
                          Screenshot
                          <Tooltip>
                            <TooltipTrigger>
                              <Info className="h-3 w-3 text-muted-foreground" />
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>Availability of screenshot image for this configuration</p>
                            </TooltipContent>
                          </Tooltip>
                        </div>
                      </TableHead>
                      <TableHead className="w-[150px]">
                        <div className="flex items-center gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleSort('created_at')}
                            className="h-auto p-0 font-semibold hover:bg-transparent"
                          >
                            Created
                            <ArrowUpDown className="ml-2 h-4 w-4" />
                          </Button>
                          <Tooltip>
                            <TooltipTrigger>
                              <Info className="h-3 w-3 text-muted-foreground" />
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>Date and time when this configuration was created</p>
                            </TooltipContent>
                          </Tooltip>
                        </div>
                      </TableHead>
                      <TableHead className="w-[120px]">
                        <div className="flex items-center gap-2">
                          Actions
                          <Tooltip>
                            <TooltipTrigger>
                              <Info className="h-3 w-3 text-muted-foreground" />
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>View screenshot, download JSON data, or delete configuration</p>
                            </TooltipContent>
                          </Tooltip>
                        </div>
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedConfigurations.map((config) => (
                      <TableRow key={config.id}>
                        <TableCell className="font-medium">
                          <div className="space-y-1">
                            <div className="text-sm">
                              {config.first_name || config.last_name
                                ? `${config.first_name || ''} ${config.last_name || ''}`.trim()
                                : 'N/A'}
                            </div>
                            <div className="text-xs text-muted-foreground font-mono truncate">
                              {config.user_email || 'N/A'}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary" className="text-xs">
                            {config.model_id}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <div className="max-w-xs">
                            <div className="text-xs text-muted-foreground mb-1">
                              {JSON.stringify(config.configuration || {}).length} chars
                            </div>
                            <div className="text-xs font-mono truncate">
                              {JSON.stringify(config.configuration || {}).slice(0, 50)}...
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          {config.screenshot_url ? (
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                                <Eye className="w-4 h-4 text-green-600" />
                              </div>
                              <span className="text-xs text-green-600">Available</span>
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              <div className="w-8 h-8 bg-gray-100 rounded-full flex items-center justify-center">
                                <Eye className="w-4 h-4 text-gray-400" />
                              </div>
                              <span className="text-xs text-gray-500">None</span>
                            </div>
                          )}
                        </TableCell>
                        <TableCell>
                          <div className="text-sm">{format(new Date(config.created_at), 'PP')}</div>
                          <div className="text-xs text-muted-foreground">
                            {format(new Date(config.created_at), 'p')}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {config.screenshot_url && (
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    onClick={() =>
                                      setScreenshotModal({
                                        open: true,
                                        url: config.screenshot_url,
                                        configId: config.id,
                                      })
                                    }
                                    variant="outline"
                                    size="sm"
                                  >
                                    <Eye className="h-4 w-4" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p>View screenshot in modal</p>
                                </TooltipContent>
                              </Tooltip>
                            )}
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  onClick={() => {
                                    const dataStr = JSON.stringify(config.configuration, null, 2);
                                    const dataBlob = new Blob([dataStr], {
                                      type: 'application/json',
                                    });
                                    const url = URL.createObjectURL(dataBlob);

                                    const link = document.createElement('a');
                                    link.href = url;
                                    link.download = `configuration-${config.id}.json`;
                                    document.body.appendChild(link);
                                    link.click();
                                    document.body.removeChild(link);
                                    URL.revokeObjectURL(url);
                                  }}
                                  variant="outline"
                                  size="sm"
                                >
                                  <Download className="h-4 w-4" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>Download configuration as JSON file</p>
                              </TooltipContent>
                            </Tooltip>
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Button
                                  onClick={() => deleteConfiguration(config.id)}
                                  variant="destructive"
                                  size="sm"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>Delete this configuration permanently</p>
                              </TooltipContent>
                            </Tooltip>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mt-4">
                <Tooltip>
                  <TooltipTrigger>
                    <div className="text-sm text-muted-foreground">
                      Showing {startIndex + 1} to {Math.min(endIndex, totalItems)} of {totalItems}{' '}
                      configurations
                    </div>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Current page view range out of total configurations</p>
                  </TooltipContent>
                </Tooltip>
                <div className="flex items-center gap-4">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <select
                        value={pageSize}
                        onChange={(e) => handlePageSizeChange(Number(e.target.value))}
                        className="px-3 py-1 border rounded-md text-sm"
                      >
                        <option value={10}>10 per page</option>
                        <option value={25}>25 per page</option>
                        <option value={50}>50 per page</option>
                        <option value={100}>100 per page</option>
                      </select>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>Change number of items displayed per page</p>
                    </TooltipContent>
                  </Tooltip>
                  <div className="flex items-center gap-1">
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          onClick={() => handlePageChange(currentPage - 1)}
                          disabled={currentPage === 1}
                          variant="outline"
                          size="sm"
                        >
                          Previous
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>Go to previous page</p>
                      </TooltipContent>
                    </Tooltip>
                    <span className="px-3 py-1 text-sm">
                      Page {currentPage} of {totalPages}
                    </span>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          onClick={() => handlePageChange(currentPage + 1)}
                          disabled={currentPage === totalPages}
                          variant="outline"
                          size="sm"
                        >
                          Next
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>Go to next page</p>
                      </TooltipContent>
                    </Tooltip>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Screenshot Modal */}
        <Dialog
          open={screenshotModal.open}
          onOpenChange={(open) => setScreenshotModal({ open, url: null, configId: null })}
        >
          <DialogContent className="max-w-4xl max-h-[90vh]">
            <DialogHeader>
              <div className="flex items-center gap-2">
                <DialogTitle>Configuration Screenshot</DialogTitle>
                <Tooltip>
                  <TooltipTrigger>
                    <Info className="h-4 w-4 text-muted-foreground" />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Screenshot of the garment configuration created by the user</p>
                  </TooltipContent>
                </Tooltip>
              </div>
              <DialogDescription>
                {screenshotModal.configId &&
                  `Configuration ID: ${screenshotModal.configId.slice(-8)}`}
              </DialogDescription>
            </DialogHeader>
            <div className="flex flex-col items-center space-y-4">
              {screenshotModal.url ? (
                <>
                  <div className="w-full max-w-3xl">
                    <img
                      src={screenshotModal.url}
                      alt="Configuration screenshot"
                      className="w-full h-auto rounded-lg border"
                      onError={(e) => {
                        e.currentTarget.src =
                          'https://images.unsplash.com/photo-1556905055-8f358a7a47b2?w=800&h=600&fit=crop&auto=format';
                      }}
                    />
                  </div>
                  <div className="flex gap-2">
                    <Button
                      onClick={() => {
                        if (screenshotModal.url) {
                          window.open(screenshotModal.url, '_blank');
                        }
                      }}
                      variant="outline"
                    >
                      <Eye className="w-4 h-4 mr-2" />
                      Open in New Tab
                    </Button>
                    <Button
                      onClick={() => {
                        if (screenshotModal.url) {
                          const link = document.createElement('a');
                          link.href = screenshotModal.url;
                          link.download = `screenshot-${screenshotModal.configId}.png`;
                          document.body.appendChild(link);
                          link.click();
                          document.body.removeChild(link);
                        }
                      }}
                    >
                      <Download className="w-4 h-4 mr-2" />
                      Download
                    </Button>
                  </div>
                </>
              ) : (
                <div className="text-center py-8">
                  <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Eye className="w-8 h-8 text-gray-400" />
                  </div>
                  <p className="text-gray-500">No screenshot available</p>
                </div>
              )}
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </TooltipProvider>
  );
}
