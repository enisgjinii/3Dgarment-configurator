const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// Configuration
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('Missing Supabase credentials. Please check your .env.local file.');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

const modelsDir = path.join(__dirname, '../public/models');
const batchSize = 10; // Process files in batches to avoid overwhelming the API

async function createBucketIfNotExists() {
  try {
    const { data, error } = await supabase.storage.createBucket('models', {
      public: true,
      allowedMimeTypes: ['model/gltf-binary', 'model/gltf+json'],
      fileSizeLimit: 104857600, // 100MB
    });

    if (error && !error.message.includes('already exists')) {
      console.error('Error creating bucket:', error);
      return false;
    }

    console.log('✅ Bucket "models" is ready');
    return true;
  } catch (error) {
    console.error('Error creating bucket:', error);
    return false;
  }
}

async function uploadFile(filePath, bucketPath) {
  try {
    const fileContent = fs.readFileSync(filePath);
    const fileName = path.basename(filePath);
    
    const { data, error } = await supabase.storage
      .from('models')
      .upload(bucketPath, fileContent, {
        contentType: filePath.endsWith('.glb') ? 'model/gltf-binary' : 'model/gltf+json',
        upsert: true,
      });

    if (error) {
      console.error(`❌ Error uploading ${fileName}:`, error.message);
      return false;
    }

    console.log(`✅ Uploaded: ${bucketPath}`);
    return true;
  } catch (error) {
    console.error(`❌ Error processing file ${filePath}:`, error.message);
    return false;
  }
}

async function uploadAllModels() {
  console.log('🚀 Starting model upload to Supabase bucket...');
  
  // Create bucket if it doesn't exist
  const bucketReady = await createBucketIfNotExists();
  if (!bucketReady) {
    return;
  }

  // Get all model files
  const modelFiles = fs.readdirSync(modelsDir)
    .filter(file => file.endsWith('.glb') || file.endsWith('.gltf'))
    .sort();

  console.log(`📁 Found ${modelFiles.length} model files to upload`);

  let successCount = 0;
  let failCount = 0;

  // Process files in batches
  for (let i = 0; i < modelFiles.length; i += batchSize) {
    const batch = modelFiles.slice(i, i + batchSize);
    console.log(`\n📦 Processing batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(modelFiles.length / batchSize)}`);

    const uploadPromises = batch.map(async (file) => {
      const filePath = path.join(modelsDir, file);
      const bucketPath = `models/${file}`;
      return await uploadFile(filePath, bucketPath);
    });

    const results = await Promise.allSettled(uploadPromises);
    
    results.forEach((result) => {
      if (result.status === 'fulfilled' && result.value) {
        successCount++;
      } else {
        failCount++;
      }
    });

    // Small delay between batches to avoid rate limiting
    if (i + batchSize < modelFiles.length) {
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
  }

  console.log(`\n🎉 Upload complete!`);
  console.log(`✅ Successful uploads: ${successCount}`);
  console.log(`❌ Failed uploads: ${failCount}`);
  console.log(`📊 Success rate: ${((successCount / modelFiles.length) * 100).toFixed(2)}%`);
}

async function updateModelSettings() {
  console.log('\n🔄 Updating model_settings table...');
  
  try {
    // Read the models data
    const modelsDataPath = path.join(__dirname, '../public/models-data.json');
    const modelsData = JSON.parse(fs.readFileSync(modelsDataPath, 'utf8'));
    
    console.log(`📋 Found ${modelsData.models.length} models in models-data.json`);

    // Prepare records for upsert
    const records = modelsData.models.map(model => ({
      model_id: model.filename.replace(/\.(glb|gltf)$/i, ''),
      model_name: model.displayName || model.filename,
      category: model.category || 'uncategorized',
      is_enabled: true,
      is_trashed: false,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }));

    // Upsert records in batches
    const batchSize = 100;
    for (let i = 0; i < records.length; i += batchSize) {
      const batch = records.slice(i, i + batchSize);
      
      const { data, error } = await supabase
        .from('model_settings')
        .upsert(batch, { onConflict: 'model_id' });

      if (error) {
        console.error(`❌ Error upserting batch ${Math.floor(i / batchSize) + 1}:`, error);
      } else {
        console.log(`✅ Upserted batch ${Math.floor(i / batchSize) + 1}/${Math.ceil(records.length / batchSize)}`);
      }
    }

    console.log('✅ Model settings updated successfully!');
  } catch (error) {
    console.error('❌ Error updating model settings:', error);
  }
}

async function main() {
  try {
    // Upload all model files
    await uploadAllModels();
    
    // Update database settings
    await updateModelSettings();
    
    console.log('\n🎊 All done! Your models should now be available in the configurator.');
  } catch (error) {
    console.error('❌ Fatal error:', error);
    process.exit(1);
  }
}

// Run the script
main();
