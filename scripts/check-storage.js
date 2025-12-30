
const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');

// Simple env parser
function parseEnv(content) {
    const config = {};
    const lines = content.split('\n');
    for (const line of lines) {
        const match = line.match(/^([^=]+)=(.*)$/);
        if (match) {
            const key = match[1].trim();
            let value = match[2].trim();
            // Remove quotes if present
            if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
                value = value.slice(1, -1);
            }
            config[key] = value;
        }
    }
    return config;
}

// Load env vars
let envConfig = {};
try {
    envConfig = parseEnv(fs.readFileSync(path.resolve(__dirname, '../.env.local'), 'utf-8'));
} catch (e) {
    console.log('Could not load .env.local, checking .env');
    try {
        envConfig = parseEnv(fs.readFileSync(path.resolve(__dirname, '../.env'), 'utf-8'));
    } catch (e) {
        console.error('Could not load .env files');
        process.exit(1);
    }
}

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || envConfig.NEXT_PUBLIC_SUPABASE_URL;
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || envConfig.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || envConfig.SUPABASE_SERVICE_ROLE_KEY || supabaseKey;

if (!supabaseUrl || !supabaseServiceKey) {
    console.error('Missing Supabase credentials');
    console.log('found:', { supabaseUrl: !!supabaseUrl, supabaseKey: !!supabaseKey });
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function checkStorage() {
    console.log('Checking Supabase Storage...');

    // List buckets
    const { data: buckets, error: bucketsError } = await supabase.storage.listBuckets();

    if (bucketsError) {
        console.error('Error listing buckets:', bucketsError.message);
        return;
    }

    console.log('Buckets found:', buckets.map(b => b.name));

    for (const bucket of buckets) {
        console.log(`\nContents of bucket '${bucket.name}':`);
        // List root files
        const { data: files, error: filesError } = await supabase.storage.from(bucket.name).list();
        if (filesError) {
            console.error(`Error listing contents of ${bucket.name}:`, filesError.message);
            continue;
        }

        if (files.length === 0) {
            console.log('  (empty root)');
        } else {
            files.forEach(f => console.log(`  - ${f.name} (${f.metadata ? f.metadata.mimetype : 'unknown'})`));
        }

        // If bucket is 'patterns', check specific subfolders
        if (bucket.name === 'patterns') {
            console.log(`  Checking 'textures' folder in patterns...`);
            const { data: textures } = await supabase.storage.from('patterns').list('textures');
            if (textures && textures.length > 0) {
                textures.forEach(f => console.log(`    - textures/${f.name}`));
            } else {
                console.log(`    (empty or missing 'textures' folder)`);
            }

            console.log(`  Checking 'thumbnails' folder in patterns...`);
            const { data: thumbs } = await supabase.storage.from('patterns').list('thumbnails');
            if (thumbs && thumbs.length > 0) {
                thumbs.forEach(f => console.log(`    - thumbnails/${f.name}`));
            } else {
                console.log(`    (empty or missing 'thumbnails' folder)`);
            }
        }
    }

    // Check Database Records
    console.log('\nChecking design_patterns table...');
    const { data: patterns, error: dbError } = await supabase
        .from('design_patterns')
        .select('name, texture_url, thumbnail_url')
        .order('created_at', { ascending: false })
        .limit(5);

    if (dbError) {
        console.error('Error fetching patterns:', dbError.message);
    } else {
        patterns.forEach(p => {
            console.log(`Pattern: ${p.name}`);
            console.log(`  Texture URL: ${p.texture_url}`);
            console.log(`  Thumbnail URL: ${p.thumbnail_url}`);
        });

        // Test access
        if (patterns && patterns.length > 0) {
            const p = patterns.find(x => x.texture_url.startsWith('http'));

            if (p) {
                console.log(`\nTesting access to: ${p.texture_url}`);
                try {
                    const res = await fetch(p.texture_url, { method: 'HEAD' });
                    console.log(`Status: ${res.status} ${res.statusText}`);
                    console.log(`Type: ${res.headers.get('content-type')}`);
                    console.log(`Size: ${res.headers.get('content-length')} bytes`);

                    if (p.thumbnail_url) {
                        console.log(`\nTesting thumbnail: ${p.thumbnail_url}`);
                        const tRes = await fetch(p.thumbnail_url, { method: 'HEAD' });
                        console.log(`Status: ${tRes.status} ${tRes.statusText}`);
                        console.log(`Type: ${tRes.headers.get('content-type')}`);
                        console.log(`Size: ${tRes.headers.get('content-length')} bytes`);
                    }
                } catch (e) {
                    console.error('Network error testing URLs:', e);
                }
            }
        }
    }
}

checkStorage();
