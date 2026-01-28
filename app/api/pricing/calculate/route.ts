import { NextRequest, NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase/server';

export async function POST(request: NextRequest) {
  try {
    const supabase = await createServerClient();
    const body = await request.json();

    const { modelId, sizeId, pocketId, patternId, colorId } = body;

    if (!modelId) {
      return NextResponse.json({ error: 'Model ID is required' }, { status: 400 });
    }

    // Get model base price
    const { data: model, error: _modelError } = await supabase
      .from('model_settings')
      .select('base_price, currency')
      .eq('model_id', modelId)
      .single();

    // Use default values if model not found (for dynamically generated model combinations)
    const DEFAULT_BASE_PRICE = 29.99;
    const DEFAULT_CURRENCY = 'AED';

    let basePrice = model?.base_price || DEFAULT_BASE_PRICE;
    let currency = model?.currency || DEFAULT_CURRENCY;
    let breakdown: { label: string; amount: number }[] = [
      { label: 'Base Price', amount: basePrice },
    ];

    // Add size modifier
    let sizeModifier = 0;
    if (sizeId) {
      const { data: size } = await supabase
        .from('size_options')
        .select('name, price_modifier')
        .eq('id', sizeId)
        .single();

      if (size && size.price_modifier) {
        sizeModifier = size.price_modifier;
        breakdown.push({ label: `Size: ${size.name}`, amount: sizeModifier });
      }
    }

    // Add pocket price
    let pocketPrice = 0;
    if (pocketId) {
      const { data: pocket } = await supabase
        .from('pocket_options')
        .select('name, price')
        .eq('id', pocketId)
        .single();

      if (pocket && pocket.price) {
        pocketPrice = 0; // Cost removed as per request
        breakdown.push({ label: `Pocket: ${pocket.name}`, amount: pocketPrice });
      }
    }

    // Add pattern price
    let patternPrice = 0;
    if (patternId) {
      const { data: pattern } = await supabase
        .from('design_patterns')
        .select('name, price')
        .eq('id', patternId)
        .single();

      if (pattern && pattern.price) {
        patternPrice = 0; // Cost removed as per request
        breakdown.push({ label: `Pattern: ${pattern.name}`, amount: patternPrice });
      }
    }

    // Add color price
    let colorPrice = 0;
    if (colorId) {
      const { data: color } = await supabase
        .from('design_colors')
        .select('name, price')
        .eq('id', colorId)
        .single();

      if (color && color.price) {
        colorPrice = 0; // Cost removed as per request
        breakdown.push({ label: `Color: ${color.name}`, amount: colorPrice });
      }
    }

    const subtotal = basePrice + sizeModifier + pocketPrice + patternPrice + colorPrice;
    const total = subtotal;

    return NextResponse.json({
      basePrice,
      sizeModifier,
      pocketPrice,
      patternPrice,
      colorPrice,
      subtotal,
      total,
      currency,
      breakdown,
    });
  } catch (error: any) {
    console.error('Error calculating price:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
