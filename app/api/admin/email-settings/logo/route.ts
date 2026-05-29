import { NextResponse } from 'next/server';
import { checkAdminAuth } from '@/lib/admin-auth';
import { createAdminClient } from '@/lib/supabase/server';

const BRANDING_BUCKET = 'branding';
const BRANDING_FOLDER = 'logos';
const MAX_LOGO_SIZE = 2 * 1024 * 1024;
const ALLOWED_MIME_TYPES = [
  'image/png',
  'image/jpeg',
  'image/gif',
  'image/webp',
  'image/svg+xml',
];

function hasServiceRoleKey(): boolean {
  return Boolean(
    process.env.SUPABASE_SERVICE_ROLE_KEY &&
      process.env.SUPABASE_SERVICE_ROLE_KEY !== 'placeholder-key'
  );
}

async function getStorageClient(authSupabase: Awaited<ReturnType<typeof checkAdminAuth>>['supabase']) {
  if (hasServiceRoleKey()) {
    return createAdminClient();
  }

  return authSupabase;
}

async function ensureBrandingBucket(storageSupabase: any) {
  const { data: buckets, error: listError } = await storageSupabase.storage.listBuckets();

  if (listError) {
    throw new Error(`Failed to inspect storage buckets: ${listError.message}`);
  }

  const existingBucket = buckets?.find(
    (bucket: { id?: string; name?: string }) =>
      bucket.id === BRANDING_BUCKET || bucket.name === BRANDING_BUCKET
  );

  if (!existingBucket) {
    const { error: createBucketError } = await storageSupabase.storage.createBucket(
      BRANDING_BUCKET,
      {
        public: true,
        fileSizeLimit: MAX_LOGO_SIZE,
        allowedMimeTypes: ALLOWED_MIME_TYPES,
      }
    );

    if (createBucketError && !/already exists/i.test(createBucketError.message)) {
      throw new Error(`Failed to create branding bucket: ${createBucketError.message}`);
    }
    return;
  }

  const { error: updateBucketError } = await storageSupabase.storage.updateBucket(
    BRANDING_BUCKET,
    {
      public: true,
      fileSizeLimit: MAX_LOGO_SIZE,
      allowedMimeTypes: ALLOWED_MIME_TYPES,
    }
  );

  if (updateBucketError) {
    console.warn('Failed to update branding bucket configuration:', updateBucketError);
  }
}

export async function POST(request: Request) {
  const auth = await checkAdminAuth(request);
  if (!auth.authorized) return auth.response;

  try {
    const formData = await request.formData();
    const logo = formData.get('logo') as File | null;

    if (!logo) {
      return NextResponse.json(
        { error: 'No logo file provided' },
        { status: 400 }
      );
    }

    // Validate file type
    if (!logo.type.startsWith('image/')) {
      return NextResponse.json(
        { error: 'Invalid file type. Please upload an image.' },
        { status: 400 }
      );
    }

    // Validate file size (max 2MB)
    if (logo.size > MAX_LOGO_SIZE) {
      return NextResponse.json(
        { error: 'File too large. Maximum size is 2MB.' },
        { status: 400 }
      );
    }

    const databaseSupabase = auth.supabase;
    const canManageBucket = hasServiceRoleKey();
    const storageSupabase = await getStorageClient(auth.supabase);

    // Generate unique filename
    const extension = logo.name.split('.').pop() || 'png';
    const filename = `email-logo-${Date.now()}.${extension}`;
    const path = `${BRANDING_FOLDER}/${filename}`;

    // Convert file to buffer
    const arrayBuffer = await logo.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    if (canManageBucket) {
      try {
        await ensureBrandingBucket(storageSupabase);
      } catch (bucketError: any) {
        console.error('Branding bucket provisioning failed:', bucketError);
        const message =
          bucketError.message || 'Failed to prepare branding storage bucket.';
        return NextResponse.json(
          { success: false, error: message, message },
          { status: 500 }
        );
      }
    }

    const uploadLogo = async () =>
      storageSupabase.storage.from(BRANDING_BUCKET).upload(path, buffer, {
        contentType: logo.type,
        upsert: true,
      });

    let { error: uploadError } = await uploadLogo();

    if (uploadError && /bucket not found/i.test(uploadError.message) && canManageBucket) {
      try {
        await ensureBrandingBucket(storageSupabase);
        ({ error: uploadError } = await uploadLogo());
      } catch (retryError) {
        console.error('Branding bucket retry failed:', retryError);
      }
    }

    if (uploadError) {
      console.error('Upload error:', uploadError);
      const missingBucketMessage =
        /bucket not found/i.test(uploadError.message) && !canManageBucket
          ? 'Failed to upload logo: branding bucket is missing. Configure SUPABASE_SERVICE_ROLE_KEY or run setup-branding-storage.sql.'
          : `Failed to upload logo: ${uploadError.message}`;
      return NextResponse.json(
        { success: false, error: missingBucketMessage, message: missingBucketMessage },
        { status: 500 }
      );
    }

    // Get public URL
    const { data: urlData } = storageSupabase.storage
      .from(BRANDING_BUCKET)
      .getPublicUrl(path);

    const publicUrl = urlData?.publicUrl;

    if (!publicUrl) {
      return NextResponse.json(
        { error: 'Failed to get public URL for uploaded logo' },
        { status: 500 }
      );
    }

    // Optionally update the email_settings table with the new logo URL
    try {
      const { data: existingSettings } = await databaseSupabase
        .from('email_settings')
        .select('id')
        .eq('is_active', true)
        .maybeSingle();

      if (existingSettings) {
        const { error: updateSettingsError } = await databaseSupabase
          .from('email_settings')
          .update({ 
            company_logo_url: publicUrl,
            updated_at: new Date().toISOString()
          })
          .eq('id', existingSettings.id);

        if (updateSettingsError) {
          throw updateSettingsError;
        }
      }
    } catch (dbError) {
      console.warn('Database update skipped after logo upload:', dbError);
    }

    return NextResponse.json({
      success: true,
      url: publicUrl,
      message: 'Logo uploaded successfully',
    });
  } catch (error: any) {
    console.error('Logo upload error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to upload logo' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const auth = await checkAdminAuth(request);
  if (!auth.authorized) return auth.response;

  try {
    const { url } = await request.json();
    
    if (!url) {
      return NextResponse.json(
        { error: 'No URL provided' },
        { status: 400 }
      );
    }

    const databaseSupabase = auth.supabase;
    const storageSupabase = await getStorageClient(auth.supabase);

    // Extract path from URL
    const urlObj = new URL(url);
    const publicUrlMarker = `/storage/v1/object/public/${BRANDING_BUCKET}/`;
    const publicUrlIndex = urlObj.pathname.indexOf(publicUrlMarker);

    if (publicUrlIndex >= 0) {
      const filePath = decodeURIComponent(
        urlObj.pathname.slice(publicUrlIndex + publicUrlMarker.length)
      );
      
      const { error: deleteError } = await storageSupabase.storage
        .from(BRANDING_BUCKET)
        .remove([filePath]);

      if (deleteError) {
        console.error('Delete error:', deleteError);
      }
    }

    // Update email_settings to remove logo URL
    try {
      const { data: existingSettings } = await databaseSupabase
        .from('email_settings')
        .select('id')
        .eq('is_active', true)
        .maybeSingle();

      if (existingSettings) {
        const { error: updateSettingsError } = await databaseSupabase
          .from('email_settings')
          .update({ 
            company_logo_url: null,
            updated_at: new Date().toISOString()
          })
          .eq('id', existingSettings.id);

        if (updateSettingsError) {
          throw updateSettingsError;
        }
      }
    } catch (dbError) {
      console.warn('Database update skipped after logo delete:', dbError);
    }

    return NextResponse.json({
      success: true,
      message: 'Logo deleted successfully',
    });
  } catch (error: any) {
    console.error('Logo delete error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to delete logo' },
      { status: 500 }
    );
  }
}
