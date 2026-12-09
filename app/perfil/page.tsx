import Link from 'next/link';
import { redirect } from 'next/navigation';
import { createClient } from '../../lib/supabase/server';
import { AccountShell } from '../ui/account-shell';
import { AuthForm } from '../ui/auth-form';
import { logout } from '../auth/actions';
import { readEmailVerification } from '../../lib/email-verification';
export default async function Page({ searchParams }: { searchParams: Promise<{ erro?: string; verificacao?: string }> }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/?sessao=expirada');
  const params = await searchParams;
  const { verified, unavailable } = await readEmailVerification(supabase, user);
  return <AccountShell title="Seu aventureiro" description="Cuide da sua conta antes da próxima jornada.">
    <p className="session-badge">● Sessão autenticada</p>
    <Link className="primary" href="/jogo">Entrar em Aurorus <span>→</span></Link>
    <div className="identity"><span>E-mail da conta</span><strong>{user.email}</strong><small>{verified ? 'E-mail verificado' : 'Verificação pendente'}</small></div>
    <section className="verification-box" aria-label="Verificação de e-mail">
      <h2>{verified ? 'Seu e-mail está verificado' : 'Verifique quando quiser'}</h2>
      <p className="field-hint">{verified ? 'Você pode solicitar outro link a qualquer momento.' : 'Sua conta já pode ser usada. Verifique seu e-mail quando puder para confirmar que ele pertence a você.'}</p>
      {unavailable || params.verificacao === 'erro' ? <p className="notice error">Não conseguimos consultar ou registrar a verificação agora. Você pode continuar usando sua conta e tentar novamente depois.</p> : null}
      <AuthForm mode="verify" />
    </section>
    <AuthForm mode="profile" name={typeof user.user_metadata.display_name === 'string' ? user.user_metadata.display_name : ''} />
    <Link className="secondary" href="/redefinir-senha">Alterar senha</Link>
    {params.erro ? <p className="notice error">Não foi possível encerrar a sessão. Tente novamente.</p> : null}
    <form action={logout}><button className="subtle-link logout" type="submit">Sair de todas as sessões</button></form>
    <p className="field-hint">Sua conta está pronta. A jornada em Aurorus começa no botão acima.</p>
  </AccountShell>;
}
