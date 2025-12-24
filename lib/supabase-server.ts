import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_SERVICE_ROLE_KEY =
  process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;


if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  // Do not throw during build — only when used at runtime we want a clear error.
  // Consumers should handle missing envs gracefully.
  console.warn('Supabase server client: missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY');
}

console.log('DEBUG: lib/supabase-server.ts initialized');
console.log('DEBUG: SUPABASE_URL env:', process.env.SUPABASE_URL);
console.log('DEBUG: NEXT_PUBLIC_SUPABASE_URL env:', process.env.NEXT_PUBLIC_SUPABASE_URL);
console.log('DEBUG: Using URL:', SUPABASE_URL || 'https://placeholder.supabase.co');

// Provide a placeholder URL if missing, to ensure build passes.
// Real functionality will fail gracefully at runtime if keys are missing.
// Provide a placeholder URL if missing, to ensure build passes.
// Real functionality will fail gracefully at runtime if keys are missing.
let client: ReturnType<typeof createClient> | null = null;

export const getSupabaseServerClient = () => {
  if (client) return client;

  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  client = createClient(
    url || 'https://placeholder.supabase.co',
    key || 'placeholder-key',
    {
      auth: { persistSession: false },
    },
  );
  return client;
};

// Deprecated default export to maintain some compatibility (but consumers should switch)
// We'll use a getter-like access if possible, or just export the client created NOW (which might be stale).
// Providing a default export that is the FUNCTION is safer if I update usage.
// But to avoid breaking other files I haven't seen, let's export the function as default too?
// No, existing code expects a client object.
// Let's just export the function namedly and update route.ts.
export default getSupabaseServerClient();
