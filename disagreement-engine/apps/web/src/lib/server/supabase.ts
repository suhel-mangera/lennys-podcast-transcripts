// apps/web/src/lib/server/supabase.ts

import { createClient } from '@supabase/supabase-js';
import { SUPABASE_SERVICE_KEY } from '$env/static/private';
import { PUBLIC_SUPABASE_URL } from '$env/static/public';

// Service role client for admin operations
export const supabaseAdmin = createClient(
  PUBLIC_SUPABASE_URL, 
  SUPABASE_SERVICE_KEY
);
