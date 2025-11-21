# Model Upload to Supabase Guide

This guide will help you upload all your 1,574 models to your Supabase bucket and configure them to be active in your 3D garment configurator.

## 🚀 Quick Start

### Option 1: Automated Upload (Recommended)

1. **Run the upload script:**

   ```bash
   ./scripts/upload-models-to-supabase.sh
   ```

2. **Wait for completion** - This will:
   - Create the 'models' bucket if it doesn't exist
   - Upload all 1,574 model files (.glb and .gltf)
   - Update the model_settings table with all models enabled
   - Show progress and success/failure counts

### Option 2: Manual Upload

```bash
# Load environment variables
export $(grep -v '^#' .env.local | xargs)

# Run the Node.js script directly
node scripts/upload-models-to-supabase.js
```

## 📋 What the Script Does

### 1. Bucket Creation

- Creates a Supabase storage bucket named 'models'
- Sets it as public access
- Configures for 3D model files (GLB/GLTF)

### 2. File Upload

- Uploads all files from `public/models/` directory
- Processes in batches of 10 files to avoid rate limiting
- Uses appropriate MIME types for each file type
- Supports upsert (overwrites existing files)

### 3. Database Configuration

- Reads your `models-data.json` file
- Updates the `model_settings` table
- Enables all models by default
- Sets proper categories and display names

## 🔧 Prerequisites

### Environment Variables

Make sure your `.env.local` contains:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

### Database Tables

The script expects these tables to exist:

- `model_settings` (for model configuration)
- `admin_users` (for authentication)

### Dependencies

The script uses these Node.js packages:

- `@supabase/supabase-js` (should already be installed)

## 📊 Expected Results

After successful completion:

- ✅ All 1,574 models uploaded to Supabase storage
- ✅ All models enabled in the database
- ✅ Models should appear in your configurator
- ✅ API endpoints should return model data

## 🔍 Troubleshooting

### Common Issues

1. **"Missing Supabase credentials"**
   - Check your `.env.local` file exists
   - Verify the environment variables are set correctly

2. **"Bucket already exists"**
   - This is normal, the script handles it gracefully
   - The script will continue with file uploads

3. **"Rate limit exceeded"**
   - The script uses batching to avoid this
   - If it occurs, wait a few minutes and retry

4. **"Permission denied"**
   - Ensure you're using the SERVICE_ROLE_KEY (not anon key)
   - Check the key has storage permissions

### Manual Verification

After upload, verify with these commands:

```bash
# Check bucket contents
curl -H "apikey: $SUPABASE_SERVICE_ROLE_KEY" \
     "$NEXT_PUBLIC_SUPABASE_URL/storage/v1/object/list/models"

# Check API response
curl "http://localhost:3000/api/models/active"
```

## 🎯 Next Steps

1. **Test your configurator** - Models should now appear
2. **Check the admin dashboard** - All models should be visible
3. **Configure categories** - Use admin panel to organize models
4. **Set featured models** - Highlight popular designs

## 📝 Notes

- The script processes files in batches to avoid overwhelming the API
- Large files (>100MB) may need special handling
- Upload time depends on your internet connection and file sizes
- The script can be safely re-run - it will only upload missing/changed files

## 🆘 Support

If you encounter issues:

1. Check the console output for specific error messages
2. Verify your Supabase project settings
3. Ensure proper network connectivity
4. Check file permissions in the models directory
