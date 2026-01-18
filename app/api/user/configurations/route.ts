import { NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase/server';
import { sendDesignConfirmationEmail } from '@/lib/email-sender';

export async function POST(request: Request) {
  try {
    const supabase = await createServerClient();

    const body = await request.json();
    console.log('Received body:', body);

    const {
      user_email,
      first_name,
      last_name,
      model_id,
      configuration,
      screenshot_url,
      json_data,
      png_data,
    } = body;

    // Validate required fields
    if (!model_id || !configuration) {
      console.error('Missing required fields:', { model_id, configuration });
      return NextResponse.json(
        { error: 'Missing required fields: model_id and configuration' },
        { status: 400 },
      );
    }

    // Create a session ID if no email provided
    const sessionId = user_email
      ? null
      : `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    // Insert the configuration
    const { data, error } = await supabase.from('user_configurations').insert({
      user_email: user_email || null,
      first_name: first_name || null,
      last_name: last_name || null,
      session_id: sessionId,
      model_id,
      configuration,
      screenshot_url: screenshot_url || null,
      created_at: new Date().toISOString(),
    } as any);

    if (error) {
      console.error('Error saving configuration:', error);
      return NextResponse.json({ error: 'Failed to save configuration' }, { status: 500 });
    }

    // Send confirmation email if user provided email
    if (user_email) {
      await sendDesignConfirmationEmail(user_email, {
        firstName: first_name,
        lastName: last_name,
        modelId: model_id,
        jsonData: json_data || JSON.stringify(configuration, null, 2),
        pngBuffer: png_data,
      });
    }

    return NextResponse.json({
      success: true,
      data: {
        message: 'Configuration saved successfully',
        user_email: user_email || null,
        first_name: first_name || null,
        last_name: last_name || null,
        session_id: sessionId,
        model_id,
        created_at: new Date().toISOString(),
      },
    });
  } catch (error: any) {
    console.error('POST /api/user/configurations error:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}

export async function GET() {
  try {
    const supabase = await createServerClient();

    // This endpoint could be used to fetch user configurations
    // For now, we'll just return a placeholder
    return NextResponse.json({
      message: 'GET endpoint not implemented for user configurations',
      status: 'placeholder',
    });
  } catch (error: any) {
    console.error('GET /api/user/configurations error:', error);
    return NextResponse.json({ error: error.message || 'Internal server error' }, { status: 500 });
  }
}
