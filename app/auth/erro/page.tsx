import Link from 'next/link';
import { AccountShell } from '../../ui/account-shell';
export default function Page() { return <AccountShell title="Este portal se fechou" description="O link é inválido, expirou ou já foi usado. Se abriu em outro navegador, volte ao navegador em que fez a solicitação."><Link className="secondary" href="/recuperar-senha">Solicitar recuperação de senha</Link><Link className="subtle-link" href="/confirmar-email">Solicitar confirmação de e-mail</Link><Link className="subtle-link" href="/">Voltar para a entrada</Link></AccountShell>; }
