import { NextResponse } from 'next/server';
import { createServerClient } from '@/lib/supabase/server';
import nodemailer from 'nodemailer';

export async function POST(request: Request) {
  try {
    const supabase = await createServerClient();
    
    const body = await request.json();
    console.log('Received body:', body);
    
    const { user_email, first_name, last_name, model_id, configuration, screenshot_url, json_data, png_data } = body;

    // Validate required fields
    if (!model_id || !configuration) {
      console.error('Missing required fields:', { model_id, configuration });
      return NextResponse.json(
        { error: 'Missing required fields: model_id and configuration' },
        { status: 400 }
      );
    }

    // Create a session ID if no email provided
    const sessionId = user_email ? null : `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    // Insert the configuration
    const { data, error } = await supabase
      .from('user_configurations')
      .insert({
        user_email: user_email || null,
        first_name: first_name || null,
        last_name: last_name || null,
        session_id: sessionId,
        model_id,
        configuration,
        screenshot_url: screenshot_url || null,
        created_at: new Date().toISOString()
      } as any);

    if (error) {
      console.error('Error saving configuration:', error);
      return NextResponse.json(
        { error: 'Failed to save configuration' },
        { status: 500 }
      );
    }

    // Send confirmation email if user provided email
    if (user_email) {
      await sendConfirmationEmail(
        user_email, 
        first_name || '', 
        last_name || '', 
        model_id,
        json_data || JSON.stringify(configuration, null, 2),
        png_data
      );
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
        created_at: new Date().toISOString()
      }
    });

  } catch (error: any) {
    console.error('POST /api/user/configurations error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}

// Email sending function (requires nodemailer setup)
async function sendConfirmationEmail(
  userEmail: string, 
  firstName: string, 
  lastName: string, 
  modelId: string,
  jsonData: string,
  pngBuffer?: string | Buffer
) {
  try {
    // Check if email configuration is available
    if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
      console.log('Email configuration not found, skipping email send');
      return;
    }

    // TODO: Configure email transporter with your SMTP settings
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });

    const userName = `${firstName || ''} ${lastName || ''}`.trim() || 'Designer';
    const timestamp = new Date().toISOString();
    
    // Prepare attachments
    const attachments = [
      {
        filename: `design-${Date.now()}.json`,
        content: jsonData,
        contentType: 'application/json'
      }
    ];

    // Add PNG attachment if available
    if (pngBuffer) {
      let content: string;
      if (typeof pngBuffer === 'string') {
        // Remove data URL prefix and use as-is (already base64)
        content = pngBuffer.replace(/^data:image\/png;base64,/, '');
      } else {
        // Convert Buffer to base64
        content = pngBuffer.toString('base64');
      }
      
      attachments.push({
        filename: `design-${Date.now()}.png`,
        content: content,
        contentType: 'image/png'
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
              <p><strong>Model:</strong> ${modelId}</p>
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
      attachments: attachments
    };

    await transporter.sendMail(mailOptions);
    console.log(`Confirmation email with attachments sent to ${userEmail}`);
  } catch (error) {
    console.error('Failed to send confirmation email:', error);
    // Don't throw error - email failure shouldn't break the save process
  }
}

export async function GET() {
  try {
    const supabase = await createServerClient();
    
    // This endpoint could be used to fetch user configurations
    // For now, we'll just return a placeholder
    return NextResponse.json({
      message: 'GET endpoint not implemented for user configurations',
      status: 'placeholder'
    });

  } catch (error: any) {
    console.error('GET /api/user/configurations error:', error);
    return NextResponse.json(
      { error: error.message || 'Internal server error' },
      { status: 500 }
    );
  }
}
