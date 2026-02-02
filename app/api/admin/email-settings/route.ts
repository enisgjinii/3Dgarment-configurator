import { NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase/server';
import nodemailer from 'nodemailer';

export async function POST(request: Request) {
  try {
    const settings = await request.json();

    // Validate required SMTP fields
    const requiredFields = ['smtp_host', 'smtp_port', 'smtp_user', 'smtp_pass', 'smtp_from'];
    const missingFields = requiredFields.filter((field) => !settings[field]);

    if (missingFields.length > 0) {
      return NextResponse.json(
        { error: `Missing required fields: ${missingFields.join(', ')}` },
        { status: 400 },
      );
    }

    // Test the SMTP connection first
    const transporter = nodemailer.createTransport({
      host: settings.smtp_host,
      port: parseInt(settings.smtp_port),
      secure: settings.smtp_port === '465', // true for 465, false for other ports
      auth: {
        user: settings.smtp_user,
        pass: settings.smtp_pass,
      },
    });

    await transporter.verify();

    // Try to save to database, but don't fail if table doesn't exist
    let dbError = null;
    try {
      const supabase = await createServerClient();

      // Check if table exists by trying to query it
      const { data: existingSettings, error: checkError } = await (supabase as any)
        .from('email_settings')
        .select('id')
        .eq('is_active', true)
        .single();

      if (!checkError) {
        // Table exists, proceed with save including branding fields
        const updateData = {
          smtp_host: settings.smtp_host,
          smtp_port: parseInt(settings.smtp_port),
          smtp_user: settings.smtp_user,
          smtp_pass: settings.smtp_pass,
          smtp_from: settings.smtp_from,
          app_url: settings.app_url,
          // Branding fields
          company_name: settings.company_name || 'Garment Configurator',
          company_logo_url: settings.company_logo_url || null,
          primary_color: settings.primary_color || '#8B5CF6',
          secondary_color: settings.secondary_color || '#EC4899',
          footer_text: settings.footer_text || 'Thank you for using our service.',
          support_email: settings.support_email || null,
          support_phone: settings.support_phone || null,
          order_email_subject: settings.order_email_subject || 'Order Confirmation #{{orderId}}',
          design_save_email_subject: settings.design_save_email_subject || 'Your Garment Design Has Been Saved!',
          updated_at: new Date().toISOString(),
        };

        const insertData = {
          ...updateData,
          is_active: true,
        };
        delete (insertData as any).updated_at;

        if (existingSettings) {
          // Update existing settings
          const { error } = await (supabase as any)
            .from('email_settings')
            .update(updateData)
            .eq('id', existingSettings.id);

          if (error) throw error;
        } else {
          // Insert new settings
          const { error } = await (supabase as any).from('email_settings').insert(insertData);

          if (error) throw error;
        }
      }
    } catch (error: any) {
      dbError = error;
      console.log('Database table not available, settings validated but not saved:', error.message);
    }

    return NextResponse.json({
      success: true,
      message:
        'Email settings saved successfully! ' +
        (dbError
          ? '(Database not available - please run the email branding migration)'
          : '(Settings saved to database)'),
    });
  } catch (error: any) {
    console.error('Email settings error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to save email settings' },
      { status: 500 },
    );
  }
}

export async function GET() {
  try {
    // Try to get from database first
    try {
      const supabase = await createServerClient();

      const { data, error } = await supabase
        .from('email_settings')
        .select('*')
        .eq('is_active', true)
        .single();

      if (!error && data && typeof data === 'object' && 'smtp_pass' in data) {
        const { smtp_pass, ...settingsWithoutPassword } = data as any;
        return NextResponse.json({
          success: true,
          data: settingsWithoutPassword,
        });
      }
    } catch (dbError) {
      console.log('Database table not available, checking environment variables');
    }

    // Fallback to environment variables
    const envSettings = {
      smtp_host: process.env.SMTP_HOST || 'smtp.gmail.com',
      smtp_port: parseInt(process.env.SMTP_PORT || '587'),
      smtp_user: process.env.SMTP_USER || '',
      smtp_from: process.env.SMTP_FROM || '"Garment Configurator" <noreply@yourdomain.com>',
      app_url: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
      // Default branding
      company_name: 'Garment Configurator',
      company_logo_url: '',
      primary_color: '#8B5CF6',
      secondary_color: '#EC4899',
      footer_text: 'Thank you for using our service. Need help? Contact our support team.',
      support_email: '',
      support_phone: '',
      order_email_subject: 'Order Confirmation #{{orderId}}',
      design_save_email_subject: 'Your Garment Design Has Been Saved!',
      is_active: true,
    };

    return NextResponse.json({
      success: true,
      data: envSettings,
      note: 'Using environment variables (database table not available)',
    });
  } catch (error: any) {
    console.error('Get email settings error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to get email settings' },
      { status: 500 },
    );
  }
}
