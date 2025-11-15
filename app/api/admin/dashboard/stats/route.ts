import { createServerClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const supabase = await createServerClient();

    // Check if user is admin
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data: adminUser } = await supabase
      .from('admin_users')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (!adminUser) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }

    // Fetch statistics in parallel
    const [modelsResult, patternsResult, configurationsResult, usersResult] = await Promise.all([
      // Total models (enabled)
      supabase.from('model_settings').select('id', { count: 'exact', head: true }).eq('is_enabled', true),
      
      // Active patterns
      supabase.from('design_patterns').select('id', { count: 'exact', head: true }).eq('is_active', true),
      
      // Total configurations
      supabase.from('user_configurations').select('id', { count: 'exact', head: true }),
      
      // Count unique users (by email) from configurations
      supabase.from('user_configurations').select('user_email'),
    ]);

    // Count unique user emails
    const uniqueUsers = new Set(
      usersResult.data?.filter(c => c.user_email).map(c => c.user_email)
    ).size;

    // Get previous month stats for comparison
    const lastMonth = new Date();
    lastMonth.setMonth(lastMonth.getMonth() - 1);

    const [prevModelsResult, prevPatternsResult, prevConfigsResult, prevUsersResult] = await Promise.all([
      supabase
        .from('model_settings')
        .select('id', { count: 'exact', head: true })
        .eq('is_enabled', true)
        .lte('created_at', lastMonth.toISOString()),
      
      supabase
        .from('design_patterns')
        .select('id', { count: 'exact', head: true })
        .eq('is_active', true)
        .lte('created_at', lastMonth.toISOString()),
      
      supabase
        .from('user_configurations')
        .select('id', { count: 'exact', head: true })
        .lte('created_at', lastMonth.toISOString()),
      
      supabase
        .from('user_configurations')
        .select('user_email')
        .lte('created_at', lastMonth.toISOString()),
    ]);

    const prevUniqueUsers = new Set(
      prevUsersResult.data?.filter(c => c.user_email).map(c => c.user_email)
    ).size;

    // Calculate differences
    const totalModels = modelsResult.count || 0;
    const totalPatterns = patternsResult.count || 0;
    const totalConfigurations = configurationsResult.count || 0;
    const activeUsers = uniqueUsers;

    const modelsDiff = totalModels - (prevModelsResult.count || 0);
    const patternsDiff = totalPatterns - (prevPatternsResult.count || 0);
    const configsDiff = totalConfigurations - (prevConfigsResult.count || 0);
    const usersDiff = activeUsers - prevUniqueUsers;
    const usersPercent = prevUniqueUsers > 0 
      ? Math.round(((activeUsers - prevUniqueUsers) / prevUniqueUsers) * 100)
      : 0;

    return NextResponse.json({
      stats: {
        totalModels,
        activePatterns: totalPatterns,
        configurations: totalConfigurations,
        activeUsers,
      },
      changes: {
        models: modelsDiff,
        patterns: patternsDiff,
        configurations: configsDiff,
        users: usersDiff,
        usersPercent,
      },
    });
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    return NextResponse.json(
      { error: 'Failed to fetch statistics' },
      { status: 500 }
    );
  }
}
