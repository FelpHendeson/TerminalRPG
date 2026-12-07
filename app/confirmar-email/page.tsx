import { AccountShell } from '../ui/account-shell';
import { AuthForm } from '../ui/auth-form';
export default function Page() { return <AccountShell title="Confirme seu e-mail" description="Solicite um novo link se o anterior expirou."><AuthForm mode="resend" /></AccountShell>; }
