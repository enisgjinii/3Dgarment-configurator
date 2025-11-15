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

    // Fetch recent activities from multiple sources
    const [recentConfigs, recentModels, recentPatterns] = await Promise.all([
      // Recent configurations
      supabase
        .from('user_configurations')
        .select('id, created_at, model_id, user_email')
        .order('created_at', { ascending: false })
        .limit(5),
      
      // Recently added/updated models
      supabase
        .from('model_settings')
        .select('id, model_name, created_at, updated_at')
        .order('created_at', { ascending: false })
        .limit(5),
      
      // Recently added/updated patterns
      supabase
        .from('design_patterns')
        .select('id, name, created_at, updated_at')
        .order('created_at', { ascending: false })
        .limit(5),
    ]);

    // Combine and format activities
    const activities = [];

    // Add configuration activities
    if (recentConfigs.data) {
      recentConfigs.data.slice(0, 2).forEach((config) => {
        activities.push({
          id: config.id,
          type: 'config',
          title: 'Configuration saved',
          description: config.user_email || 'Anonymous user',
          time: config.created_at,
          icon: 'Settings',
        });
      });
    }

    // Add model activities
    if (recentModels.data) {
      recentModels.data.slice(0, 2).forEach((model) => {
        const isNew = new Date(model.created_at).getTime() === new Date(model.updated_at).getTime();
        activities.push({
          id: model.id,
          type: 'model',
          title: isNew ? 'New model uploaded' : 'Model updated',
          description: model.model_name,
          time: isNew ? model.created_at : model.updated_at,
          icon: 'Package',
        });
      });
    }

    // Add pattern activities
    if (recentPatterns.data) {
      recentPatterns.data.slice(0, 2).forEach((pattern) => {
        const isNew = new Date(pattern.created_at).getTime() === new Date(pattern.updated_at).getTime();
        activities.push({
          id: pattern.id,
          type: 'pattern',
          title: isNew ? 'New pattern added' : 'Pattern updated',
          description: pattern.name,
          time: isNew ? pattern.created_at : pattern.updated_at,
          icon: 'Palette',
        });
      });
    }

    // Sort by time and take top 10
    activities.sort((a, b) => new Date(b.time).getTime() - new Date(a.time).getTime());
    const topActivities = activities.slice(0, 10);

    // Format relative time
    const formatRelativeTime = (timestamp: string) => {
      const now = new Date();
      const past = new Date(timestamp);
      const diffInSeconds = Math.floor((now.getTime() - past.getTime()) / 1000);

      if (diffInSeconds < 60) return `${diffInSeconds} seconds ago`;
      if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} minutes ago`;
      if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} hours ago`;
      return `${Math.floor(diffInSeconds / 86400)} days ago`;
    };

    return NextResponse.json({
      activities: topActivities.map((activity) => ({
        ...activity,
        timeFormatted: formatRelativeTime(activity.time),
      })),
    });
  } catch (error) {
    console.error('Error fetching dashboard activity:', error);
    return NextResponse.json(
      { error: 'Failed to fetch activity' },
      { status: 500 }
    );
  }
}
