import 'server-only';
import type { SupabaseClient, User } from '@supabase/supabase-js';

// The database also checks the signed authentication method. A password session
// or editable user_metadata can never grant email verification.
export async function recordEmailVerification(supabase: SupabaseClient, user: User) {
  if (!user.email) return false;
  const { error } = await supabase.from('email_verifications').upsert(
    { user_id: user.id, email: user.email },
    { onConflict: 'user_id,email', ignoreDuplicates: true },
  );
  return !error;
}

export async function readEmailVerification(supabase: SupabaseClient, user: User) {
  if (!user.email) return { verified: false, unavailable: false };
  const { data, error } = await supabase.from('email_verifications')
    .select('verified_at').eq('user_id', user.id).eq('email', user.email).maybeSingle();
  return { verified: Boolean(data?.verified_at), unavailable: Boolean(error) };
}
