'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { AppSidebar } from '@/components/admin/app-sidebar';
import { AdminNavbar } from '@/components/admin/admin-navbar';
import { ToastProvider } from '@/components/admin/toast-provider';
import toast from 'react-hot-toast';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const supabase = createClient();
  const [sidebarCollapsed, setSidebarCollapsed] = React.useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('sidebarCollapsed') === 'true';
    }
    return false;
  });
  const [user, setUser] = React.useState<{ email?: string; name?: string; avatar_url?: string }>(
    {},
  );
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    const fetchUser = async () => {
      // Skip auth check on localhost
      const isLocalhost =
        typeof window !== 'undefined' &&
        (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

      if (isLocalhost) {
        setUser({
          email: 'dev@localhost',
          name: 'Local Developer',
          avatar_url: undefined,
        });
        setLoading(false);
        return;
      }

      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();
        if (user) {
          setUser({
            email: user.email,
            name: user.user_metadata?.full_name || user.email?.split('@')[0],
            avatar_url: user.user_metadata?.avatar_url || user.user_metadata?.picture,
          });
          localStorage.setItem('admin_email', user.email || '');
        } else {
          router.push('/admin');
        }
      } catch (error) {
        console.error('Error fetching user:', error);
        router.push('/admin');
      } finally {
        setLoading(false);
      }
    };
    fetchUser();
  }, [supabase, router]);

  const handleToggleSidebar = () => {
    const newState = !sidebarCollapsed;
    setSidebarCollapsed(newState);
    localStorage.setItem('sidebarCollapsed', String(newState));
  };

  const handleLogout = async () => {
    try {
      const response = await fetch('/api/auth/logout', {
        method: 'POST',
      });

      if (response.ok) {
        toast.success('Logged out successfully');
        localStorage.removeItem('admin_email');
        localStorage.removeItem('sidebarCollapsed');
        router.push('/admin');
      } else {
        toast.error('Failed to logout');
      }
    } catch (error) {
      console.error('Logout error:', error);
      toast.error('An error occurred during logout');
    }
  };

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="text-center space-y-4">
          <p className="text-sm text-muted-foreground">Loading admin panel...</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <ToastProvider />
      <div className="flex min-h-screen bg-background">
        {/* Desktop Sidebar */}
        <aside className="hidden md:flex sticky top-0 h-screen">
          <AppSidebar collapsed={sidebarCollapsed} />
        </aside>

        {/* Main Content */}
        <div className="flex flex-1 flex-col min-h-screen">
          <AdminNavbar
            user={user}
            onLogout={handleLogout}
            sidebarCollapsed={sidebarCollapsed}
            onToggleSidebar={handleToggleSidebar}
          />

          <main className="flex-1 overflow-auto bg-muted/5">
            <div className="container mx-auto p-4 md:p-6 lg:p-8 max-w-7xl">{children}</div>
          </main>
        </div>
      </div>
    </>
  );
}
