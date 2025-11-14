"use client"

import * as React from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  LayoutDashboard,
  Shirt,
  Palette,
  Settings,
  FileText,
  PanelLeftClose,
  PanelLeft,
  BookOpen,
  Users,
  Package,
} from "lucide-react"
import { cn } from "@/lib/utils"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"

const navigation = [
  {
    title: "Dashboard",
    href: "/admin/dashboard",
    icon: LayoutDashboard,
  },
  {
    title: "Models",
    href: "/admin/dashboard/models",
    icon: Shirt,
  },
  {
    title: "Patterns",
    href: "/admin/dashboard/patterns",
    icon: Palette,
  },
  {
    title: "Configurations",
    href: "/admin/dashboard/configurations",
    icon: Settings,
  },
  {
    title: "Documentation",
    href: "/admin/dashboard/documentation",
    icon: BookOpen,
  },
]

interface AppSidebarProps {
  collapsed: boolean
  onToggle: () => void
}

export function AppSidebar({ collapsed, onToggle }: AppSidebarProps) {
  const pathname = usePathname()

  return (
    <TooltipProvider>
      <div
        className={cn(
          "relative flex flex-col border-r bg-card/50 backdrop-blur supports-[backdrop-filter]:bg-card/50 shadow-sm transition-all duration-300 ease-in-out",
          collapsed ? "w-16" : "w-64"
        )}
      >
      {/* Header with Logo and Toggle */}
      <div className="flex h-16 items-center justify-between px-3 border-b bg-muted/30 backdrop-blur">
        {!collapsed && (
          <Link href="/admin/dashboard" className="flex items-center space-x-2 hover:opacity-80 transition-opacity">
            <div className="rounded-lg bg-primary p-1.5 shadow-sm">
              <Package className="h-5 w-5 text-primary-foreground" />
            </div>
            <div className="flex flex-col">
              <span className="font-bold text-sm">3D Garment</span>
              <span className="text-xs text-muted-foreground">Admin Panel</span>
            </div>
          </Link>
        )}
        {collapsed && (
          <Link href="/admin/dashboard" className="flex items-center justify-center w-full hover:opacity-80 transition-opacity">
            <div className="rounded-lg bg-primary p-1.5 shadow-sm">
              <Package className="h-5 w-5 text-primary-foreground" />
            </div>
          </Link>
        )}
        
        {/* Collapse Toggle Button - Top Right */}
        <Button
          variant="ghost"
          size="icon"
          onClick={onToggle}
          className={cn(
            "h-8 w-8 shrink-0 hover:bg-accent hover:text-accent-foreground transition-colors",
            collapsed && "mx-auto"
          )}
        >
          {collapsed ? (
            <PanelLeft className="h-4 w-4" />
          ) : (
            <PanelLeftClose className="h-4 w-4" />
          )}
        </Button>
      </div>

      {/* Navigation */}
      <ScrollArea className="flex-1 py-4">
        <nav className="space-y-1 px-3">
          {navigation.map((item) => {
              const isActive = pathname === item.href
              const Icon = item.icon

              const linkContent = (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "group flex items-center rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200 hover:scale-[1.02]",
                    isActive
                      ? "bg-primary text-primary-foreground shadow-sm shadow-primary/20"
                      : "text-muted-foreground hover:bg-accent hover:text-accent-foreground hover:shadow-sm",
                    collapsed && "justify-center px-2"
                  )}
                >
                  <Icon className={cn("h-5 w-5 shrink-0 transition-colors", !collapsed && "mr-3")} />
                  {!collapsed && (
                    <span className="truncate">{item.title}</span>
                  )}
                  {!collapsed && isActive && (
                    <div className="ml-auto h-1.5 w-1.5 rounded-full bg-primary-foreground animate-pulse" />
                  )}
                </Link>
              )

              if (collapsed) {
                return (
                  <Tooltip key={item.href} delayDuration={0}>
                    <TooltipTrigger asChild>{linkContent}</TooltipTrigger>
                    <TooltipContent side="right">
                      <p>{item.title}</p>
                    </TooltipContent>
                  </Tooltip>
                )
              }

              return linkContent
            })}
        </nav>

        {!collapsed && (
          <>
            <Separator className="my-4 mx-3" />
            
            {/* Additional Info Section */}
            <div className="px-3 py-2">
              <div className="rounded-lg bg-muted/50 p-3 space-y-2">
                <p className="text-xs font-semibold">Quick Stats</p>
                <div className="space-y-1.5 text-xs text-muted-foreground">
                  <div className="flex justify-between">
                    <span>Models</span>
                    <span className="font-medium">24</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Patterns</span>
                    <span className="font-medium">156</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Configs</span>
                    <span className="font-medium">2.8k</span>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </ScrollArea>

      {/* Footer Info */}
      {!collapsed && (
        <div className="border-t p-3 bg-muted/20">
          <p className="text-xs text-center text-muted-foreground">
            v1.0.0 • Next.js 16
          </p>
        </div>
      )}
    </div>
    </TooltipProvider>
  )
}
