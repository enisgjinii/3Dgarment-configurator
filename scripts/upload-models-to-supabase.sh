#!/bin/bash

# Upload models to Supabase bucket script
echo "🚀 Starting model upload to Supabase..."

# Check if .env.local exists
if [ ! -f ".env.local" ]; then
    echo "❌ .env.local file not found. Please create it with your Supabase credentials."
    exit 1
fi

# Load environment variables
export $(grep -v '^#' .env.local | xargs)

# Check if required variables are set
if [ -z "$NEXT_PUBLIC_SUPABASE_URL" ] || [ -z "$SUPABASE_SERVICE_ROLE_KEY" ]; then
    echo "❌ Missing required environment variables in .env.local:"
    echo "   - NEXT_PUBLIC_SUPABASE_URL"
    echo "   - SUPABASE_SERVICE_ROLE_KEY"
    exit 1
fi

# Check if Node.js modules are installed
if [ ! -d "node_modules" ]; then
    echo "📦 Installing dependencies..."
    npm install
fi

# Run the upload script
echo "🔄 Running upload script..."
node scripts/upload-models-to-supabase.js

echo "✅ Script completed!"
