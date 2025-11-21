#!/bin/bash

# Script to apply pricing and features migration to Supabase

echo "🚀 Applying pricing and features migration to Supabase..."

# Check if .env.local exists
if [ ! -f .env.local ]; then
    echo "❌ Error: .env.local file not found"
    echo "Please create .env.local with your Supabase credentials"
    exit 1
fi

# Source environment variables
set -a
source .env.local
set +a

# Check if required variables are set
if [ -z "$NEXT_PUBLIC_SUPABASE_URL" ] || [ -z "$SUPABASE_SERVICE_ROLE_KEY" ]; then
    echo "❌ Error: Required environment variables not set"
    echo "Please ensure NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are set in .env.local"
    exit 1
fi

# Extract project reference from Supabase URL
PROJECT_REF=$(echo $NEXT_PUBLIC_SUPABASE_URL | sed -E 's/https:\/\/([^.]+).*/\1/')

echo "📦 Project: $PROJECT_REF"
echo "📄 Migration file: migrations/add-pricing-and-features.sql"

# Apply migration using Supabase SQL API
echo ""
echo "Applying migration..."

MIGRATION_SQL=$(cat migrations/add-pricing-and-features.sql)

curl -X POST \
  "${NEXT_PUBLIC_SUPABASE_URL}/rest/v1/rpc/exec_sql" \
  -H "apikey: ${SUPABASE_SERVICE_ROLE_KEY}" \
  -H "Authorization: Bearer ${SUPABASE_SERVICE_ROLE_KEY}" \
  -H "Content-Type: application/json" \
  -d "{\"query\": $(echo "$MIGRATION_SQL" | jq -Rs .)}" \
  2>/dev/null

if [ $? -eq 0 ]; then
    echo ""
    echo "✅ Migration applied successfully!"
    echo ""
    echo "📋 Next steps:"
    echo "   1. Verify tables in Supabase dashboard"
    echo "   2. Check that default data was inserted"
    echo "   3. Test admin pages for managing pockets, sizes, patterns, and colors"
    echo "   4. Update model prices in admin/dashboard/models"
else
    echo ""
    echo "⚠️  Migration might have completed with warnings"
    echo "   Please check your Supabase dashboard SQL editor to verify"
    echo ""
    echo "Alternative: Copy the SQL from migrations/add-pricing-and-features.sql"
    echo "and run it manually in Supabase Dashboard > SQL Editor"
fi

echo ""
echo "🔗 Supabase Dashboard: https://app.supabase.com/project/$PROJECT_REF"
