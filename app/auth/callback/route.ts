import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '../../../lib/supabase/server';
import { safeNext } from '../../../lib/auth-validation';
import { recordEmailVerification } from '../../../lib/email-verification';
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get('code');
  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error && data.user) {
      const recorded = await recordEmailVerification(supabase, data.user);
      const next = safeNext(request.nextUrl.searchParams.get('next'));
      const destination = next === '/perfil' && !recorded ? '/perfil?verificacao=erro' : next;
      return NextResponse.redirect(new URL(destination, request.url));
    }
  }
  return NextResponse.redirect(new URL('/auth/erro', request.url));
}
