const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function runMigration() {
  console.log('Adding description column to size_options table...');

  try {
    const { data, error } = await supabase.rpc('exec_sql', {
      sql: `
        ALTER TABLE size_options 
        ADD COLUMN IF NOT EXISTS description TEXT;
      `
    });

    if (error) {
      // Try direct query if RPC doesn't exist
      console.log('RPC not available, trying direct query...');
      
      // Since we can't run DDL directly via the client, let's provide manual instructions
      console.log('\n⚠️  Please run this SQL in your Supabase SQL Editor:');
      console.log('   https://app.supabase.com/project/urblwhyobxbipeieiicm/sql/new\n');
      console.log('ALTER TABLE size_options ADD COLUMN IF NOT EXISTS description TEXT;\n');
      process.exit(1);
    }

    console.log('✅ Migration completed successfully!');
  } catch (err) {
    console.error('Error running migration:', err.message);
    console.log('\n⚠️  Please run this SQL in your Supabase SQL Editor:');
    console.log('   https://app.supabase.com/project/urblwhyobxbipeieiicm/sql/new\n');
    console.log('ALTER TABLE size_options ADD COLUMN IF NOT EXISTS description TEXT;\n');
    process.exit(1);
  }
}

runMigration();
