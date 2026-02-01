/**
 * Email Sending Utility
 * Handles sending confirmation emails for orders and design saves
 */

import nodemailer from 'nodemailer';

/**
 * Create and configure the email transporter
 */
function getEmailTransporter() {
  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    throw new Error(
      'Email configuration is missing. Please set SMTP_HOST, SMTP_USER, and SMTP_PASS environment variables.',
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
export function isEmailConfigured(): boolean {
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
  },
): Promise<void> {
  try {
    if (!isEmailConfigured()) {
      console.log('Email configuration not found, skipping order confirmation email');
      return;
    }

    const transporter = getEmailTransporter();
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
    }> = [];

    if (orderData.pngBuffer) {
      let content: string;
      if (typeof orderData.pngBuffer === 'string') {
        content = orderData.pngBuffer.replace(/^data:image\/png;base64,/, '');
      } else {
        content = orderData.pngBuffer.toString('base64');
      }

      attachments.push({
        filename: `design-preview-${orderData.orderId}.png`,
        content: content,
        contentType: 'image/png',
        cid: 'designPreview',
      });
    }

    // Extract configuration details
    const configDetails = orderData.config ? {
      modelId: orderData.config.model || orderData.config.designDetails?.modelId || 'Custom Design',
      garmentType: orderData.config.designDetails?.garmentType || orderData.config.garmentType || 'N/A',
      coordType: orderData.config.designDetails?.coordType || orderData.config.coordType || 'N/A',
      size: orderData.config.size || 'N/A',
      primaryColor: orderData.config.primaryColor || orderData.config.colors?.primary || 'N/A',
      secondaryColor: orderData.config.secondaryColor || orderData.config.colors?.secondary || 'N/A',
      texture: orderData.config.texture || 'N/A',
      logo: orderData.config.logo ? 'Yes' : 'No',
    } : null;

    const mailOptions = {
      from: process.env.SMTP_FROM || '"Garment Configurator" <noreply@yourdomain.com>',
      to: recipientEmail,
      subject: `Order Confirmation #${orderData.orderId}`,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="text-align: center; margin-bottom: 30px;">
            <h1 style="color: #8B5CF6; margin-bottom: 10px;">✓ Order Confirmed!</h1>
            <p style="color: #6B7280; font-size: 16px;">Thank you for your order, ${customerName}</p>
          </div>

          ${orderData.pngBuffer ? `
          <div style="text-align: center; margin-bottom: 30px;">
            <img src="cid:designPreview" alt="Your Custom Design" style="max-width: 100%; height: auto; border-radius: 12px; box-shadow: 0 4px 12px rgba(0,0,0,0.1);" />
          </div>
          ` : ''}

          <div style="background: #F9FAFB; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
            <h2 style="color: #374151; margin-bottom: 15px;">Order Details</h2>
            <div style="color: #6B7280; line-height: 1.8;">
              <p><strong>Order Number:</strong> <span style="color: #1F2937;">#${orderData.orderId}</span></p>
              <p><strong>Order Key:</strong> <span style="color: #1F2937; font-family: monospace;">${orderData.orderKey}</span></p>
              ${orderData.phone ? `<p><strong>Phone:</strong> <span style="color: #1F2937;">${orderData.phone}</span></p>` : ''}
              <p><strong>Date:</strong> ${new Date().toLocaleDateString()}</p>
            </div>
          </div>

          ${configDetails ? `
          <div style="background: #F3F4F6; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
            <h3 style="color: #374151; margin-bottom: 15px;">🎨 Design Specifications</h3>
            <div style="color: #6B7280; line-height: 1.8;">
              <p><strong>Model:</strong> <span style="color: #1F2937;">${configDetails.modelId}</span></p>
              <p><strong>Garment Type:</strong> <span style="color: #1F2937; text-transform: capitalize;">${configDetails.garmentType}</span></p>
              <p><strong>Coord Type:</strong> <span style="color: #1F2937; text-transform: capitalize;">${configDetails.coordType}</span></p>
              <p><strong>Size:</strong> <span style="color: #1F2937; text-transform: uppercase;">${configDetails.size}</span></p>
              <p><strong>Primary Color:</strong> <span style="color: #1F2937;">${configDetails.primaryColor}</span></p>
              <p><strong>Secondary Color:</strong> <span style="color: #1F2937;">${configDetails.secondaryColor}</span></p>
              <p><strong>Texture:</strong> <span style="color: #1F2937; text-transform: capitalize;">${configDetails.texture}</span></p>
              <p><strong>Logo:</strong> <span style="color: #1F2937;">${configDetails.logo}</span></p>
            </div>
          </div>
          ` : ''}

          ${
            productsList
              ? `
            <div style="background: #F3F4F6; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
              <h3 style="color: #374151; margin-bottom: 15px;">Items Ordered</h3>
              <ul style="color: #6B7280; padding-left: 20px; margin: 0;">
                ${productsList}
              </ul>
            </div>
          `
              : ''
          }

          <div style="background: #DBEAFE; padding: 15px; border-radius: 8px; margin-bottom: 20px; border-left: 4px solid #3B82F6;">
            <h3 style="color: #1E40AF; margin-bottom: 10px;">📋 Next Steps</h3>
            <p style="color: #1E40AF; margin: 0;">
              Your order has been received and is being processed. Our team will review your custom design and contact you shortly with a detailed quote and timeline.
            </p>
          </div>

          ${
            orderData.checkoutUrl
              ? `
            <div style="text-align: center; margin-top: 30px;">
              <a href="${orderData.checkoutUrl}" 
                 style="background: linear-gradient(135deg, #8B5CF6, #EC4899); color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; display: inline-block;">
                View Order Details
              </a>
            </div>
          `
              : ''
          }

          <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #E5E7EB; text-align: center; color: #9CA3AF; font-size: 12px;">
            <p>If you have any questions, please contact our support team.</p>
            <p>© 2025 Garment Configurator. All rights reserved.</p>
          </div>
        </div>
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
    if (!isEmailConfigured()) {
      console.log('Email configuration not found, skipping design confirmation email');
      return;
    }

    const transporter = getEmailTransporter();
    const userName =
      `${designData.firstName || ''} ${designData.lastName || ''}`.trim() || 'Designer';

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

    const mailOptions = {
      from: process.env.SMTP_FROM || '"Garment Configurator" <noreply@yourdomain.com>',
      to: userEmail,
      subject: 'Your Garment Design Has Been Saved!',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="text-align: center; margin-bottom: 30px;">
            <h1 style="color: #8B5CF6; margin-bottom: 10px;">✨ Design Saved Successfully!</h1>
            <p style="color: #6B7280; font-size: 16px;">Thank you for using our Garment Configurator</p>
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
            <a href="${process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'}" 
               style="background: linear-gradient(135deg, #8B5CF6, #EC4899); color: white; padding: 12px 30px; text-decoration: none; border-radius: 6px; display: inline-block;">
              Create Another Design
            </a>
          </div>
          
          <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #E5E7EB; text-align: center; color: #9CA3AF; font-size: 12px;">
            <p>This is an automated message. Please do not reply to this email.</p>
            <p>© 2025 Garment Configurator. All rights reserved.</p>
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
