'use server';
import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { createClient } from '../../lib/supabase/server';
import { authError, passwordError } from '../../lib/auth-validation';
export type FormState = { error?: string; success?: string };
const text = (form: FormData, key: string) => String(form.get(key) ?? '');
async function origin() {
  const value = (await headers()).get('origin');
  if (!value) throw new Error('Origem ausente.');
  return new URL(value).origin;
}
export async function authenticate(_previous: FormState, form: FormData): Promise<FormState> {
  const mode = text(form, 'mode');
  const email = text(form, 'email').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) return { error: 'Informe um e-mail válido.' };
  const supabase = await createClient();
  try {
    if (mode === 'login') {
      const { error } = await supabase.auth.signInWithPassword({ email, password: text(form, 'password') });
      if (error) return { error: authError(error) };
    } else if (mode === 'register') {
      const password = text(form, 'password');
      const invalid = passwordError(password, text(form, 'confirmation'));
      const name = text(form, 'name').trim();
      if (invalid) return { error: invalid };
      if (name.length < 3 || name.length > 32) return { error: 'Seu nome deve ter entre 3 e 32 caracteres.' };
      const { data, error } = await supabase.auth.signUp({ email, password, options: { data: { display_name: name }, emailRedirectTo: `${await origin()}/auth/callback` } });
      if (error) return { error: authError(error) };
      if (!data.session) return { error: 'Não foi possível iniciar sua sessão. Se já tem uma conta, entre com seu e-mail e senha.' };
    } else if (mode === 'recover') {
      const callback = `${await origin()}/auth/callback`;
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${callback}?next=/redefinir-senha` });
      if (error) return { error: authError(error) };
      return { success: 'Se houver uma conta elegível, enviaremos um link para seu e-mail. Confira o spam e abra o link neste navegador. Aguarde antes de solicitar outro.' };
    } else return { error: 'Solicitação inválida.' };
  } catch { return { error: 'Não foi possível conectar. Tente novamente em instantes.' }; }
  redirect('/perfil');
}
export async function requestVerification(_previous: FormState, _form: FormData): Promise<FormState> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user?.email) return { error: 'Sua sessão expirou. Entre novamente para verificar o e-mail.' };
  try {
    const { error } = await supabase.auth.signInWithOtp({
      email: user.email,
      options: { shouldCreateUser: false, emailRedirectTo: `${await origin()}/auth/callback` },
    });
    if (error) return { error: authError(error) };
    return { success: 'Enviamos um link para seu e-mail. Abra neste navegador para verificar sua conta. Você pode continuar usando o jogo enquanto isso.' };
  } catch { return { error: 'Não foi possível enviar agora. Tente novamente mais tarde; sua conta continua disponível.' }; }
}
export async function saveProfile(_previous: FormState, form: FormData): Promise<FormState> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'Sua sessão expirou. Entre novamente.' };
  const name = text(form, 'name').trim();
  if (name.length < 3 || name.length > 32) return { error: 'Seu nome deve ter entre 3 e 32 caracteres.' };
  const { error } = await supabase.auth.updateUser({ data: { display_name: name } });
  return error ? { error: authError(error) } : { success: 'Perfil atualizado.' };
}
export async function changePassword(_previous: FormState, form: FormData): Promise<FormState> {
  const invalid = passwordError(text(form, 'password'), text(form, 'confirmation'));
  if (invalid) return { error: invalid };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: 'O link expirou ou sua sessão terminou. Solicite um novo link de recuperação.' };
  const { error } = await supabase.auth.updateUser({ password: text(form, 'password') });
  if (error) return { error: authError(error) };
  const { error: logoutError } = await supabase.auth.signOut({ scope: 'global' });
  if (logoutError) return { success: 'Senha alterada. Saia da conta e entre novamente.' };
  redirect('/?senha=alterada');
}
export async function logout() {
  const supabase = await createClient();
  const { error } = await supabase.auth.signOut({ scope: 'global' });
  if (error) redirect('/perfil?erro=logout');
  redirect('/');
}
