import { createServerClient, createAdminClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';

export async function GET() {
  try {
    const supabase = await createServerClient();

    // Check if user is admin
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data: adminCheck, error: adminError } = await supabase
      .from('admin_users')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (adminError || !adminCheck) {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    // Use admin client to fetch all users from auth.users
    const adminClient = await createAdminClient();
    const { data: authUsers, error: usersError } = await adminClient.auth.admin.listUsers();

    if (usersError) {
      console.error('Error fetching users:', usersError);
      return NextResponse.json({ error: 'Failed to fetch users' }, { status: 500 });
    }

    // Fetch admin_users to check admin status
    const { data: adminUsers, error: adminUsersError } = await supabase
      .from('admin_users')
      .select('user_id, email');

    if (adminUsersError) {
      console.error('Error fetching admin users:', adminUsersError);
    }

    const adminUserIds = new Set((adminUsers || []).map((au) => au.user_id));

    // Map auth users to our User interface
    const users = (authUsers?.users || []).map((authUser) => ({
      id: authUser.id,
      email: authUser.email || 'No email',
      created_at: authUser.created_at,
      last_sign_in_at: authUser.last_sign_in_at || undefined,
      is_admin: adminUserIds.has(authUser.id),
      is_enabled: !authUser.banned_until, // User is enabled if not banned
    }));

    return NextResponse.json({ users });
  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const supabase = await createServerClient();
    const { userId, action, value } = await request.json();

    // Check if user is admin
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data: adminCheck, error: adminError } = await supabase
      .from('admin_users')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (adminError || !adminCheck) {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }

    const adminClient = await createAdminClient();

    if (action === 'toggle_status') {
      // Enable/disable user by banning or unbanning
      const { error: updateError } = await adminClient.auth.admin.updateUserById(userId, {
        ban_duration: value ? 'none' : '876000h', // If enabling, unban; if disabling, ban for ~100 years
      });

      if (updateError) {
        console.error('Error updating user status:', updateError);
        return NextResponse.json({ error: 'Failed to update user status' }, { status: 500 });
      }
    } else if (action === 'toggle_admin') {
      // Get user email first
      const { data: authUser, error: fetchError } =
        await adminClient.auth.admin.getUserById(userId);

      if (fetchError || !authUser) {
        return NextResponse.json({ error: 'User not found' }, { status: 404 });
      }

      if (value) {
        // Grant admin privileges - add to admin_users table
        const { error: insertError } = await supabase.from('admin_users').insert({
          user_id: userId,
          email: authUser.user.email || '',
          role: 'admin',
        });

        if (insertError) {
          // If already exists, ignore the error
          if (insertError.code !== '23505') {
            // 23505 is unique violation
            console.error('Error granting admin:', insertError);
            return NextResponse.json(
              { error: 'Failed to grant admin privileges' },
              { status: 500 },
            );
          }
        }
      } else {
        // Revoke admin privileges - remove from admin_users table
        const { error: deleteError } = await supabase
          .from('admin_users')
          .delete()
          .eq('user_id', userId);

        if (deleteError) {
          console.error('Error revoking admin:', deleteError);
          return NextResponse.json({ error: 'Failed to revoke admin privileges' }, { status: 500 });
        }
      }
    } else {
      return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
