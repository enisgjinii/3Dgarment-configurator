import { NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase/server';

export async function GET() {
  try {
    const supabase = await createServerClient();

    // Query active models
    const { data, error } = await supabase
      .from('model_settings')
      .select('model_id')
      .eq('is_enabled', true)
      .eq('is_trashed', false);

    if (error) {
      console.error('Error fetching active models:', error);
      return NextResponse.json({ error: 'Failed to fetch active models' }, { status: 500 });
    }

    const modelIds = Array.isArray(data) ? data.map((r: any) => r.model_id) : [];

    return NextResponse.json({ models: modelIds });
  } catch (err: any) {
    console.error('GET /api/models/active error:', err);
    return NextResponse.json({ error: err.message || 'Internal error' }, { status: 500 });
  }
}
