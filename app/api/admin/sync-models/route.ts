import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase/server';
import fs from 'fs/promises';
import path from 'path';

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

    // Read model files from the public directory
    const modelsDir = path.join(process.cwd(), 'public', 'models');

    let modelFiles: string[] = [];
    try {
      modelFiles = await fs.readdir(modelsDir);
    } catch (err) {
      return NextResponse.json(
        {
          error: 'Models directory not found',
          details: 'Ensure public/models directory exists',
        },
        { status: 500 },
      );
    }

    // Filter for .glb files
    const glbFiles = modelFiles.filter((file) => file.endsWith('.glb'));

    // Prepare model data
    const modelsToInsert = glbFiles.map((filename) => {
      const modelId = filename.replace('.glb', '');
      const parts = modelId.split('_');

      // Try to determine category from filename
      let category = 'garment';
      if (modelId.toLowerCase().includes('shirt') || modelId.toLowerCase().includes('top')) {
        category = 'tops';
      } else if (
        modelId.toLowerCase().includes('pant') ||
        modelId.toLowerCase().includes('trouser')
      ) {
        category = 'bottoms';
      } else if (
        modelId.toLowerCase().includes('jacket') ||
        modelId.toLowerCase().includes('coat')
      ) {
        category = 'outerwear';
      } else if (
        modelId.toLowerCase().includes('dress') ||
        modelId.toLowerCase().includes('skirt')
      ) {
        category = 'dresses';
      }

      return {
        model_id: modelId,
        model_name: modelId.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase()),
        category,
        is_enabled: true,
      };
    });

    // Insert or update models in database
    let insertedCount = 0;
    for (const model of modelsToInsert) {
      const { error } = await supabase.from('model_settings').upsert(model, {
        onConflict: 'model_id',
        ignoreDuplicates: false,
      });

      if (!error) {
        insertedCount++;
      }
    }

    return NextResponse.json({
      success: true,
      count: insertedCount,
      total: glbFiles.length,
      message: `Synced ${insertedCount} models successfully`,
    });
  } catch (error: any) {
    console.error('Sync models error:', error);
    return NextResponse.json(
      { error: 'Failed to sync models', details: error.message },
      { status: 500 },
    );
  }
}
