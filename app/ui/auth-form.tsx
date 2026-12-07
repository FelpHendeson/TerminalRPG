'use client';
import Link from 'next/link';
import { useActionState } from 'react';
import { authenticate, changePassword, saveProfile, type FormState } from '../auth/actions';
type Mode = 'login' | 'register' | 'recover' | 'resend' | 'password' | 'profile';
const titles: Record<Mode, string> = { login: 'Entrar no reino', register: 'Criar minha conta', recover: 'Enviar link de recuperação', resend: 'Reenviar confirmação', password: 'Salvar nova senha', profile: 'Salvar perfil' };
export function AuthForm({ mode, name = '', notice = '' }: { mode: Mode; name?: string; notice?: string }) {
  const action = mode === 'password' ? changePassword : mode === 'profile' ? saveProfile : authenticate;
  const [state, submit, pending] = useActionState<FormState, FormData>(action, {});
  return <><form action={submit} className="auth-form"><input type="hidden" name="mode" value={mode} />
    {mode === 'register' || mode === 'profile' ? <label>Nome de aventureiro<input name="name" autoComplete="nickname" minLength={3} maxLength={32} defaultValue={name} required placeholder="Como deseja ser chamado?" /></label> : null}
    {['login', 'register', 'recover', 'resend'].includes(mode) ? <label>E-mail<input type="email" name="email" autoComplete="email" maxLength={254} required placeholder="seu@email.com" /></label> : null}
    {['login', 'register', 'password'].includes(mode) ? <label>{mode === 'password' ? 'Nova senha' : 'Senha'}<input type="password" name="password" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength={mode === 'login' ? 1 : 12} maxLength={128} required placeholder={mode === 'login' ? 'Sua senha' : 'Pelo menos 12 caracteres'} /></label> : null}
    {mode === 'register' || mode === 'password' ? <><label>Confirme a senha<input type="password" name="confirmation" autoComplete="new-password" minLength={12} maxLength={128} required placeholder="Digite a senha novamente" /></label><p className="field-hint">Use 12 a 128 caracteres. Prefira uma frase longa e exclusiva.</p></> : null}
    {mode === 'login' ? <Link className="forgot" href="/recuperar-senha">Esqueceu sua senha?</Link> : null}
    <div aria-live="polite" aria-atomic="true">{state.error ? <p className="notice error" role="alert">{state.error}</p> : state.success || notice ? <p className="notice success" role="status">{state.success || notice}</p> : null}</div>
    <button disabled={pending} className="primary" type="submit">{pending ? 'Aguarde…' : titles[mode]}<span aria-hidden="true"> →</span></button>
  </form>{mode === 'login' ? <><div className="divider">Sua primeira jornada?</div><Link className="secondary" href="/criar-conta">Criar conta</Link><Link className="subtle-link" href="/confirmar-email">Reenviar confirmação de e-mail</Link></> : mode !== 'profile' ? <Link className="subtle-link" href="/">← Voltar para a entrada</Link> : null}</>;
}
