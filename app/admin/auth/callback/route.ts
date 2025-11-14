import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get('code');

  if (code) {
    try {
      const cookieStore = await cookies();

      const supabase = createServerClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
        {
          cookies: {
            getAll() {
              return cookieStore.getAll();
            },
            setAll(cookiesToSet) {
              try {
                cookiesToSet.forEach(({ name, value, options }) => {
                  cookieStore.set(name, value, options);
                });
              } catch (error) {
                // Handle cookie setting errors
              }
            },
          },
        },
      );

      await supabase.auth.exchangeCodeForSession(code);

      // Get the user
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user) {
        console.error('Error getting user:', userError);
        return NextResponse.redirect(new URL('/admin?error=auth_failed', requestUrl.origin));
      }

      // Check if user is admin
      const { data: adminData, error: adminError } = await supabase
        .from('admin_users')
        .select('*')
        .eq('user_id', user.id)
        .single();

      // If there's an error checking admin status (e.g., table doesn't exist)
      if (adminError && adminError.code !== 'PGRST116') {
        console.error('Error checking admin status:', adminError);
        return NextResponse.redirect(
          new URL(
            '/admin?error=setup_required&message=Please run the database schema first',
            requestUrl.origin,
          ),
        );
      }

      if (!adminData) {
        // Try to auto-add user to admin_users if it's their first Google login
        const { error: insertError } = await supabase.from('admin_users').insert({
          user_id: user.id,
          email: user.email || '',
          role: 'admin',
        });

        if (insertError) {
          console.error('Error inserting admin user:', insertError);
          // If insert fails, they're not authorized
          await supabase.auth.signOut();
          return NextResponse.redirect(
            new URL(
              '/admin?error=setup_required&message=Please run the database schema and add yourself as admin',
              requestUrl.origin,
            ),
          );
        }
      }

      // Success - redirect to dashboard
      return NextResponse.redirect(new URL('/admin/dashboard', requestUrl.origin));
    } catch (error) {
      console.error('Callback error:', error);
      return NextResponse.redirect(
        new URL(
          '/admin?error=callback_failed&message=An error occurred during authentication',
          requestUrl.origin,
        ),
      );
    }
  }

  // Return the user to an error page with instructions
  return NextResponse.redirect(new URL('/admin?error=auth_failed', requestUrl.origin));
}
