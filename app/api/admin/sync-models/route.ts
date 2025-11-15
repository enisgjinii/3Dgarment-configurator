import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase/server';
import { Database } from '@/lib/supabase/types';

type ModelSetting = Database['public']['Tables']['model_settings']['Row'];

export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerClient();

    // Check if user is admin
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { data: adminData } = await supabase
      .from('admin_users')
      .select('*')
      .eq('user_id', user.id)
      .single();

    if (!adminData) {
      return NextResponse.json({ error: 'Unauthorized - Admin access required' }, { status: 403 });
    }

    // Instead of reading files from the filesystem, we'll use a different approach
    // This is because the files are now excluded from the serverless function bundle
    // We'll fetch existing models from the database
    const { data: existingModels, error: fetchError } = await supabase
      .from('model_settings')
      .select('*');

    if (fetchError) {
      return NextResponse.json(
        {
          error: 'Failed to fetch existing model settings',
          details: fetchError.message,
        },
        { status: 500 },
      );
    }

    // For this version, we'll just return the count of existing models
    // In a real implementation, you might want to sync with an external source
    const enabledModels = existingModels?.filter((model: ModelSetting) => model.is_enabled) || [];

    return NextResponse.json({
      success: true,
      count: enabledModels.length,
      total: existingModels?.length || 0,
      message: `Found ${enabledModels.length} enabled models out of ${existingModels?.length || 0} total models`,
    });
  } catch (error: any) {
    console.error('Sync models error:', error);
    return NextResponse.json(
      { error: 'Failed to sync models', details: error.message },
      { status: 500 },
    );
  }
}
