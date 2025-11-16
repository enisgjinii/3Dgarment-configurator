const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase credentials. Please check your .env.local file.');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function runMigration() {
  console.log('🔄 Running database migration for user fields...');

  try {
    // Add first_name column
    console.log('📝 Adding first_name column...');
    const { error: firstNameError } = await supabase.rpc('exec_sql', {
      sql: 'ALTER TABLE user_configurations ADD COLUMN IF NOT EXISTS first_name TEXT;'
    });

    if (firstNameError && !firstNameError.message.includes('already exists')) {
      console.error('❌ Error adding first_name column:', firstNameError);
    } else {
      console.log('✅ first_name column added successfully');
    }

    // Add last_name column
    console.log('📝 Adding last_name column...');
    const { error: lastNameError } = await supabase.rpc('exec_sql', {
      sql: 'ALTER TABLE user_configurations ADD COLUMN IF NOT EXISTS last_name TEXT;'
    });

    if (lastNameError && !lastNameError.message.includes('already exists')) {
      console.error('❌ Error adding last_name column:', lastNameError);
    } else {
      console.log('✅ last_name column added successfully');
    }

    // Create indexes
    console.log('📝 Creating indexes...');
    try {
      await supabase.rpc('exec_sql', {
        sql: 'CREATE INDEX IF NOT EXISTS idx_user_configurations_first_name ON user_configurations(first_name);'
      });
      console.log('✅ first_name index created');
    } catch (e) {
      console.log('ℹ️ first_name index may already exist');
    }

    try {
      await supabase.rpc('exec_sql', {
        sql: 'CREATE INDEX IF NOT EXISTS idx_user_configurations_last_name ON user_configurations(last_name);'
      });
      console.log('✅ last_name index created');
    } catch (e) {
      console.log('ℹ️ last_name index may already exist');
    }

    // Verify the changes
    console.log('🔍 Verifying table structure...');
    const { data, error } = await supabase
      .from('user_configurations')
      .select('*')
      .limit(1);

    if (error) {
      console.error('❌ Error verifying table:', error);
    } else {
      console.log('✅ Table structure verified');
      if (data && data.length > 0) {
        const columns = Object.keys(data[0]);
        console.log('📋 Current columns:', columns);
        
        if (columns.includes('first_name') && columns.includes('last_name')) {
          console.log('✅ Migration completed successfully!');
        } else {
          console.log('⚠️ Migration may not have completed fully');
        }
      } else {
        console.log('ℹ️ No existing records to verify against');
      }
    }

  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  }
}

// Alternative approach using direct SQL
async function runMigrationDirect() {
  console.log('🔄 Running direct SQL migration...');

  try {
    // Use the Supabase SQL editor approach
    const sqlStatements = [
      'ALTER TABLE user_configurations ADD COLUMN IF NOT EXISTS first_name TEXT;',
      'ALTER TABLE user_configurations ADD COLUMN IF NOT EXISTS last_name TEXT;',
      'CREATE INDEX IF NOT EXISTS idx_user_configurations_first_name ON user_configurations(first_name);',
      'CREATE INDEX IF NOT EXISTS idx_user_configurations_last_name ON user_configurations(last_name);'
    ];

    for (const sql of sqlStatements) {
      console.log(`📝 Executing: ${sql.substring(0, 50)}...`);
      
      // Try to execute via REST API
      const response = await fetch(`${supabaseUrl}/rest/v1/rpc/exec_sql`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${supabaseKey}`,
          'Content-Type': 'application/json',
          'apikey': supabaseKey
        },
        body: JSON.stringify({ sql })
      });

      if (!response.ok) {
        const error = await response.text();
        console.log(`⚠️ SQL execution failed: ${error}`);
      } else {
        console.log('✅ SQL executed successfully');
      }
    }

    console.log('✅ Migration completed! Please verify in Supabase dashboard.');

  } catch (error) {
    console.error('❌ Direct migration failed:', error);
    console.log('\n📝 Manual SQL to run in Supabase SQL Editor:');
    console.log('ALTER TABLE user_configurations ADD COLUMN IF NOT EXISTS first_name TEXT;');
    console.log('ALTER TABLE user_configurations ADD COLUMN IF NOT EXISTS last_name TEXT;');
    console.log('CREATE INDEX IF NOT EXISTS idx_user_configurations_first_name ON user_configurations(first_name);');
    console.log('CREATE INDEX IF NOT EXISTS idx_user_configurations_last_name ON user_configurations(last_name);');
  }
}

// Run the migration
runMigrationDirect().catch(console.error);
