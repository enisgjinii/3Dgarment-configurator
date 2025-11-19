import { createServerClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

/**
 * Check if the current request is authorized to access admin resources.
 * In localhost, this always returns true (bypasses auth).
 * In production, validates user authentication and admin status.
 */
export async function checkAdminAuth(request: Request) {
  const url = new URL(request.url);
  const isLocalhost = url.hostname === 'localhost' || url.hostname === '127.0.0.1';

  // Skip auth in localhost development
  if (isLocalhost) {
    return { authorized: true, supabase: await createServerClient() };
  }

  // Production: check authentication
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return {
      authorized: false,
      response: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }),
    };
  }

  const { data: adminUser } = await supabase
    .from('admin_users')
    .select('id')
    .eq('user_id', user.id)
    .single();

  if (!adminUser) {
    return {
      authorized: false,
      response: NextResponse.json({ error: 'Forbidden - Admin access required' }, { status: 403 }),
    };
  }

  return { authorized: true, supabase, user };
}
