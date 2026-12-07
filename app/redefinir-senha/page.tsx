import { redirect } from 'next/navigation';
import { createClient } from '../../lib/supabase/server';
import { AccountShell } from '../ui/account-shell';
import { AuthForm } from '../ui/auth-form';
export default async function Page() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/recuperar-senha');
  return <AccountShell title="Uma nova senha" description="Após salvar, entre novamente com sua nova senha."><AuthForm mode="password" /></AccountShell>;
}
