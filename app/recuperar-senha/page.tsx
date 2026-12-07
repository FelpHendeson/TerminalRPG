import { AccountShell } from '../ui/account-shell';
import { AuthForm } from '../ui/auth-form';
export default function Page() { return <AccountShell title="Retome sua jornada" description="Enviaremos um link para você escolher uma nova senha."><AuthForm mode="recover" /></AccountShell>; }
