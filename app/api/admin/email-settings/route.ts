import { NextResponse } from 'next/server';
import { checkAdminAuth } from '@/lib/admin-auth';
import { createServerClient } from '@/lib/supabase/server';

const DEFAULT_EMAIL_SETTINGS = {
  smtp_host: '',
  smtp_port: '587',
  smtp_user: '',
  smtp_from: '',
  app_url: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
  company_name: 'Garment Configurator',
  company_logo_url: '',
  primary_color: '#8B5CF6',
  secondary_color: '#EC4899',
  footer_text: 'Thank you for using our service. Need help? Contact our support team.',
  support_email: '',
  support_phone: '',
  order_email_subject: 'Order Confirmation #{{orderId}}',
  design_save_email_subject: 'Your Garment Design Has Been Saved!',
};

type StoredEmailSettings = Partial<typeof DEFAULT_EMAIL_SETTINGS> & {
  id?: string | number;
  smtp_pass?: string | null;
  smtp_port?: string | number | null;
};

function readString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function toPublicSettings(settings?: StoredEmailSettings | null) {
  return {
    smtp_host: readString(settings?.smtp_host),
    smtp_port: String(settings?.smtp_port ?? DEFAULT_EMAIL_SETTINGS.smtp_port),
    smtp_user: readString(settings?.smtp_user),
    smtp_from: readString(settings?.smtp_from),
    app_url: readString(settings?.app_url) || DEFAULT_EMAIL_SETTINGS.app_url,
    company_name: readString(settings?.company_name) || DEFAULT_EMAIL_SETTINGS.company_name,
    company_logo_url: readString(settings?.company_logo_url),
    primary_color: readString(settings?.primary_color) || DEFAULT_EMAIL_SETTINGS.primary_color,
    secondary_color:
      readString(settings?.secondary_color) || DEFAULT_EMAIL_SETTINGS.secondary_color,
    footer_text: readString(settings?.footer_text) || DEFAULT_EMAIL_SETTINGS.footer_text,
    support_email: readString(settings?.support_email),
    support_phone: readString(settings?.support_phone),
    order_email_subject:
      readString(settings?.order_email_subject) || DEFAULT_EMAIL_SETTINGS.order_email_subject,
    design_save_email_subject:
      readString(settings?.design_save_email_subject) ||
      DEFAULT_EMAIL_SETTINGS.design_save_email_subject,
  };
}

function buildMeta(settings?: StoredEmailSettings | null, source: 'database' | 'environment' | 'defaults' = 'database') {
  return {
    hasStoredPassword: Boolean(readString(settings?.smtp_pass)),
    source,
  };
}

export async function POST(request: Request) {
  const auth = await checkAdminAuth(request);
  if (!auth.authorized) return auth.response;

  try {
    const settings = (await request.json()) as StoredEmailSettings;
    const supabase = auth.supabase;

    const { data: existingSettings, error: existingSettingsError } = await (supabase as any)
      .from('email_settings')
      .select('*')
      .eq('is_active', true)
      .maybeSingle();

    if (existingSettingsError) {
      throw new Error(`Failed to load existing email settings: ${existingSettingsError.message}`);
    }

    const publicSettings = toPublicSettings(settings);
    const effectiveSmtpPassword =
      readString(settings.smtp_pass) ||
      readString(existingSettings?.smtp_pass) ||
      readString(process.env.SMTP_PASS);

    // SMTP port alone should not force validation while editing branding-only fields.
    const shouldValidateSmtp = Boolean(
      publicSettings.smtp_host ||
        publicSettings.smtp_user ||
        publicSettings.smtp_from ||
        effectiveSmtpPassword,
    );

    if (shouldValidateSmtp) {
      const missingFields = [
        !publicSettings.smtp_host ? 'smtp_host' : null,
        !publicSettings.smtp_port ? 'smtp_port' : null,
        !publicSettings.smtp_user ? 'smtp_user' : null,
        !effectiveSmtpPassword ? 'smtp_pass' : null,
        !publicSettings.smtp_from ? 'smtp_from' : null,
      ].filter(Boolean);

      if (missingFields.length > 0) {
        const message = `Incomplete SMTP configuration. Missing: ${missingFields.join(', ')}`;
        return NextResponse.json(
          { success: false, error: message, message },
          { status: 400 },
        );
      }
    }

    const smtpPort = Number.parseInt(publicSettings.smtp_port, 10);
    if (!Number.isFinite(smtpPort) || smtpPort <= 0) {
      const message = 'SMTP port must be a valid positive number.';
      return NextResponse.json(
        { success: false, error: message, message },
        { status: 400 },
      );
    }

    const updateData = {
      smtp_host: publicSettings.smtp_host,
      smtp_port: smtpPort,
      smtp_user: publicSettings.smtp_user,
      smtp_pass: effectiveSmtpPassword,
      smtp_from: publicSettings.smtp_from,
      app_url: publicSettings.app_url,
      company_name: publicSettings.company_name,
      company_logo_url: publicSettings.company_logo_url || null,
      primary_color: publicSettings.primary_color,
      secondary_color: publicSettings.secondary_color,
      footer_text: publicSettings.footer_text,
      support_email: publicSettings.support_email || null,
      support_phone: publicSettings.support_phone || null,
      order_email_subject: publicSettings.order_email_subject,
      design_save_email_subject: publicSettings.design_save_email_subject,
      updated_at: new Date().toISOString(),
    };

    const persistenceResult = existingSettings
      ? await (supabase as any)
          .from('email_settings')
          .update(updateData)
          .eq('id', existingSettings.id)
          .select('*')
          .single()
      : await (supabase as any)
          .from('email_settings')
          .insert({
            ...updateData,
            is_active: true,
          })
          .select('*')
          .single();

    if (persistenceResult.error) {
      throw new Error(`Failed to save email settings: ${persistenceResult.error.message}`);
    }

    const persistedSettings = persistenceResult.data as StoredEmailSettings;

    return NextResponse.json({
      success: true,
      message: 'Settings saved successfully!',
      data: toPublicSettings(persistedSettings),
      meta: buildMeta({ ...persistedSettings, smtp_pass: effectiveSmtpPassword }),
    });
  } catch (error: any) {
    console.error('Email settings save error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to save email settings',
        message: error.message || 'Failed to save email settings',
      },
      { status: 500 },
    );
  }
}

export async function GET(request: Request) {
  const auth = await checkAdminAuth(request);
  if (!auth.authorized) return auth.response;

  try {
    // Try to get from database first
    try {
      const supabase = auth.supabase || (await createServerClient());

      const { data, error } = await supabase
        .from('email_settings')
        .select('*')
        .eq('is_active', true)
        .maybeSingle();

      if (!error && data && typeof data === 'object' && 'smtp_pass' in data) {
        return NextResponse.json({
          success: true,
          data: toPublicSettings(data as StoredEmailSettings),
          meta: buildMeta(data as StoredEmailSettings),
        });
      }

      if (error) {
        console.warn('Email settings database lookup failed, falling back to environment values:', error);
      }
    } catch (dbError) {
      console.warn('Email settings database unavailable, falling back to environment values:', dbError);
    }

    // Fallback to environment variables
    const envSettings = {
      smtp_host: process.env.SMTP_HOST || '',
      smtp_port: process.env.SMTP_PORT || DEFAULT_EMAIL_SETTINGS.smtp_port,
      smtp_user: process.env.SMTP_USER || '',
      smtp_pass: process.env.SMTP_PASS || '',
      smtp_from: process.env.SMTP_FROM || '',
      app_url: process.env.NEXT_PUBLIC_APP_URL || DEFAULT_EMAIL_SETTINGS.app_url,
      company_name: DEFAULT_EMAIL_SETTINGS.company_name,
      company_logo_url: '',
      primary_color: DEFAULT_EMAIL_SETTINGS.primary_color,
      secondary_color: DEFAULT_EMAIL_SETTINGS.secondary_color,
      footer_text: DEFAULT_EMAIL_SETTINGS.footer_text,
      support_email: '',
      support_phone: '',
      order_email_subject: DEFAULT_EMAIL_SETTINGS.order_email_subject,
      design_save_email_subject: DEFAULT_EMAIL_SETTINGS.design_save_email_subject,
    };

    const usingEnvironmentSettings = Boolean(
      envSettings.smtp_host ||
        envSettings.smtp_user ||
        envSettings.smtp_from ||
        envSettings.smtp_pass,
    );

    return NextResponse.json({
      success: true,
      data: toPublicSettings(envSettings),
      meta: buildMeta(envSettings, usingEnvironmentSettings ? 'environment' : 'defaults'),
      note: usingEnvironmentSettings
        ? 'Using environment-based email settings because no saved configuration was found.'
        : 'No saved email settings were found yet. Update the form and save to create the first configuration.',
    });
  } catch (error: any) {
    console.error('Get email settings error:', error);
    return NextResponse.json(
      {
        success: false,
        error: error.message || 'Failed to get email settings',
        message: error.message || 'Failed to get email settings',
      },
      { status: 500 },
    );
  }
}
