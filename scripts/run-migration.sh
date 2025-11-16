#!/bin/bash

# Run database migration script
echo "🔄 Running database migration..."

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

# Run the migration
echo "📊 Adding first_name and last_name fields to user_configurations table..."
psql "$DATABASE_URL" -f migrations/add-user-fields.sql

if [ $? -eq 0 ]; then
    echo "✅ Migration completed successfully!"
else
    echo "❌ Migration failed. Please check the error above."
    exit 1
fi
