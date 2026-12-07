import Link from 'next/link';
import { AuthForm } from './ui/auth-form';
export default async function Home({ searchParams }: { searchParams: Promise<{ senha?: string; sessao?: string }> }) {
  const params = await searchParams;
  const notice = params.senha === 'alterada' ? 'Senha alterada. Entre novamente.' : params.sessao === 'expirada' ? 'Entre para acessar sua conta.' : '';
  return <main className="gateway"><section className="legend" aria-label="Terminal RPG"><Link className="brand" href="/">T<span>R</span></Link><p className="eyebrow">Um novo capítulo aguarda</p><h1>Além das ruínas,<br /><em>a sua lenda.</em></h1><p className="intro">O mundo esqueceu seus heróis.<br />É hora de escrever uma nova história.</p><div className="world-note"><span>01 / O despertar</span><span>Terminal RPG</span></div></section><section className="auth-panel" aria-label="Acesso à conta"><div className="panel-mark" aria-hidden="true">✧</div><p className="eyebrow">Terminal RPG</p><h2>Entre no reino</h2><p className="muted">Toda jornada começa com um nome.</p><AuthForm mode="login" notice={notice} /><p className="panel-footer">Sua história começa aqui.</p></section><footer className="site-footer">Terminal RPG <span>Fantasia • Aventura • Uma nova jornada</span></footer></main>;
}
