import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createClient } from '../../lib/supabase/server';
import { AccountShell } from '../ui/account-shell';
import { AuthForm } from '../ui/auth-form';
import { logout } from '../auth/actions';
export default async function Page({ searchParams }: { searchParams: Promise<{ erro?: string }> }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/?sessao=expirada');
  const params = await searchParams;
  return <AccountShell title="Seu aventureiro" description="Cuide da sua conta antes da próxima jornada."><p className="session-badge">● Sessão autenticada</p><div className="identity"><span>E-mail da conta</span><strong>{user.email}</strong><small>{user.email_confirmed_at ? 'E-mail confirmado' : 'Confirmação pendente'}</small></div><AuthForm mode="profile" name={user.user_metadata.display_name ?? ''} /><Link className="secondary" href="/redefinir-senha">Alterar senha</Link>{params.erro ? <p className="notice error">Não foi possível encerrar a sessão. Tente novamente.</p> : null}<form action={logout}><button className="subtle-link logout" type="submit">Sair de todas as sessões</button></form><p className="field-hint">Sua conta está pronta. As aventuras do jogo chegam em uma próxima etapa.</p></AccountShell>;
}
