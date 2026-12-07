import { AccountShell } from '../ui/account-shell';
import { AuthForm } from '../ui/auth-form';
export default function Page() { return <AccountShell title="Forje sua história" description="Crie sua conta e confirme seu e-mail para começar."><AuthForm mode="register" /></AccountShell>; }
