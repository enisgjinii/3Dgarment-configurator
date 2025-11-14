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

export default function DashboardPage() {
  // Mock dynamic data - in a real app, this would come from an API
  const [stats, setStats] = React.useState({
    totalModels: 24,
    activePatterns: 156,
    configurations: 2847,
    activeUsers: 1284,
  });

  const [recentActivity] = React.useState([
    {
      id: 1,
      type: 'model',
      title: 'New model uploaded',
      time: '2 minutes ago',
      icon: Package,
    },
    {
      id: 2,
      type: 'pattern',
      title: 'Pattern updated',
      time: '1 hour ago',
      icon: Palette,
    },
    {
      id: 3,
      type: 'config',
      title: 'Configuration saved',
      time: '3 hours ago',
      icon: Settings,
    },
    {
      id: 4,
      type: 'user',
      title: 'New user registered',
      time: '5 hours ago',
      icon: Users,
    },
  ]);

  const [systemStatus] = React.useState([
    { name: 'Database', status: 'operational', color: 'text-green-600' },
    { name: 'Storage', status: 'operational', color: 'text-green-600' },
    { name: 'API', status: 'operational', color: 'text-green-600' },
    { name: 'CDN', status: 'warning', color: 'text-yellow-600' },
  ]);

  // Simulate real-time updates
  React.useEffect(() => {
    const interval = setInterval(() => {
      setStats((prev) => ({
        ...prev,
        configurations: prev.configurations + Math.floor(Math.random() * 3),
        activeUsers: prev.activeUsers + Math.floor(Math.random() * 2),
      }));
    }, 30000); // Update every 30 seconds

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
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="transition-all hover:shadow-md">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Models</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.totalModels.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <TrendingUp className="h-3 w-3 text-green-600" />
              +2 from last month
            </p>
          </CardContent>
        </Card>

        <Card className="transition-all hover:shadow-md">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Patterns</CardTitle>
            <Palette className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.activePatterns.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <TrendingUp className="h-3 w-3 text-green-600" />
              +12 from last month
            </p>
          </CardContent>
        </Card>

        <Card className="transition-all hover:shadow-md">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Configurations</CardTitle>
            <Settings className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.configurations.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <TrendingUp className="h-3 w-3 text-green-600" />
              +573 from last month
            </p>
          </CardContent>
        </Card>

        <Card className="transition-all hover:shadow-md">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Users</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.activeUsers.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground flex items-center gap-1">
              <TrendingUp className="h-3 w-3 text-green-600" />
              +18% from last month
            </p>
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
            <div className="space-y-4">
              {recentActivity.map((activity) => {
                const Icon = activity.icon;
                return (
                  <div key={activity.id} className="flex items-start gap-4">
                    <div className="rounded-full bg-primary/10 p-2">
                      <Icon className="h-4 w-4 text-primary" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm font-medium">{activity.title}</p>
                      <p className="text-xs text-muted-foreground">{activity.time}</p>
                    </div>
                  </div>
                );
              })}
            </div>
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
