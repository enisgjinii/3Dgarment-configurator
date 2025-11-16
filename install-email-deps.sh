#!/bin/bash

echo "📧 Installing email dependencies..."

# Install nodemailer and types
npm install nodemailer @types/nodemailer

if [ $? -eq 0 ]; then
    echo "✅ Email dependencies installed successfully!"
    echo ""
    echo "📝 Next steps:"
    echo "1. Add SMTP configuration to your .env.local file:"
    echo "   SMTP_HOST=smtp.gmail.com"
    echo "   SMTP_PORT=587"
    echo "   SMTP_USER=your-email@gmail.com"
    echo "   SMTP_PASS=your-app-password"
    echo "   SMTP_FROM=\"Garment Configurator\" <noreply@yourdomain.com>"
    echo ""
    echo "2. For Gmail, enable 2FA and create an App Password"
    echo "3. Restart the development server: npm run dev"
    echo ""
    echo "📚 See EMAIL-SETUP.md for detailed instructions"
else
    echo "❌ Failed to install email dependencies"
    echo "Please check your npm configuration and try again"
fi
