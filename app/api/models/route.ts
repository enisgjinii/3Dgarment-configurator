import fs from 'fs';
import path from 'path';
import { NextResponse } from 'next/server';
import supabaseServer from '@/lib/supabase-server';

async function readLocalModelsData() {
  const jsonPath = path.join(process.cwd(), 'public', 'models-data.json');
  try {
    const raw = fs.readFileSync(jsonPath, 'utf-8');
    return JSON.parse(raw);
  } catch (err) {
    return { metadata: { totalModels: 0, generatedAt: null, categories: {} }, models: [] };
  }
}

export async function GET() {
  const local = await readLocalModelsData();

  // Query Supabase for model settings and active patterns
  let settings = [] as any[];
  let patterns = [] as any[];
   let colors = [] as any[];

  try {
    const { data: sData, error: sError } = await supabaseServer
      .from('model_settings')
      .select('model_id,model_name,category,is_enabled,is_trashed')
      .eq('is_trashed', false);
    if (sError) {
      // eslint-disable-next-line no-console
      console.warn('Supabase model_settings error', sError.message || sError);
    } else if (sData) {
      settings = sData as any[];
    }

    const { data: pData, error: pError } = await supabaseServer
      .from('design_patterns')
      .select('id,name,category,texture_url,thumbnail_url,is_active')
      .eq('is_active', true);
    if (pError) {
      // eslint-disable-next-line no-console
      console.warn('Supabase design_patterns error', pError.message || pError);
    } else if (pData) {
      patterns = pData as any[];
    }

     const { data: cData, error: cError } = await supabaseServer
       .from('design_colors')
       .select('id,name,hex,category,is_active')
       .eq('is_active', true);
     if (cError) {
       // eslint-disable-next-line no-console
       console.warn('Supabase design_colors error', cError.message || cError);
     } else if (cData) {
       colors = cData as any[];
     }
  } catch (err) {
    // eslint-disable-next-line no-console
    console.warn('Supabase request failed', err);
  }

  // Build lookup for quick mapping by filename/model_id
  const settingsLookup: Record<string, any> = {};
    settings.forEach((s) => {
    // The schema uses model_id (text). We assume `model_id` maps to filename
    settingsLookup[s.model_id] = s;
  });

  // Merge local models with settings
  const mergedModels = (local.models || []).map((m: any) => {
    const setting = settingsLookup[m.filename] || null;
    return {
      ...m,
      is_enabled: setting ? !!setting.is_enabled : true,
      model_setting: setting,
    };
  });

  const payload = {
    metadata: local.metadata || {},
    models: mergedModels,
    patterns,
     colors,
    settings,
  };

  return NextResponse.json(payload, { status: 200 });
}
