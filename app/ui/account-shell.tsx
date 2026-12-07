import Link from 'next/link';
export function AccountShell({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return <main className="account-page"><Link href="/" className="account-brand">✧ Terminal RPG</Link><section className="auth-panel account-panel"><p className="eyebrow">Sua jornada</p><h1>{title}</h1><p className="muted">{description}</p>{children}</section><footer className="account-footer">O próximo capítulo começa com você.</footer></main>;
}
