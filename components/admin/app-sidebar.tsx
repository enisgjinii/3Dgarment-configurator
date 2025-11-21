'use client';

import * as React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Shirt,
  Palette,
  Settings,
  BookOpen,
  Users,
  Package,
  Droplet,
  Mail,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

const navigation = [
  {
    title: 'Dashboard',
    href: '/admin/dashboard',
    icon: LayoutDashboard,
    description: 'View overview and quick stats',
  },
  {
    title: 'Models',
    href: '/admin/dashboard/models',
    icon: Shirt,
    description: 'Manage 3D garment models',
  },
  {
    title: 'Users',
    href: '/admin/dashboard/users',
    icon: Users,
    description: 'View and manage user accounts',
  },
  {
    title: 'Patterns',
    href: '/admin/dashboard/patterns',
    icon: Palette,
    description: 'Configure design patterns',
  },
  {
    title: 'Colors',
    href: '/admin/dashboard/colors',
    icon: Droplet,
    description: 'Manage color palettes',
  },
  {
    title: 'Pockets',
    href: '/admin/dashboard/pockets',
    icon: Package,
    description: 'Manage pocket options and pricing',
  },
  {
    title: 'Sizes',
    href: '/admin/dashboard/sizes',
    icon: Settings,
    description: 'Manage size options and pricing',
  },
  {
    title: 'Configurations',
    href: '/admin/dashboard/configurations',
    icon: Settings,
    description: 'View saved user designs',
  },
  {
    title: 'Email Settings',
    href: '/admin/dashboard/email-settings',
    icon: Mail,
    description: 'Configure SMTP email settings',
  },
  {
    title: 'Documentation',
    href: '/admin/dashboard/documentation',
    icon: BookOpen,
    description: 'View API and system documentation',
  },
];

interface AppSidebarProps {
  collapsed: boolean;
}

export function AppSidebar({ collapsed }: AppSidebarProps) {
  const pathname = usePathname();

  return (
    <TooltipProvider>
      <div
        className={cn(
          'relative flex flex-col border-r bg-card/50 backdrop-blur supports-[backdrop-filter]:bg-card/50 shadow-sm transition-all duration-300 ease-in-out',
          collapsed ? 'w-16' : 'w-64',
        )}
      >
        {/* Header with Logo */}
        <div className="flex h-16 items-center justify-center px-3 border-b bg-muted/30 backdrop-blur">
          {!collapsed && (
            <Tooltip delayDuration={1000}>
              <TooltipTrigger asChild>
                <Link
                  href="/admin/dashboard"
                  className="flex items-center space-x-2 hover:opacity-80 transition-opacity"
                >
                  <div className="rounded-lg bg-primary p-1.5 shadow-sm">
                    <Package className="h-5 w-5 text-primary-foreground" />
                  </div>
                  <div className="flex flex-col">
                    <span className="font-bold text-sm">3D Garment</span>
                    <span className="text-xs text-muted-foreground">Admin Panel</span>
                  </div>
                </Link>
              </TooltipTrigger>
              <TooltipContent side="bottom" align="center">
                <div className="text-center">
                  <p className="font-medium">3D Garment Admin</p>
                  <p className="text-xs text-muted-foreground">Return to dashboard</p>
                </div>
              </TooltipContent>
            </Tooltip>
          )}
          {collapsed && (
            <Tooltip delayDuration={0}>
              <TooltipTrigger asChild>
                <Link
                  href="/admin/dashboard"
                  className="flex items-center justify-center w-full hover:opacity-80 transition-opacity"
                >
                  <div className="rounded-lg bg-primary p-1.5 shadow-sm">
                    <Package className="h-5 w-5 text-primary-foreground" />
                  </div>
                </Link>
              </TooltipTrigger>
              <TooltipContent side="right" align="center">
                <div className="text-center">
                  <p className="font-medium">3D Garment Admin</p>
                  <p className="text-xs text-muted-foreground">Return to dashboard</p>
                </div>
              </TooltipContent>
            </Tooltip>
          )}
        </div>

        {/* Navigation */}
        <ScrollArea className="flex-1 py-4">
          <nav className="space-y-1 px-3">
            {navigation.map((item) => {
              const isActive = pathname === item.href;
              const Icon = item.icon;

              const linkContent = (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'group flex items-center rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200 hover:scale-[1.02]',
                    isActive
                      ? 'bg-primary text-primary-foreground shadow-sm shadow-primary/20'
                      : 'text-muted-foreground hover:bg-accent hover:text-accent-foreground hover:shadow-sm',
                    collapsed && 'justify-center px-2',
                  )}
                >
                  <Icon
                    className={cn('h-5 w-5 shrink-0 transition-colors', !collapsed && 'mr-3')}
                  />
                  {!collapsed && <span className="truncate">{item.title}</span>}
                  {!collapsed && isActive && (
                    // Static active indicator (non-animated) to avoid resembling a loading spinner
                    <div
                      className="ml-auto h-2 w-2 rounded-full bg-accent-foreground"
                      aria-hidden="true"
                      title="Active"
                    />
                  )}
                </Link>
              );

              // Always wrap in tooltip for both collapsed and expanded states
              return (
                <Tooltip key={item.href} delayDuration={collapsed ? 0 : 500}>
                  <TooltipTrigger asChild>{linkContent}</TooltipTrigger>
                  <TooltipContent
                    side={collapsed ? 'right' : 'top'}
                    align={collapsed ? 'center' : 'start'}
                  >
                    <div className="text-center">
                      <p className="font-medium">{item.title}</p>
                      <p className="text-xs text-muted-foreground">{item.description}</p>
                    </div>
                  </TooltipContent>
                </Tooltip>
              );
            })}
          </nav>

          {!collapsed && <></>}
        </ScrollArea>

        {/* Footer Info */}
        {!collapsed && (
          <Tooltip delayDuration={1000}>
            <TooltipTrigger asChild>
              <div className="border-t p-3 bg-muted/20 cursor-default">
                <p className="text-xs text-center text-muted-foreground">v1.0.0 • Next.js 16</p>
              </div>
            </TooltipTrigger>
            <TooltipContent side="top" align="center">
              <div className="text-center">
                <p className="font-medium">System Information</p>
                <p className="text-xs text-muted-foreground">Version: 1.0.0 • Next.js 16</p>
              </div>
            </TooltipContent>
          </Tooltip>
        )}
        {collapsed && (
          <Tooltip delayDuration={0}>
            <TooltipTrigger asChild>
              <div className="border-t p-2 bg-muted/20 cursor-default">
                <p className="text-xs text-center text-muted-foreground">v1.0.0</p>
              </div>
            </TooltipTrigger>
            <TooltipContent side="right" align="center">
              <div className="text-center">
                <p className="font-medium">System Information</p>
                <p className="text-xs text-muted-foreground">Version: 1.0.0 • Next.js 16</p>
              </div>
            </TooltipContent>
          </Tooltip>
        )}
      </div>
    </TooltipProvider>
  );
}
