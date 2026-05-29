import { NextResponse } from 'next/server';
import { checkAdminAuth } from '@/lib/admin-auth';
import { createServerClient } from '@/lib/supabase/server';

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
    if (logo.size > 2 * 1024 * 1024) {
      return NextResponse.json(
        { error: 'File too large. Maximum size is 2MB.' },
        { status: 400 }
      );
    }

    const supabase = auth.supabase || (await createServerClient());

    // Generate unique filename
    const extension = logo.name.split('.').pop() || 'png';
    const filename = `email-logo-${Date.now()}.${extension}`;
    const path = `branding/${filename}`;

    // Convert file to buffer
    const arrayBuffer = await logo.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Ensure the branding bucket exists or use existing bucket
    const bucketName = 'branding';
    
    // Try to create bucket if it doesn't exist
    try {
      const { data: buckets } = await supabase.storage.listBuckets();
      const bucketExists = buckets?.some(b => b.name === bucketName);
      
      if (!bucketExists) {
        await supabase.storage.createBucket(bucketName, {
          public: true,
          fileSizeLimit: 2 * 1024 * 1024, // 2MB
          allowedMimeTypes: ['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/svg+xml']
        });
      }
    } catch (bucketError) {
      console.log('Bucket check/create error (may already exist):', bucketError);
    }

    // Upload to Supabase Storage
    const { data: uploadData, error: uploadError } = await supabase.storage
      .from(bucketName)
      .upload(path, buffer, {
        contentType: logo.type,
        upsert: true,
      });

    if (uploadError) {
      console.error('Upload error:', uploadError);
      return NextResponse.json(
        { error: 'Failed to upload logo: ' + uploadError.message },
        { status: 500 }
      );
    }

    // Get public URL
    const { data: urlData } = supabase.storage
      .from(bucketName)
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
      const { data: existingSettings } = await supabase
        .from('email_settings')
        .select('id')
        .eq('is_active', true)
        .single();

      if (existingSettings) {
        await supabase
          .from('email_settings')
          .update({ 
            company_logo_url: publicUrl,
            updated_at: new Date().toISOString()
          })
          .eq('id', existingSettings.id);
      }
    } catch (dbError) {
      console.log('Database update skipped (table may not exist):', dbError);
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

    const supabase = auth.supabase || (await createServerClient());

    // Extract path from URL
    const urlObj = new URL(url);
    const publicUrlMarker = '/storage/v1/object/public/branding/';
    const publicUrlIndex = urlObj.pathname.indexOf(publicUrlMarker);

    if (publicUrlIndex >= 0) {
      const filePath = decodeURIComponent(
        urlObj.pathname.slice(publicUrlIndex + publicUrlMarker.length)
      );
      
      const { error: deleteError } = await supabase.storage
        .from('branding')
        .remove([filePath]);

      if (deleteError) {
        console.error('Delete error:', deleteError);
      }
    }

    // Update email_settings to remove logo URL
    try {
      const { data: existingSettings } = await supabase
        .from('email_settings')
        .select('id')
        .eq('is_active', true)
        .single();

      if (existingSettings) {
        await supabase
          .from('email_settings')
          .update({ 
            company_logo_url: null,
            updated_at: new Date().toISOString()
          })
          .eq('id', existingSettings.id);
      }
    } catch (dbError) {
      console.log('Database update skipped:', dbError);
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
