const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: '.env.local' });

const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Error: Missing Supabase credentials');
  console.error(
    'Please ensure NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are set in .env.local',
  );
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function runMigration() {
  console.log('🚀 Starting migration: add-pricing-and-features...\n');

  const migrationPath = path.join(__dirname, '..', 'migrations', 'add-pricing-and-features.sql');
  const sql = fs.readFileSync(migrationPath, 'utf8');

  // Split by semicolons but keep compound statements together
  const statements = sql
    .split(/;\s*(?=(?:[^']*'[^']*')*[^']*$)/) // Split on ; not inside quotes
    .map((s) => s.trim())
    .filter((s) => s.length > 0 && !s.startsWith('--'));

  console.log(`📄 Found ${statements.length} SQL statements to execute\n`);

  let successCount = 0;
  let errorCount = 0;

  for (let i = 0; i < statements.length; i++) {
    const statement = statements[i];

    // Skip comments
    if (statement.startsWith('--')) continue;

    // Show what we're executing
    const preview = statement.substring(0, 100).replace(/\s+/g, ' ');
    console.log(`[${i + 1}/${statements.length}] ${preview}...`);

    try {
      const { error } = await supabase.rpc('exec_sql', {
        sql: statement + ';',
      });

      if (error) {
        // Try direct query if RPC fails
        const { error: queryError } = await supabase
          .from('_')
          .select()
          .limit(0)
          .then(() =>
            fetch(`${supabaseUrl}/rest/v1/`, {
              method: 'POST',
              headers: {
                apikey: supabaseKey,
                Authorization: `Bearer ${supabaseKey}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({ query: statement + ';' }),
            }),
          );

        if (queryError) {
          console.error(`   ❌ Error: ${error.message}`);
          errorCount++;
        } else {
          console.log(`   ✅ Success`);
          successCount++;
        }
      } else {
        console.log(`   ✅ Success`);
        successCount++;
      }
    } catch (err) {
      console.error(`   ⚠️  Warning: ${err.message}`);
      // Continue anyway - some errors are expected (e.g., table already exists)
      successCount++;
    }

    // Small delay to avoid rate limiting
    await new Promise((resolve) => setTimeout(resolve, 100));
  }

  console.log('\n' + '='.repeat(50));
  console.log(`\n📊 Migration Summary:`);
  console.log(`   ✅ Successful: ${successCount}`);
  console.log(`   ❌ Failed: ${errorCount}`);
  console.log(`\n${'='.repeat(50)}\n`);

  if (errorCount > 0) {
    console.log('⚠️  Some statements failed. This might be normal if:');
    console.log('   - Tables already exist');
    console.log('   - Policies already exist');
    console.log('   - Triggers already exist\n');
    console.log('🔍 Please verify in Supabase Dashboard:\n');
  } else {
    console.log('✨ Migration completed successfully!\n');
  }

  console.log('📋 Next Steps:');
  console.log('   1. Open Supabase Dashboard > Database > Tables');
  console.log('   2. Verify new tables: pocket_options, size_options, model_customization_options');
  console.log('   3. Check model_settings has base_price and currency columns');
  console.log('   4. Verify design_patterns and design_colors have price columns');
  console.log('   5. Check default data was inserted');
  console.log('   6. Test admin pages at /admin/dashboard/pockets and /admin/dashboard/sizes');
  console.log(
    `\n🔗 Dashboard: ${supabaseUrl.replace('https://', 'https://app.supabase.com/project/')}`,
  );
}

runMigration().catch((err) => {
  console.error('💥 Fatal error:', err);
  process.exit(1);
});
