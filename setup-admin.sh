#!/bin/bash

# Admin Portal Setup Helper Script
# This script helps you set up the admin portal quickly

echo "🚀 3D Garment Configurator - Admin Portal Setup"
echo "================================================"
echo ""

# Check if .env.local exists
if [ ! -f .env.local ]; then
    echo "📝 Creating .env.local from template..."
    cp .env.local.example .env.local
    echo "✅ Created .env.local"
    echo ""
    echo "⚠️  IMPORTANT: Edit .env.local and add your Supabase credentials:"
    echo "   1. Go to https://supabase.com"
    echo "   2. Create a new project (or use existing)"
    echo "   3. Go to Project Settings > API"
    echo "   4. Copy the values to .env.local"
    echo ""
    read -p "Press Enter after updating .env.local..."
else
    echo "✅ .env.local already exists"
fi

echo ""
echo "📦 Installing dependencies..."
pnpm install

echo ""
echo "🗄️  Database Setup"
echo "==================="
echo ""
echo "Next steps:"
echo ""
echo "1. Go to your Supabase project dashboard"
echo "2. Click 'SQL Editor' in the sidebar"
echo "3. Click 'New Query'"
echo "4. Copy the contents of 'supabase-schema.sql'"
echo "5. Paste and click 'Run' to create tables"
echo ""
read -p "Press Enter after running the SQL schema..."

echo ""
echo "👤 Creating Admin User"
echo "======================"
echo ""
echo "1. Start the development server in a new terminal:"
echo "   pnpm dev"
echo ""
echo "2. Open http://localhost:3000/admin"
echo "3. Click 'Sign Up' tab"
echo "4. Enter your email and password"
echo "5. Check your email and verify"
echo ""
read -p "Press Enter after signing up..."

echo ""
echo "Now, we need to make you an admin..."
echo ""
read -p "Enter the email you signed up with: " ADMIN_EMAIL

echo ""
echo "📋 Copy this SQL command and run it in Supabase SQL Editor:"
echo ""
echo "INSERT INTO admin_users (user_id, email)"
echo "SELECT id, email FROM auth.users"
echo "WHERE email = '$ADMIN_EMAIL';"
echo ""
read -p "Press Enter after running the SQL command..."

echo ""
echo "✨ Setup Complete!"
echo "=================="
echo ""
echo "You can now:"
echo "  1. Login at http://localhost:3000/admin"
echo "  2. Access the dashboard"
echo "  3. Sync models from public/models/"
echo "  4. Add design patterns"
echo "  5. View user configurations"
echo ""
echo "📚 Documentation:"
echo "  - ADMIN-SETUP-GUIDE.md - Complete setup guide"
echo "  - ADMIN-QUICK-REF.md - Quick reference"
echo "  - ADMIN-IMPLEMENTATION.md - Implementation details"
echo ""
echo "🎉 Happy configuring!"
