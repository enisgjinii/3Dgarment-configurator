/**
 * Email Sending Utility
 * Handles sending confirmation emails for orders and design saves
 * Supports dynamic branding from database settings
 */

import nodemailer from 'nodemailer';
import { createServerClient } from '@/lib/supabase/server';

function createInlineImageAttachment(
  imageData: string | Buffer,
  filenameBase: string,
  cid: string,
): {
  filename: string;
  content: string;
  contentType: string;
  cid: string;
  encoding: 'base64';
} {
  if (typeof imageData === 'string') {
    const dataUrlMatch = imageData.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
    const contentType = dataUrlMatch?.[1] || 'image/png';
    const content = dataUrlMatch?.[2] || imageData.replace(/^data:image\/png;base64,/, '');
    const extension = contentType === 'image/jpeg' ? 'jpg' : contentType.split('/')[1] || 'png';

    return {
      filename: `${filenameBase}.${extension}`,
      content,
      contentType,
      cid,
      encoding: 'base64',
    };
  }

  return {
    filename: `${filenameBase}.png`,
    content: imageData.toString('base64'),
    contentType: 'image/png',
    cid,
    encoding: 'base64',
  };
}

/**
 * Email branding settings interface
 */
interface EmailBranding {
  company_name: string;
  company_logo_url: string | null;
  primary_color: string;
  secondary_color: string;
  footer_text: string;
  support_email: string | null;
  support_phone: string | null;
  order_email_subject: string;
  design_save_email_subject: string;
  smtp_from: string;
  app_url: string;
}

interface EmailTransportSettings {
  smtp_host?: string | null;
  smtp_port?: number | null;
  smtp_user?: string | null;
  smtp_pass?: string | null;
}

/**
 * Get email settings from database or fallback to env
 */
async function getEmailSettings(): Promise<EmailBranding | null> {
  try {
    const supabase = await createServerClient();
    const { data, error } = await supabase
      .from('email_settings')
      .select('*')
      .eq('is_active', true)
      .single();

    if (!error && data) {
      return data as EmailBranding;
    }
  } catch (e) {
    console.log('Could not fetch email settings from database');
  }

  // Return defaults from environment
  return {
    company_name: 'Garment Configurator',
    company_logo_url: null,
    primary_color: '#8B5CF6',
    secondary_color: '#EC4899',
    footer_text: 'Thank you for using our service. Need help? Contact our support team.',
    support_email: null,
    support_phone: null,
    order_email_subject: 'Order Confirmation #{{orderId}}',
    design_save_email_subject: 'Your Garment Design Has Been Saved!',
    smtp_from: process.env.SMTP_FROM || '"Garment Configurator" <noreply@yourdomain.com>',
    app_url: process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000',
  };
}

/**
 * Create and configure the email transporter
 */
async function getEmailTransporter() {
  // Try to get settings from database first
  try {
    const supabase = await createServerClient();
    const { data, error } = await supabase
      .from('email_settings')
      .select('smtp_host, smtp_port, smtp_user, smtp_pass')
      .eq('is_active', true)
      .single();

    const smtpSettings = (data as EmailTransportSettings | null) || null;

    if (
      !error &&
      smtpSettings?.smtp_host &&
      smtpSettings.smtp_user &&
      smtpSettings.smtp_pass
    ) {
      return nodemailer.createTransport({
        host: smtpSettings.smtp_host,
        port: smtpSettings.smtp_port || 587,
        secure: smtpSettings.smtp_port === 465,
        auth: {
          user: smtpSettings.smtp_user,
          pass: smtpSettings.smtp_pass,
        },
      });
    }
  } catch (e) {
    console.log('Could not fetch SMTP settings from database, using env variables');
  }

  // Fallback to environment variables
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    throw new Error(
      'Email configuration is missing. Please configure SMTP settings in admin or set environment variables.',
    );
  }

  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT || '587'),
    secure: process.env.SMTP_SECURE === 'true',
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });
}

/**
 * Check if email configuration is available
 */
export async function isEmailConfigured(): Promise<boolean> {
  // Check database first
  try {
    const supabase = await createServerClient();
    const { data, error } = await supabase
      .from('email_settings')
      .select('smtp_host, smtp_user, smtp_pass')
      .eq('is_active', true)
      .single();

    const smtpSettings = (data as EmailTransportSettings | null) || null;

    if (
      !error &&
      smtpSettings?.smtp_host &&
      smtpSettings.smtp_user &&
      smtpSettings.smtp_pass
    ) {
      return true;
    }
  } catch (e) {
    // Fall through to env check
  }

  return !!(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

/**
 * Send order confirmation email
 */
export async function sendOrderConfirmationEmail(
  recipientEmail: string,
  orderData: {
    orderId: number;
    orderKey: string;
    firstName?: string;
    lastName?: string;
    phone?: string;
    totalAmount?: number;
    products?: Array<{
      name: string;
      quantity: number;
      price?: number;
    }>;
    checkoutUrl?: string;
    config?: any;
    pngBuffer?: string | Buffer;
    referralCode?: string;
  },
): Promise<void> {
  try {
    if (!(await isEmailConfigured())) {
      console.log('Email configuration not found, skipping order confirmation email');
      return;
    }

    // Get branding settings
    const branding = await getEmailSettings();
    if (!branding) {
      console.log('Could not load email settings');
      return;
    }

    const transporter = await getEmailTransporter();
    const customerName =
      `${orderData.firstName || ''} ${orderData.lastName || ''}`.trim() || 'Valued Customer';

    // Format product list if available
    const productsList = orderData.products
      ? orderData.products
          .map(
            (p) =>
              `<li>${p.name} x ${p.quantity}</li>`,
          )
          .join('')
      : '';

    // Prepare attachments for design preview
    const attachments: Array<{
      filename: string;
      content: string;
      contentType?: string;
      cid?: string;
      encoding?: string;
    }> = [];

    if (orderData.pngBuffer) {
      attachments.push(
        createInlineImageAttachment(
          orderData.pngBuffer,
          `design-preview-${orderData.orderId}`,
          'designPreview',
        ),
      );
    }

    const measurementSource =
      orderData.config?.measurements && typeof orderData.config.measurements === 'object'
        ? (orderData.config.measurements as Record<string, unknown>)
        : null;
    const measurementUnit = measurementSource?.unit === 'in' ? 'in' : 'cm';
    const measurementFieldsForEmail = [
      { key: 'bust', label: 'Bust/Chest' },
      { key: 'waist', label: 'Waist' },
      { key: 'hips', label: 'Hips' },
      { key: 'shoulderWidth', label: 'Shoulder Width' },
      { key: 'sleeveLength', label: 'Arm Length' },
      { key: 'dressLength', label: 'Garment Length' },
    ];
    const measurementSummary = measurementSource
      ? measurementFieldsForEmail
          .filter(({ key }) => measurementSource[key] !== undefined && measurementSource[key] !== null && measurementSource[key] !== '')
          .map(({ key, label }) => `${label}: ${measurementSource[key]} ${measurementUnit}`)
      : [];

    const configDetails = orderData.config ? {
      modelId: orderData.config.model || orderData.config.designDetails?.modelId || 'Custom Design',
      garmentType: orderData.config.designDetails?.garmentType || orderData.config.garmentType || 'N/A',
      coordType: orderData.config.designDetails?.coordType || orderData.config.coordType || 'N/A',
      size:
        orderData.config.size ||
        (orderData.config.measurements ? 'Custom measurements' : 'Not selected'),
      measurementUnit:
        orderData.config.measurements
          ? measurementUnit === 'in'
            ? 'Inches (in)'
            : 'Centimeters (cm)'
          : 'N/A',
      measurementSummary,
      pocketOption:
        orderData.config.pocketOptionName ||
        (orderData.config.pocketOptionId || orderData.config.addPocket ? 'Included' : 'Not selected'),
      primaryColor: orderData.config.primaryColor || orderData.config.colors?.primary || 'N/A',
      secondaryColor: orderData.config.secondaryColor || orderData.config.colors?.secondary || 'N/A',
      texture: orderData.config.texture || 'N/A',
      logo: orderData.config.logo ? 'Yes' : 'No',
    } : null;

    // Use branding colors and settings
    const primaryColor = branding.primary_color || '#8B5CF6';
    const secondaryColor = branding.secondary_color || '#EC4899';
    const companyName = branding.company_name || 'Garment Configurator';
    const logoUrl = branding.company_logo_url;
    const footerText = branding.footer_text || 'Thank you for using our service.';
    const supportEmail = branding.support_email;
    const supportPhone = branding.support_phone;
    
    // Dynamic subject line
    const emailSubject = (branding.order_email_subject || 'Order Confirmation #{{orderId}}')
      .replace('{{orderId}}', String(orderData.orderId));

    const mailOptions = {
      from: branding.smtp_from || process.env.SMTP_FROM || `"${companyName}" <noreply@yourdomain.com>`,
      to: recipientEmail,
      subject: emailSubject,
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Order Confirmation</title>
        </head>
        <body style="margin: 0; padding: 0; background-color: #f5f5f5; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;">
          <table width="100%" cellpadding="0" cellspacing="0" style="background-color: #f5f5f5; padding: 20px 0;">
            <tr>
              <td align="center">
                <table width="600" cellpadding="0" cellspacing="0" style="max-width: 600px; background-color: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);">
                  
                  <!-- Header with dynamic branding -->
                  <tr>
                    <td style="background: linear-gradient(135deg, ${primaryColor} 0%, ${secondaryColor} 100%); padding: 40px 30px; text-align: center;">
                      <table width="100%" cellpadding="0" cellspacing="0">
                        <tr>
                          <td style="text-align: center;">
                            ${logoUrl ? `
                            <img src="${logoUrl}" alt="${companyName}" style="max-height: 50px; max-width: 200px; margin-bottom: 20px;" />
                            ` : `
                            <div style="width: 80px; height: 80px; background-color: rgba(255,255,255,0.2); border-radius: 50%; display: inline-flex; align-items: center; justify-content: center; margin-bottom: 20px; backdrop-filter: blur(10px);">
                              <span style="font-size: 48px; color: #ffffff;">✓</span>
                            </div>
                            `}
                            <h1 style="margin: 0; color: #ffffff; font-size: 32px; font-weight: 700; letter-spacing: -0.5px;">Order Confirmed!</h1>
                            <p style="margin: 10px 0 0 0; color: rgba(255,255,255,0.95); font-size: 16px;">Thank you for your order, ${customerName}</p>
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>

                  <!-- Design Preview -->
                  ${orderData.pngBuffer ? `
                  <tr>
                    <td style="padding: 30px; background: linear-gradient(180deg, #fafafa 0%, #ffffff 100%);">
                      <table width="100%" cellpadding="0" cellspacing="0">
                        <tr>
                          <td style="text-align: center;">
                            <h2 style="margin: 0 0 20px 0; color: #1F2937; font-size: 20px; font-weight: 600;">Your Custom Design</h2>
                            <div style="background: #ffffff; padding: 15px; border-radius: 12px; box-shadow: 0 2px 8px rgba(0,0,0,0.08); display: inline-block;">
                              <img src="cid:designPreview" alt="Your Custom Design" style="max-width:220px;width:220px;height:auto;border-radius:8px;display:block;margin:0 auto;" width="220" />
                            </div>
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                  ` : ''}

                  <!-- Order Details -->
                  <tr>
                    <td style="padding: 30px;">
                      <table width="100%" cellpadding="0" cellspacing="0" style="background: #F9FAFB; border-radius: 12px; padding: 24px;">
                        <tr>
                          <td>
                            <h2 style="margin: 0 0 20px 0; color: #1F2937; font-size: 18px; font-weight: 600; border-bottom: 2px solid #E5E7EB; padding-bottom: 12px;">📦 Order Information</h2>
                            <table width="100%" cellpadding="8" cellspacing="0">
                              <tr>
                                <td style="color: #6B7280; font-size: 14px; padding: 8px 0;">Order Number:</td>
                                <td style="color: #1F2937; font-size: 14px; font-weight: 600; text-align: right; padding: 8px 0;">#${orderData.orderId}</td>
                              </tr>
                              <tr>
                                <td style="color: #6B7280; font-size: 14px; padding: 8px 0;">Order Key:</td>
                                <td style="color: #1F2937; font-size: 13px; font-family: monospace; text-align: right; padding: 8px 0;">${orderData.orderKey}</td>
                              </tr>
                              ${orderData.phone ? `
                              <tr>
                                <td style="color: #6B7280; font-size: 14px; padding: 8px 0;">Phone:</td>
                                <td style="color: #1F2937; font-size: 14px; font-weight: 500; text-align: right; padding: 8px 0;">${orderData.phone}</td>
                              </tr>
                              ` : ''}
                              ${orderData.referralCode ? `
                              <tr>
                                <td style="color: #6B7280; font-size: 14px; padding: 8px 0;">Referral Code:</td>
                                <td style="color: #1F2937; font-size: 14px; font-weight: 500; text-align: right; padding: 8px 0;">${orderData.referralCode}</td>
                              </tr>
                              ` : ''}
                              <tr>
                                <td style="color: #6B7280; font-size: 14px; padding: 8px 0;">Date:</td>
                                <td style="color: #1F2937; font-size: 14px; font-weight: 500; text-align: right; padding: 8px 0;">${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</td>
                              </tr>
                            </table>
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>

                  <!-- Design Specifications -->
                  ${configDetails ? `
                  <tr>
                    <td style="padding: 0 30px 30px 30px;">
                      <table width="100%" cellpadding="0" cellspacing="0" style="background: linear-gradient(135deg, #FEF3C7 0%, #FDE68A 100%); border-radius: 12px; padding: 24px; border: 2px solid #FCD34D;">
                        <tr>
                          <td>
                            <h2 style="margin: 0 0 20px 0; color: #92400E; font-size: 18px; font-weight: 600; border-bottom: 2px solid rgba(146, 64, 14, 0.2); padding-bottom: 12px;">🎨 Design Specifications</h2>
                            <table width="100%" cellpadding="6" cellspacing="0">
                              <tr>
                                <td style="color: #78350F; font-size: 14px; padding: 6px 0; width: 45%;">Model:</td>
                                <td style="color: #451A03; font-size: 14px; font-weight: 600; padding: 6px 0;">${configDetails.modelId}</td>
                              </tr>
                              <tr>
                                <td style="color: #78350F; font-size: 14px; padding: 6px 0;">Garment Type:</td>
                                <td style="color: #451A03; font-size: 14px; font-weight: 600; text-transform: capitalize; padding: 6px 0;">${configDetails.garmentType}</td>
                              </tr>
                              <tr>
                                <td style="color: #78350F; font-size: 14px; padding: 6px 0;">Coord Type:</td>
                                <td style="color: #451A03; font-size: 14px; font-weight: 600; text-transform: capitalize; padding: 6px 0;">${configDetails.coordType}</td>
                              </tr>
                              <tr>
                                <td style="color: #78350F; font-size: 14px; padding: 6px 0;">Size:</td>
                                <td style="color: #451A03; font-size: 14px; font-weight: 700; text-transform: uppercase; padding: 6px 0;">${configDetails.size}</td>
                              </tr>
                              <tr>
                                <td style="color: #78350F; font-size: 14px; padding: 6px 0;">Measurement Unit:</td>
                                <td style="color: #451A03; font-size: 14px; font-weight: 600; padding: 6px 0;">${configDetails.measurementUnit}</td>
                              </tr>
                              ${configDetails.measurementSummary.length > 0 ? `
                              <tr>
                                <td style="color: #78350F; font-size: 14px; padding: 6px 0; vertical-align: top;">Measurements:</td>
                                <td style="color: #451A03; font-size: 14px; font-weight: 500; padding: 6px 0;">
                                  ${configDetails.measurementSummary.join('<br/>')}
                                </td>
                              </tr>
                              ` : ''}
                              <tr>
                                <td style="color: #78350F; font-size: 14px; padding: 6px 0;">Pocket Option:</td>
                                <td style="color: #451A03; font-size: 14px; font-weight: 600; padding: 6px 0;">${configDetails.pocketOption}</td>
                              </tr>
                              <tr>
                                <td style="color: #78350F; font-size: 14px; padding: 6px 0;">Primary Color:</td>
                                <td style="padding: 6px 0;">
                                  <span style="display: inline-block; width: 20px; height: 20px; background-color: ${configDetails.primaryColor}; border: 2px solid #fff; border-radius: 4px; vertical-align: middle; margin-right: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.2);"></span>
                                  <span style="color: #451A03; font-size: 14px; font-weight: 600; vertical-align: middle;">${configDetails.primaryColor}</span>
                                </td>
                              </tr>
                              <tr>
                                <td style="color: #78350F; font-size: 14px; padding: 6px 0;">Secondary Color:</td>
                                <td style="padding: 6px 0;">
                                  <span style="display: inline-block; width: 20px; height: 20px; background-color: ${configDetails.secondaryColor}; border: 2px solid #fff; border-radius: 4px; vertical-align: middle; margin-right: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.2);"></span>
                                  <span style="color: #451A03; font-size: 14px; font-weight: 600; vertical-align: middle;">${configDetails.secondaryColor}</span>
                                </td>
                              </tr>
                              <tr>
                                <td style="color: #78350F; font-size: 14px; padding: 6px 0;">Texture:</td>
                                <td style="color: #451A03; font-size: 14px; font-weight: 600; text-transform: capitalize; padding: 6px 0;">${configDetails.texture}</td>
                              </tr>
                              <tr>
                                <td style="color: #78350F; font-size: 14px; padding: 6px 0;">Logo:</td>
                                <td style="color: #451A03; font-size: 14px; font-weight: 600; padding: 6px 0;">${configDetails.logo}</td>
                              </tr>
                            </table>
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                  ` : ''}

                  <!-- Next Steps -->
                  <tr>
                    <td style="padding: 0 30px 30px 30px;">
                      <table width="100%" cellpadding="0" cellspacing="0" style="background: linear-gradient(135deg, #DBEAFE 0%, #BFDBFE 100%); border-radius: 12px; padding: 24px; border-left: 4px solid #3B82F6;">
                        <tr>
                          <td>
                            <h3 style="margin: 0 0 12px 0; color: #1E40AF; font-size: 16px; font-weight: 600;">📋 What Happens Next?</h3>
                            <p style="margin: 0; color: #1E3A8A; font-size: 14px; line-height: 1.6;">
                              Your custom garment order has been received and is being processed. Our design team will review your specifications and contact you shortly with:
                            </p>
                            <ul style="margin: 12px 0 0 0; padding-left: 20px; color: #1E3A8A; font-size: 14px; line-height: 1.8;">
                              <li>A detailed price quote</li>
                              <li>Production timeline</li>
                              <li>Any clarifications if needed</li>
                            </ul>
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>

                  ${
                    orderData.checkoutUrl
                      ? `
                  <tr>
                    <td style="padding: 0 30px 30px 30px; text-align: center;">
                      <a href="${orderData.checkoutUrl}" style="display: inline-block; background: linear-gradient(135deg, ${primaryColor}, ${secondaryColor}); color: #ffffff; padding: 14px 32px; text-decoration: none; border-radius: 8px; font-weight: 600; font-size: 15px; box-shadow: 0 4px 6px rgba(139, 92, 246, 0.3);">
                        View Order Details →
                      </a>
                    </td>
                  </tr>
                  `
                      : ''
                  }

                  <!-- Footer with dynamic branding -->
                  <tr>
                    <td style="padding: 30px; background-color: #F9FAFB; border-top: 1px solid #E5E7EB; text-align: center;">
                      <p style="margin: 0 0 8px 0; color: #6B7280; font-size: 13px;">${footerText}</p>
                      ${supportEmail || supportPhone ? `
                      <p style="margin: 0 0 8px 0; color: #6B7280; font-size: 13px;">
                        ${supportEmail ? `Email: <a href="mailto:${supportEmail}" style="color: ${primaryColor};">${supportEmail}</a>` : ''}
                        ${supportEmail && supportPhone ? ' | ' : ''}
                        ${supportPhone ? `Phone: ${supportPhone}` : ''}
                      </p>
                      ` : ''}
                      <p style="margin: 0; color: #9CA3AF; font-size: 12px;">© ${new Date().getFullYear()} ${companyName}. All rights reserved.</p>
                    </td>
                  </tr>

                </table>
              </td>
            </tr>
          </table>
        </body>
        </html>
      `,
      attachments: attachments,
    };

    await transporter.sendMail(mailOptions);
    console.log(
      `Order confirmation email sent to ${recipientEmail} for order #${orderData.orderId}`,
    );
  } catch (error) {
    console.error('Failed to send order confirmation email:', error);
    // Don't throw error - email failure shouldn't break the order process
  }
}

async function getAdminNotificationEmail(
  branding: EmailBranding,
): Promise<string | null> {
  if (branding.support_email && branding.support_email.includes('@')) {
    return branding.support_email;
  }

  if (process.env.ADMIN_ORDER_EMAIL && process.env.ADMIN_ORDER_EMAIL.includes('@')) {
    return process.env.ADMIN_ORDER_EMAIL;
  }

  if (process.env.ADMIN_NOTIFICATION_EMAIL && process.env.ADMIN_NOTIFICATION_EMAIL.includes('@')) {
    return process.env.ADMIN_NOTIFICATION_EMAIL;
  }

  return null;
}

/**
 * Notify the shop owner when a new order/quote is submitted.
 */
export async function sendAdminNewOrderNotificationEmail(orderData: {
  orderId: number;
  orderKey: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  email?: string;
  totalAmount?: number;
  config?: any;
  pngBuffer?: string | Buffer;
  referralCode?: string;
}): Promise<void> {
  try {
    if (!(await isEmailConfigured())) {
      console.log('Email configuration not found, skipping admin order notification');
      return;
    }

    const branding = await getEmailSettings();
    if (!branding) {
      return;
    }

    const adminEmail = await getAdminNotificationEmail(branding);
    if (!adminEmail) {
      console.log('No admin notification email configured, skipping admin order notification');
      return;
    }

    const transporter = await getEmailTransporter();
    const customerName =
      `${orderData.firstName || ''} ${orderData.lastName || ''}`.trim() || 'Guest customer';
    const primaryColor = branding.primary_color || '#111111';
    const companyName = branding.company_name || 'The Stitch';
    const adminDashboardUrl =
      process.env.WORDPRESS_ADMIN_ORDERS_URL ||
      process.env.NEXT_PUBLIC_WORDPRESS_ADMIN_ORDERS_URL ||
      '';

    const attachments: Array<{
      filename: string;
      content: string;
      contentType?: string;
      cid?: string;
      encoding?: string;
    }> = [];

    if (orderData.pngBuffer) {
      attachments.push(
        createInlineImageAttachment(
          orderData.pngBuffer,
          `design-preview-${orderData.orderId}`,
          'designPreview',
        ),
      );
    }

    const config = orderData.config;
    const detailRows: Array<[string, string]> = [
      ['Order #', String(orderData.orderId)],
      ['Customer', customerName],
      ['Email', orderData.email || 'Not provided'],
      ['Phone', orderData.phone || 'Not provided'],
    ];

    if (orderData.referralCode) {
      detailRows.push(['Referral Code', orderData.referralCode]);
    }

    if (config) {
      detailRows.push(
        ['Garment', String(config.designDetails?.garmentType || config.garmentType || 'Custom')],
        ['Size', String(config.size || (config.measurements ? 'Custom measurements' : 'Not selected'))],
        ['Primary Color', String(config.primaryColor || config.colors?.primary || 'N/A')],
      );
    }

    const detailsHtml = detailRows
      .map(
        ([label, value]) =>
          `<tr><td style="padding:8px 0;border-bottom:1px solid #eeeeee;color:#666666;font-weight:600;width:42%;">${label}</td><td style="padding:8px 0;border-bottom:1px solid #eeeeee;color:#111111;">${value}</td></tr>`,
      )
      .join('');

    const previewHtml = orderData.pngBuffer
      ? `<div style="margin-top:18px;text-align:center;">
          <div style="font-size:12px;font-weight:700;color:#111111;letter-spacing:.04em;text-transform:uppercase;margin-bottom:8px;">Design Preview</div>
          <img src="cid:designPreview" alt="Design preview" style="max-width:180px;width:180px;height:auto;border-radius:8px;border:1px solid #e5e5e5;display:inline-block;" width="180" />
        </div>`
      : '';

    const dashboardButtonHtml = adminDashboardUrl
      ? `<div style="margin-top:20px;text-align:center;">
          <a href="${adminDashboardUrl}" style="display:inline-block;background:${primaryColor};color:#ffffff;padding:12px 24px;text-decoration:none;border-radius:8px;font-weight:600;font-size:14px;">View in WordPress</a>
        </div>`
      : '';

    await transporter.sendMail({
      from:
        branding.smtp_from ||
        process.env.SMTP_FROM ||
        `"${companyName}" <noreply@yourdomain.com>`,
      to: adminEmail,
      subject: `New order #${orderData.orderId} — ${customerName}`,
      html: `
        <div style="margin:0;padding:24px;background:#f5f5f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#111111;">
          <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e5e5e5;border-radius:14px;overflow:hidden;">
            <div style="padding:22px 24px;background:#111111;color:#ffffff;">
              <div style="font-size:12px;letter-spacing:.08em;text-transform:uppercase;opacity:.9;">New Order Alert</div>
              <h1 style="margin:8px 0 0;font-size:24px;line-height:1.2;">Order #${orderData.orderId}</h1>
              <p style="margin:8px 0 0;font-size:14px;opacity:.95;">A new custom garment request was just submitted.</p>
            </div>
            <div style="padding:22px 24px;">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="border-collapse:collapse;">
                ${detailsHtml}
              </table>
              ${previewHtml}
              ${dashboardButtonHtml}
              <p style="margin:18px 0 0;font-size:13px;line-height:1.6;color:#666666;">
                You are receiving this because this address is set as the support/notification email in your configurator settings.
              </p>
            </div>
          </div>
        </div>
      `,
      attachments,
    });

    console.log(`Admin order notification sent to ${adminEmail} for order #${orderData.orderId}`);
  } catch (error) {
    console.error('Failed to send admin order notification:', error);
  }
}

/**
 * Send design save confirmation email
 */
export async function sendDesignConfirmationEmail(
  userEmail: string,
  designData: {
    firstName?: string;
    lastName?: string;
    modelId: string;
    jsonData?: string;
    pngBuffer?: string | Buffer;
  },
): Promise<void> {
  try {
    if (!(await isEmailConfigured())) {
      console.log('Email configuration not found, skipping design confirmation email');
      return;
    }

    // Get branding settings
    const branding = await getEmailSettings();
    if (!branding) {
      console.log('Could not load email settings');
      return;
    }

    const transporter = await getEmailTransporter();
    const userName =
      `${designData.firstName || ''} ${designData.lastName || ''}`.trim() || 'Designer';

    // Use branding colors and settings
    const primaryColor = branding.primary_color || '#8B5CF6';
    const secondaryColor = branding.secondary_color || '#EC4899';
    const companyName = branding.company_name || 'Garment Configurator';
    const logoUrl = branding.company_logo_url;
    const footerText = branding.footer_text || 'Thank you for using our service.';
    const supportEmail = branding.support_email;
    const supportPhone = branding.support_phone;
    const appUrl = branding.app_url || process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

    // Prepare attachments
    const attachments: Array<{
      filename: string;
      content: string;
      contentType: string;
    }> = [];

    if (designData.jsonData) {
      attachments.push({
        filename: `design-${Date.now()}.json`,
        content: designData.jsonData,
        contentType: 'application/json',
      });
    }

    if (designData.pngBuffer) {
      let content: string;
      if (typeof designData.pngBuffer === 'string') {
        // Remove data URL prefix and use as-is (already base64)
        content = designData.pngBuffer.replace(/^data:image\/png;base64,/, '');
      } else {
        // Convert Buffer to base64
        content = designData.pngBuffer.toString('base64');
      }

      attachments.push({
        filename: `design-${Date.now()}.png`,
        content: content,
        contentType: 'image/png',
      });
    }

    const emailSubject = branding.design_save_email_subject || 'Your Garment Design Has Been Saved!';

    const mailOptions = {
      from: branding.smtp_from || process.env.SMTP_FROM || `"${companyName}" <noreply@yourdomain.com>`,
      to: userEmail,
      subject: emailSubject,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="text-align: center; margin-bottom: 30px; padding: 30px; background: linear-gradient(135deg, ${primaryColor} 0%, ${secondaryColor} 100%); border-radius: 12px;">
            ${logoUrl ? `
            <img src="${logoUrl}" alt="${companyName}" style="max-height: 40px; max-width: 180px; margin-bottom: 15px;" />
            ` : ''}
            <h1 style="color: #ffffff; margin-bottom: 10px;">✨ Design Saved Successfully!</h1>
            <p style="color: rgba(255,255,255,0.9); font-size: 16px; margin: 0;">Thank you for using ${companyName}</p>
          </div>
          
          <div style="background: #F9FAFB; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
            <h2 style="color: #374151; margin-bottom: 15px;">Your Design Details</h2>
            <div style="color: #6B7280; line-height: 1.6;">
              <p><strong>Designer:</strong> ${userName}</p>
              <p><strong>Model:</strong> ${designData.modelId}</p>
              <p><strong>Date:</strong> ${new Date().toLocaleDateString()}</p>
            </div>
          </div>
          
          <div style="background: #FEF3C7; padding: 15px; border-radius: 8px; margin-bottom: 20px;">
            <h3 style="color: #92400E; margin-bottom: 10px;">📁 Your Design Files</h3>
            <p style="color: #78350F; margin: 0;">
              Your design files (JSON configuration and PNG screenshot) are attached to this email.
            </p>
          </div>
          
          <div style="text-align: center; margin-top: 30px;">
            <a href="${appUrl}" 
               style="background: linear-gradient(135deg, ${primaryColor}, ${secondaryColor}); color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; display: inline-block;">
              Create Another Design
            </a>
          </div>
          
          <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #E5E7EB; text-align: center; color: #9CA3AF; font-size: 12px;">
            <p style="margin: 0 0 8px 0; color: #6B7280;">${footerText}</p>
            ${supportEmail || supportPhone ? `
            <p style="margin: 0 0 8px 0; color: #6B7280;">
              ${supportEmail ? `Email: <a href="mailto:${supportEmail}" style="color: ${primaryColor};">${supportEmail}</a>` : ''}
              ${supportEmail && supportPhone ? ' | ' : ''}
              ${supportPhone ? `Phone: ${supportPhone}` : ''}
            </p>
            ` : ''}
            <p style="margin: 0;">© ${new Date().getFullYear()} ${companyName}. All rights reserved.</p>
          </div>
        </div>
      `,
      attachments: attachments,
    };

    await transporter.sendMail(mailOptions);
    console.log(`Design confirmation email sent to ${userEmail}`);
  } catch (error) {
    console.error('Failed to send design confirmation email:', error);
    // Don't throw error - email failure shouldn't break the save process
  }
}
