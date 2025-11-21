// Simplified storage route - replace app/api/admin/storage/route.ts with this
import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export async function POST() {
  try {
    // Create admin client directly
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
    );

    // Create bucket with minimal config
    const { data, error } = await supabase.storage.createBucket('models', {
      public: true,
    });

    if (error && !error.message.includes('already exists')) {
      console.error('Bucket creation error:', error);
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: error?.message.includes('already exists')
        ? 'Bucket already exists'
        : 'Bucket created',
      data: data,
    });
  } catch (err: any) {
    console.error('Storage route error:', err);
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
