import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/server';

export async function POST() {
  try {
    const supabase = await createAdminClient();

    // Create a public bucket named 'models' if it doesn't exist
    const { data, error } = await supabase.storage.createBucket('models', {
      public: true,
    });

    if (error && !/Bucket already exists/.test(error.message || '')) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, data: data || null });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
