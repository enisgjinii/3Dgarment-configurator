import { NextResponse } from 'next/server';
import { checkAdminAuth } from '@/lib/admin-auth';
import nodemailer from 'nodemailer';

function readString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

export async function POST(request: Request) {
  const auth = await checkAdminAuth(request);
  if (!auth.authorized) return auth.response;

  try {
    const payload = await request.json();
    const testEmail = readString(payload.test_email) || readString(payload.testEmail);

    if (!testEmail) {
      const message = 'Test email address is required';
      return NextResponse.json({ success: false, error: message, message }, { status: 400 });
    }

    let storedSmtpPassword = readString(process.env.SMTP_PASS);
    try {
      const { data: existingSettings, error } = await (auth.supabase as any)
        .from('email_settings')
        .select('smtp_pass')
        .eq('is_active', true)
        .maybeSingle();

      if (error) {
        console.warn('Failed to load stored SMTP password for test email:', error);
      } else {
        storedSmtpPassword = readString(existingSettings?.smtp_pass) || storedSmtpPassword;
      }
    } catch (dbError) {
      console.warn('Stored SMTP password lookup failed for test email:', dbError);
    }

    const settings = {
      smtp_host: readString(payload.smtp_host),
      smtp_port: readString(payload.smtp_port) || '587',
      smtp_user: readString(payload.smtp_user),
      smtp_pass: readString(payload.smtp_pass) || storedSmtpPassword,
      smtp_from: readString(payload.smtp_from),
      company_name: readString(payload.company_name) || 'Garment Configurator',
      company_logo_url: readString(payload.company_logo_url),
      primary_color: readString(payload.primary_color) || '#8B5CF6',
      secondary_color: readString(payload.secondary_color) || '#EC4899',
      footer_text:
        readString(payload.footer_text) ||
        'Thank you for using our service. Need help? Contact our support team.',
      support_email: readString(payload.support_email),
      support_phone: readString(payload.support_phone),
      order_email_subject:
        readString(payload.order_email_subject) || 'Test Email - Garment Configurator',
    };

    const missingFields = [
      !settings.smtp_host ? 'smtp_host' : null,
      !settings.smtp_port ? 'smtp_port' : null,
      !settings.smtp_user ? 'smtp_user' : null,
      !settings.smtp_pass ? 'smtp_pass' : null,
      !settings.smtp_from ? 'smtp_from' : null,
    ].filter(Boolean);

    if (missingFields.length > 0) {
      const message = `Missing required fields: ${missingFields.join(', ')}`;
      return NextResponse.json({ success: false, error: message, message }, { status: 400 });
    }

    const smtpPort = Number.parseInt(settings.smtp_port, 10);
    if (!Number.isFinite(smtpPort) || smtpPort <= 0) {
      const message = 'SMTP port must be a valid positive number.';
      return NextResponse.json(
        { success: false, error: message, message },
        { status: 400 },
      );
    }

    // Create transporter
    const transporter = nodemailer.createTransport({
      host: settings.smtp_host,
      port: smtpPort,
      secure: settings.smtp_port === '465', // true for 465, false for other ports
      auth: {
        user: settings.smtp_user,
        pass: settings.smtp_pass,
      },
    });

    // Send test email
    const supportDetails = [settings.support_email, settings.support_phone].filter(Boolean).join(' | ');
    const mailOptions = {
      from: settings.smtp_from,
      to: testEmail,
      subject: settings.order_email_subject,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="padding: 32px; border-radius: 16px; color: #ffffff; text-align: center; background: linear-gradient(135deg, ${settings.primary_color} 0%, ${settings.secondary_color} 100%);">
            ${settings.company_logo_url ? `<img src="${settings.company_logo_url}" alt="${settings.company_name} logo" style="max-height: 48px; max-width: 180px; margin: 0 auto 16px; object-fit: contain; display: block;" />` : ''}
            <h2 style="margin: 0; font-size: 24px;">${settings.company_name}</h2>
            <p style="margin: 12px 0 0; opacity: 0.92;">Test email successful</p>
          </div>
          <p style="margin-top: 24px;">This test email confirms that your SMTP configuration is working and shows the active branding for outgoing notifications.</p>
          <div style="background-color: #f3f4f6; padding: 20px; border-radius: 12px; margin: 20px 0;">
            <h3 style="margin-top: 0;">Configuration Details</h3>
            <ul>
              <li><strong>SMTP Host:</strong> ${settings.smtp_host}</li>
              <li><strong>SMTP Port:</strong> ${settings.smtp_port}</li>
              <li><strong>From Address:</strong> ${settings.smtp_from}</li>
              <li><strong>Test Time:</strong> ${new Date().toLocaleString()}</li>
            </ul>
          </div>
          <p style="color: #4b5563;">If you received this email, your email configuration is working properly.</p>
          <hr style="margin: 30px 0; border: none; border-top: 1px solid #e5e7eb;">
          <p style="color: #6b7280; font-size: 14px; line-height: 1.6;">${settings.footer_text}</p>
          ${supportDetails ? `<p style="color: #9ca3af; font-size: 12px;">Support: ${supportDetails}</p>` : ''}
          <p style="color: #9ca3af; font-size: 12px;">This email was sent from the Garment Configurator admin panel.</p>
        </div>
      `,
    };

    await transporter.sendMail(mailOptions);

    return NextResponse.json({
      success: true,
      message: `Test email sent successfully to ${testEmail}!`,
    });
  } catch (error: any) {
    console.error('Test email error:', error);
    const message = error.message || 'Failed to send test email';
    return NextResponse.json(
      {
        success: false,
        error: message,
        message,
      },
      { status: 500 },
    );
  }
}
