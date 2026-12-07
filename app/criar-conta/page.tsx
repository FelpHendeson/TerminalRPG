import { AccountShell } from '../ui/account-shell';
import { AuthForm } from '../ui/auth-form';
export default function Page() { return <AccountShell title="Forje sua história" description="Crie sua conta e entre agora. Você pode verificar seu e-mail depois, pelo perfil."><AuthForm mode="register" /></AccountShell>; }
