# Email Setup for Save Design Feature

This guide explains how to configure email notifications when users save their designs.

## 📧 Email Configuration

### Required Environment Variables

Add these to your `.env.local` file:

```bash
# SMTP Configuration (for sending emails)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password
SMTP_FROM="Garment Configurator" <noreply@yourdomain.com>

# App URL for email links
NEXT_PUBLIC_APP_URL=http://localhost:3000
```

### Gmail Setup (Recommended)

1. **Enable 2-Factor Authentication** on your Gmail account
2. **Create an App Password**:
   - Go to Google Account settings
   - Security → 2-Step Verification → App passwords
   - Generate a new app password for "Mail"
   - Use this password as `SMTP_PASS`

3. **Update .env.local**:
   ```bash
   SMTP_HOST=smtp.gmail.com
   SMTP_PORT=587
   SMTP_USER=your-email@gmail.com
   SMTP_PASS=your-16-character-app-password
   ```

### Alternative SMTP Providers

#### SendGrid

```bash
SMTP_HOST=smtp.sendgrid.net
SMTP_PORT=587
SMTP_USER=apikey
SMTP_PASS=YOUR_SENDGRID_API_KEY
```

#### Outlook/Hotmail

```bash
SMTP_HOST=smtp-mail.outlook.com
SMTP_PORT=587
SMTP_USER=your-email@outlook.com
SMTP_PASS=your-password
```

#### Amazon SES

```bash
SMTP_HOST=email-smtp.us-east-1.amazonaws.com
SMTP_PORT=587
SMTP_USER=YOUR_SES_SMTP_USERNAME
SMTP_PASS=YOUR_SES_SMTP_PASSWORD
```

## 📦 Installing Dependencies

Install the required packages:

```bash
npm install nodemailer @types/nodemailer
```

If you encounter npm install issues, try:

```bash
rm -rf node_modules package-lock.json
npm install
npm install nodemailer @types/nodemailer
```

## 🎨 Email Template

The email template includes:

- **Header**: Success message with branding
- **Design Details**: User name, model, save date
- **Files Notice**: Information about downloaded files
- **Call-to-Action**: Button to create another design
- **Footer**: Legal notice and branding

### Customization

You can customize the email template in the `sendConfirmationEmail` function:

```typescript
// In app/api/user/configurations/route.ts
const mailOptions = {
  subject: 'Your Custom Subject',
  html: `Your custom HTML template`,
};
```

## 🧪 Testing Email Functionality

### Test with Development Server

1. Start the server: `npm run dev`
2. Complete a design and save it with your email
3. Check your inbox for the confirmation email

### Test Email Configuration

You can test the email setup directly:

```javascript
// In browser console
fetch('/api/user/configurations', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    user_email: 'test@example.com',
    first_name: 'Test',
    last_name: 'User',
    model_id: 'test-model.gltf',
    configuration: { test: true },
  }),
});
```

### Debug Email Issues

Check the server console for:

- `Confirmation email sent to user@example.com` (success)
- `Failed to send confirmation email: [error]` (failure)

## 🔒 Security Considerations

1. **Never commit SMTP credentials** to version control
2. **Use app passwords** instead of real passwords for Gmail
3. **Consider using email services** like SendGrid for production
4. **Monitor email sending limits** to avoid being blocked

## 📊 Email Analytics

You can track email metrics by:

- Adding logging to the email function
- Using email service providers with analytics
- Monitoring bounce rates and delivery issues

## 🚀 Production Deployment

For production:

1. **Use a transactional email service** (SendGrid, Mailgun, AWS SES)
2. **Set up proper domain authentication** (SPF, DKIM, DMARC)
3. **Configure bounce handling** and unsubscribe options
4. **Monitor email deliverability** and reputation

## 🛠️ Troubleshooting

### Common Issues

#### "Gmail authentication failed"

- Enable 2FA on your Gmail account
- Use an App Password, not your regular password
- Check that SMTP_USER is your full email address

#### "Connection refused"

- Verify SMTP_HOST and SMTP_PORT
- Check firewall settings
- Ensure port 587 is open

#### "Email not sending"

- Check console logs for errors
- Verify environment variables are loaded
- Test SMTP credentials with an email client

#### "Template not rendering"

- Check HTML syntax in the email template
- Verify template variables are properly escaped
- Test with different email clients

### Debug Mode

Add debug logging to troubleshoot:

```typescript
// In sendConfirmationEmail function
console.log('Email config:', {
  host: process.env.SMTP_HOST,
  port: process.env.SMTP_PORT,
  user: process.env.SMTP_USER ? 'SET' : 'NOT SET',
});
```

## 📞 Support

If you need help with email setup:

1. Check this documentation first
2. Verify SMTP credentials are correct
3. Test with a simple email client
4. Check your email service provider's documentation
