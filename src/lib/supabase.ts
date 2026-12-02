import { createClient } from '@supabase/supabase-js';

export const SUPABASE_URL =
  import.meta.env.VITE_SUPABASE_URL || 'https://gumrigyvattnbpojgazf.supabase.co';

export const SUPABASE_PUBLISHABLE_KEY =
  import.meta.env.VITE_SUPABASE_ANON_KEY ||
  'sb_publishable_1rXIiNQG5Xkg2bcw0hbJzw_qJdLe1xe';

export const INITIAL_ADMIN_EMAIL = (
  import.meta.env.VITE_INITIAL_ADMIN_EMAIL || 'sahil.hussain.div@gmail.com'
).toLowerCase();

export const PYTHON_RUNNER_URL = import.meta.env.VITE_PYTHON_RUNNER_URL || '';

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
  },
});

export function isSchemaMissingError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const err = error as { code?: string; message?: string };
  return (
    err.code === '42P01' ||
    err.code === 'PGRST205' ||
    err.code === 'PGRST202' ||
    Boolean(err.message?.includes('Could not find the table')) ||
    Boolean(err.message?.includes('does not exist'))
  );
}
