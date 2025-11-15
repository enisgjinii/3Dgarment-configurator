'use client';

import * as React from 'react';
import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  BarChart3,
  TrendingUp,
  Package,
  Palette,
  Settings,
  Users,
  BookOpen,
  Activity,
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';

interface DashboardStats {
  totalModels: number;
  activePatterns: number;
  configurations: number;
  activeUsers: number;
}

interface StatsChanges {
  models: number;
  patterns: number;
  configurations: number;
  users: number;
  usersPercent: number;
}

interface Activity {
  id: string;
  type: string;
  title: string;
  description?: string;
  time: string;
  timeFormatted: string;
  icon: string;
}

const iconMap = {
  Package,
  Palette,
  Settings,
  Users,
};

export default function DashboardPage() {
  const [stats, setStats] = React.useState<DashboardStats>({
    totalModels: 0,
    activePatterns: 0,
    configurations: 0,
    activeUsers: 0,
  });
  const [changes, setChanges] = React.useState<StatsChanges>({
    models: 0,
    patterns: 0,
    configurations: 0,
    users: 0,
    usersPercent: 0,
  });
  const [recentActivity, setRecentActivity] = React.useState<Activity[]>([]);
  const [isLoading, setIsLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [systemStatus] = React.useState([
    { name: 'Database', status: 'operational', color: 'text-green-600' },
    { name: 'Storage', status: 'operational', color: 'text-green-600' },
    { name: 'API', status: 'operational', color: 'text-green-600' },
    { name: 'CDN', status: 'operational', color: 'text-green-600' },
  ]);

  // Fetch dashboard data
  React.useEffect(() => {
    async function fetchDashboardData() {
      try {
        setIsLoading(true);
        setError(null);

        const [statsResponse, activityResponse] = await Promise.all([
          fetch('/api/admin/dashboard/stats'),
          fetch('/api/admin/dashboard/activity'),
        ]);

        if (!statsResponse.ok || !activityResponse.ok) {
          throw new Error('Failed to fetch dashboard data');
        }

        const statsData = await statsResponse.json();
        const activityData = await activityResponse.json();

        setStats(statsData.stats);
        setChanges(statsData.changes);
        setRecentActivity(activityData.activities);
      } catch (err) {
        console.error('Error fetching dashboard data:', err);
        setError('Failed to load dashboard data');
      } finally {
        setIsLoading(false);
      }
    }

    fetchDashboardData();

    // Refresh data every 30 seconds
    const interval = setInterval(fetchDashboardData, 30000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <h2 className="text-3xl font-bold tracking-tight">Dashboard</h2>
          <p className="text-muted-foreground">Overview of your 3D Garment Configurator system</p>
        </div>
        <Badge variant="secondary" className="flex items-center gap-2">
          <Activity className="h-3 w-3" />
          Live
        </Badge>
      </div>

      {/* Stats Cards */}
      {error && (
        <Card className="border-destructive">
          <CardContent className="pt-6">
            <p className="text-sm text-destructive">{error}</p>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="transition-all hover:shadow-md">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Models</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <>
                <Skeleton className="h-8 w-16 mb-2" />
                <Skeleton className="h-4 w-32" />
              </>
            ) : (
              <>
                <div className="text-2xl font-bold">{stats.totalModels.toLocaleString()}</div>
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  {changes.models >= 0 ? (
                    <TrendingUp className="h-3 w-3 text-green-600" />
                  ) : (
                    <TrendingUp className="h-3 w-3 text-red-600 rotate-180" />
                  )}
                  {changes.models >= 0 ? '+' : ''}{changes.models} from last month
                </p>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="transition-all hover:shadow-md">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Patterns</CardTitle>
            <Palette className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <>
                <Skeleton className="h-8 w-16 mb-2" />
                <Skeleton className="h-4 w-32" />
              </>
            ) : (
              <>
                <div className="text-2xl font-bold">{stats.activePatterns.toLocaleString()}</div>
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  {changes.patterns >= 0 ? (
                    <TrendingUp className="h-3 w-3 text-green-600" />
                  ) : (
                    <TrendingUp className="h-3 w-3 text-red-600 rotate-180" />
                  )}
                  {changes.patterns >= 0 ? '+' : ''}{changes.patterns} from last month
                </p>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="transition-all hover:shadow-md">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Configurations</CardTitle>
            <Settings className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <>
                <Skeleton className="h-8 w-16 mb-2" />
                <Skeleton className="h-4 w-32" />
              </>
            ) : (
              <>
                <div className="text-2xl font-bold">{stats.configurations.toLocaleString()}</div>
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  {changes.configurations >= 0 ? (
                    <TrendingUp className="h-3 w-3 text-green-600" />
                  ) : (
                    <TrendingUp className="h-3 w-3 text-red-600 rotate-180" />
                  )}
                  {changes.configurations >= 0 ? '+' : ''}{changes.configurations} from last month
                </p>
              </>
            )}
          </CardContent>
        </Card>

        <Card className="transition-all hover:shadow-md">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <>
                <Skeleton className="h-8 w-16 mb-2" />
                <Skeleton className="h-4 w-32" />
              </>
            ) : (
              <>
                <div className="text-2xl font-bold">{stats.activeUsers.toLocaleString()}</div>
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  {changes.usersPercent >= 0 ? (
                    <TrendingUp className="h-3 w-3 text-green-600" />
                  ) : (
                    <TrendingUp className="h-3 w-3 text-red-600 rotate-180" />
                  )}
                  {changes.usersPercent >= 0 ? '+' : ''}{changes.usersPercent}% from last month
                </p>
              </>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Activity */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card className="transition-all hover:shadow-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5" />
              Recent Activity
            </CardTitle>
            <CardDescription>Latest system activity</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="flex items-start gap-4">
                    <Skeleton className="h-10 w-10 rounded-full" />
                    <div className="space-y-2 flex-1">
                      <Skeleton className="h-4 w-32" />
                      <Skeleton className="h-3 w-20" />
                    </div>
                  </div>
                ))}
              </div>
            ) : recentActivity.length === 0 ? (
              <p className="text-sm text-muted-foreground">No recent activity</p>
            ) : (
              <div className="space-y-4">
                {recentActivity.slice(0, 5).map((activity) => {
                  const Icon = iconMap[activity.icon as keyof typeof iconMap] || Package;
                  return (
                    <div key={activity.id} className="flex items-start gap-4">
                      <div className="rounded-full bg-primary/10 p-2">
                        <Icon className="h-4 w-4 text-primary" />
                      </div>
                      <div className="space-y-1 flex-1">
                        <p className="text-sm font-medium">{activity.title}</p>
                        {activity.description && (
                          <p className="text-xs text-muted-foreground">{activity.description}</p>
                        )}
                        <p className="text-xs text-muted-foreground">{activity.timeFormatted}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="transition-all hover:shadow-md">
          <CardHeader>
            <CardTitle>System Status</CardTitle>
            <CardDescription>Current system health</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {systemStatus.map((service) => (
                <div key={service.name} className="flex items-center justify-between">
                  <span className="text-sm">{service.name}</span>
                  <Badge
                    variant={service.status === 'operational' ? 'default' : 'secondary'}
                    className={service.color}
                  >
                    {service.status}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>Common administrative tasks</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Link
              href="/admin/dashboard/models"
              className="flex flex-col items-center justify-center rounded-lg border border-dashed p-6 hover:border-primary hover:bg-accent transition-colors"
            >
              <Package className="h-10 w-10 mb-2 text-muted-foreground" />
              <h3 className="font-semibold">Add Model</h3>
              <p className="text-xs text-muted-foreground text-center mt-1">
                Upload a new 3D model
              </p>
            </Link>

            <Link
              href="/admin/dashboard/patterns"
              className="flex flex-col items-center justify-center rounded-lg border border-dashed p-6 hover:border-primary hover:bg-accent transition-colors"
            >
              <Palette className="h-10 w-10 mb-2 text-muted-foreground" />
              <h3 className="font-semibold">Add Pattern</h3>
              <p className="text-xs text-muted-foreground text-center mt-1">
                Upload a new design pattern
              </p>
            </Link>

            <Link
              href="/admin/dashboard/configurations"
              className="flex flex-col items-center justify-center rounded-lg border border-dashed p-6 hover:border-primary hover:bg-accent transition-colors"
            >
              <BarChart3 className="h-10 w-10 mb-2 text-muted-foreground" />
              <h3 className="font-semibold">View Analytics</h3>
              <p className="text-xs text-muted-foreground text-center mt-1">
                Check user statistics
              </p>
            </Link>

            <Link
              href="/admin/dashboard/documentation"
              className="flex flex-col items-center justify-center rounded-lg border border-dashed p-6 hover:border-primary hover:bg-accent transition-colors"
            >
              <BookOpen className="h-10 w-10 mb-2 text-muted-foreground" />
              <h3 className="font-semibold">Documentation</h3>
              <p className="text-xs text-muted-foreground text-center mt-1">Read the admin guide</p>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
