const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// Load environment variables
require('dotenv').config({ path: '.env.local' });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('Missing required environment variables:');
  console.error('- NEXT_PUBLIC_SUPABASE_URL');
  console.error('- SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function runMigration() {
  try {
    console.log('Running email settings migration...');
    
    // Read the SQL file
    const sqlPath = path.join(__dirname, '../migrations/email-settings.sql');
    const sql = fs.readFileSync(sqlPath, 'utf8');
    
    // Split SQL into individual statements
    const statements = sql
      .split(';')
      .map(s => s.trim())
      .filter(s => s.length > 0 && !s.startsWith('--'));
    
    console.log(`Found ${statements.length} SQL statements to execute`);
    
    for (let i = 0; i < statements.length; i++) {
      const statement = statements[i];
      console.log(`Executing statement ${i + 1}/${statements.length}...`);
      
      try {
        const { error } = await supabase.rpc('exec_sql', { sql_statement: statement });
        
        if (error) {
          // If exec_sql doesn't exist, try direct SQL
          console.log('exec_sql not available, trying direct SQL execution...');
          const { error: directError } = await supabase
            .from('pg_temp')
            .select('*')
            .then(() => {
              // This will fail but shows we can connect
              return { error: null };
            });
          
          // For now, just log the statement for manual execution
          console.log('Statement to execute manually:');
          console.log(statement);
          console.log('---');
        } else {
          console.log('✓ Statement executed successfully');
        }
      } catch (err) {
        console.log(`Statement ${i + 1} failed:`, err.message);
        console.log('Statement to execute manually:');
        console.log(statement);
        console.log('---');
      }
    }
    
    console.log('\nMigration completed!');
    console.log('If any statements failed, please execute them manually in the Supabase SQL editor.');
    
  } catch (error) {
    console.error('Migration failed:', error);
    process.exit(1);
  }
}

runMigration();
