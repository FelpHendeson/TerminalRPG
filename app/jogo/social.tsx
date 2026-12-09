'use client';
import { useCallback, useEffect, useState } from 'react';
import { CRITERIOS_RANKING, LIMITE_MENSAGEM, NOMES_CRITERIO, TAMANHO_MAXIMO_GRUPO, type CriterioRanking, type Mundo } from '../../lib/game';

/** Fase 3: outros transmigradores. Rankings, amigos, mensagens e grupos (dados no Supabase, protegidos por RLS). */

interface Perfil {
  user_id: string;
  nome: string;
  raca: string;
  nivel: number;
  despertares: number;
  dias: number;
  derrotas: number;
  analisadas: number;
  titulos: number;
  local: string | null;
}

interface Visao {
  me: string;
  perfil: Perfil | null;
  perfis: Perfil[];
  amizades: { userId: string; status: 'pending' | 'accepted'; enviado: boolean }[];
  naoLidas: Record<string, number>;
  grupo: { id: string; nome: string; lider: string; membros: string[]; convidados: string[] } | null;
  convites: { grupoId: string; nome: string; por: string }[];
}

interface Mensagem {
  id: number;
  sender: string;
  body: string;
  created_at: string;
}

type Estado = 'carregando' | 'indisponivel' | 'ok';

async function chamar(url: string, corpo?: object): Promise<{ ok: boolean; status: number; dados: Record<string, unknown> }> {
  const r = await fetch(url, corpo
    ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(corpo) }
    : { cache: 'no-store' });
  let dados: Record<string, unknown> = {};
  try { dados = await r.json(); } catch { /* resposta sem corpo */ }
  return { ok: r.ok, status: r.status, dados };
}

export function Social({ mundo, salvarAgora }: { mundo: Mundo; salvarAgora: () => void }) {
  const [estado, setEstado] = useState<Estado>('carregando');
  const [visao, setVisao] = useState<Visao | null>(null);
  const [aviso, setAviso] = useState('');
  const [conversa, setConversa] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    const r = await chamar('/api/jogo/social');
    if (r.status === 503) { setEstado('indisponivel'); return; }
    if (!r.ok) {
      setAviso('Não foi possível falar com o servidor agora.');
      setEstado((e) => (e === 'carregando' ? 'indisponivel' : e));
      return;
    }
    setVisao(r.dados as unknown as Visao);
    setEstado('ok');
  }, []);

  useEffect(() => {
    // Publica o progresso mais recente antes de abrir a aba, para o perfil refletir o jogo.
    salvarAgora();
    const t = setTimeout(carregar, 600);
    const i = setInterval(carregar, 30_000);
    return () => { clearTimeout(t); clearInterval(i); };
  }, [carregar, salvarAgora]);

  const agir = useCallback(async (url: string, corpo: object) => {
    const r = await chamar(url, corpo);
    setAviso(r.ok ? '' : String(r.dados.erro ?? 'Ação não permitida.'));
    await carregar();
    return r.ok;
  }, [carregar]);

  if (estado === 'carregando') return <section className="jg-card"><p className="jg-muted">Procurando outros transmigradores…</p></section>;
  if (estado === 'indisponivel' || !visao) {
    return (
      <section className="jg-card">
        <p className="eyebrow">Outros transmigradores</p>
        <p className="jg-muted">
          Rankings, amigos, mensagens e grupos ficam disponíveis assim que o banco de dados do jogo for atualizado.
          Seu progresso continua salvo normalmente.
        </p>
      </section>
    );
  }

  const nomeLocal = (id: string | null) => (id ? mundo.obter(id)?.nome ?? '—' : '—');
  const perfilDe = (id: string) => visao.perfis.find((p) => p.user_id === id);
  const amigos = visao.amizades.filter((a) => a.status === 'accepted');
  const recebidos = visao.amizades.filter((a) => a.status === 'pending' && !a.enviado);
  const enviados = visao.amizades.filter((a) => a.status === 'pending' && a.enviado);
  const grupo = visao.grupo;
  const souLider = grupo?.lider === visao.me;

  if (conversa) {
    return <Conversa me={visao.me} outro={perfilDe(conversa)} outroId={conversa} voltar={() => { setConversa(null); carregar(); }} />;
  }

  return (
    <>
      {aviso ? <p className="notice error" role="alert">{aviso}</p> : null}

      <section className="jg-card">
        <p className="eyebrow">Seu perfil público</p>
        {visao.perfil ? (
          <p className="jg-desc">
            {visao.perfil.nome} · {visao.perfil.raca} · nível {visao.perfil.nivel} · {visao.perfil.dias} dias · {visao.perfil.titulos} títulos
          </p>
        ) : (
          <p className="jg-muted">Seu perfil aparece aqui depois do próximo salvamento.</p>
        )}
        <p className="jg-muted">Outros veem só nome, raça, nível e feitos. Afinidades, Habilidade Especial e mochila ficam com você.</p>
      </section>

      <Ranking me={visao.me} />

      <section className="jg-card">
        <p className="eyebrow">Amigos · {amigos.length}</p>
        <Busca jaConhecidos={new Set(visao.amizades.map((a) => a.userId))} pedir={(id) => agir('/api/jogo/social/amigos', { acao: 'pedir', userId: id })} />
        {recebidos.map((a) => (
          <div key={a.userId} className="jg-hud-linha jg-tecnica">
            <span>{perfilDe(a.userId)?.nome ?? 'Transmigrador'} <small className="jg-muted">quer ser seu amigo</small></span>
            <span className="jg-botoes">
              <button className="jg-mini-btn" onClick={() => agir('/api/jogo/social/amigos', { acao: 'aceitar', userId: a.userId })}>Aceitar</button>
              <button className="jg-mini-btn" onClick={() => agir('/api/jogo/social/amigos', { acao: 'remover', userId: a.userId })}>Recusar</button>
            </span>
          </div>
        ))}
        {amigos.length === 0 && recebidos.length === 0 ? <p className="jg-muted">Nenhum amigo ainda. Busque outro transmigrador pelo nome.</p> : null}
        {amigos.map((a) => {
          const p = perfilDe(a.userId);
          const naoLidas = visao.naoLidas[a.userId] ?? 0;
          const podeConvidar = souLider && grupo && grupo.membros.length < TAMANHO_MAXIMO_GRUPO
            && !grupo.membros.includes(a.userId) && !grupo.convidados.includes(a.userId);
          return (
            <div key={a.userId} className="jg-livro">
              <div className="jg-hud-linha">
                <strong>{p?.nome ?? 'Transmigrador'} <small className="jg-muted">{p ? `${p.raca} · nív. ${p.nivel}` : ''}</small></strong>
                <span className="jg-botoes">
                  <button className="jg-mini-btn" onClick={() => setConversa(a.userId)}>Mensagens{naoLidas ? ` (${naoLidas})` : ''}</button>
                  {podeConvidar ? (
                    <button className="jg-mini-btn" onClick={() => agir('/api/jogo/social/grupo', { acao: 'convidar', userId: a.userId })}>Convidar</button>
                  ) : null}
                  <Desfazer onConfirmar={() => agir('/api/jogo/social/amigos', { acao: 'remover', userId: a.userId })} />
                </span>
              </div>
              {p ? <p className="jg-desc jg-muted">Em {nomeLocal(p.local)} · {p.dias} dias em Aurorus</p> : null}
            </div>
          );
        })}
        {enviados.length > 0 ? (
          <p className="jg-desc jg-muted">Pedidos enviados: {enviados.map((a) => perfilDe(a.userId)?.nome ?? 'Transmigrador').join(', ')}</p>
        ) : null}
      </section>

      <section className="jg-card">
        <p className="eyebrow">Grupo</p>
        {grupo ? (
          <>
            <h2 className="jg-titulo">{grupo.nome}</h2>
            <ul className="jg-lista">
              {grupo.membros.map((id) => {
                const p = id === visao.me ? visao.perfil : perfilDe(id);
                return (
                  <li key={id}>
                    {id === visao.me ? 'Você' : p?.nome ?? 'Transmigrador'}{id === grupo.lider ? ' (líder)' : ''}
                    {p ? <small className="jg-muted"> · nív. {p.nivel} · {nomeLocal(p.local)}</small> : null}
                  </li>
                );
              })}
            </ul>
            {grupo.convidados.length > 0 ? (
              <p className="jg-desc jg-muted">Convidados: {grupo.convidados.map((id) => perfilDe(id)?.nome ?? 'Transmigrador').join(', ')}</p>
            ) : null}
            <p className="jg-muted">Até {TAMANHO_MAXIMO_GRUPO} membros. {souLider ? 'Convide amigos pela lista acima.' : ''}</p>
            <button className="jg-mini-btn" onClick={() => agir('/api/jogo/social/grupo', { acao: 'sair' })}>
              {souLider ? 'Desfazer grupo' : 'Sair do grupo'}
            </button>
          </>
        ) : (
          <CriarGrupo criar={(nome) => agir('/api/jogo/social/grupo', { acao: 'criar', nome })} />
        )}
        {visao.convites.map((c) => (
          <div key={c.grupoId} className="jg-hud-linha jg-tecnica">
            <span>Convite para <strong>{c.nome}</strong> <small className="jg-muted">de {perfilDe(c.por)?.nome ?? 'um amigo'}</small></span>
            <span className="jg-botoes">
              {!grupo ? <button className="jg-mini-btn" onClick={() => agir('/api/jogo/social/grupo', { acao: 'aceitar', grupoId: c.grupoId })}>Entrar</button> : null}
              <button className="jg-mini-btn" onClick={() => agir('/api/jogo/social/grupo', { acao: 'recusar', grupoId: c.grupoId })}>Recusar</button>
            </span>
          </div>
        ))}
      </section>
    </>
  );
}

function Ranking({ me }: { me: string }) {
  const [criterio, setCriterio] = useState<CriterioRanking>('nivel');
  const [lista, setLista] = useState<Perfil[] | null>(null);
  useEffect(() => {
    let cancelado = false;
    chamar(`/api/jogo/social/ranking?criterio=${criterio}`).then((r) => {
      if (!cancelado) setLista(r.ok ? ((r.dados.lista as Perfil[]) ?? []) : []);
    });
    return () => { cancelado = true; };
  }, [criterio]);
  return (
    <section className="jg-card">
      <p className="eyebrow">Ranking</p>
      <nav className="jg-abas jg-abas-mini" aria-label="Critério do ranking">
        {CRITERIOS_RANKING.map((c) => (
          <button key={c} className={criterio === c ? 'ativa' : ''} onClick={() => setCriterio(c)}>{NOMES_CRITERIO[c]}</button>
        ))}
      </nav>
      {lista === null ? <p className="jg-muted">Carregando…</p> : null}
      {lista?.length === 0 ? <p className="jg-muted">Ninguém no ranking ainda.</p> : null}
      <ol className="jg-ranking">
        {lista?.map((p, i) => (
          <li key={p.user_id} className={p.user_id === me ? 'voce' : ''}>
            <span className="jg-pos">{i + 1}</span>
            <span>{p.nome} <small className="jg-muted">{p.raca}</small></span>
            <strong>{p[criterio]}</strong>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Busca({ jaConhecidos, pedir }: { jaConhecidos: Set<string>; pedir: (id: string) => Promise<boolean> }) {
  const [nome, setNome] = useState('');
  const [resultado, setResultado] = useState<Perfil[] | null>(null);
  async function buscar() {
    const r = await chamar(`/api/jogo/social/buscar?nome=${encodeURIComponent(nome.trim())}`);
    setResultado(r.ok ? ((r.dados.lista as Perfil[]) ?? []) : []);
  }
  return (
    <div className="jg-busca">
      <form className="jg-linha-form" onSubmit={(e) => { e.preventDefault(); if (nome.trim().length >= 2) buscar(); }}>
        <input value={nome} maxLength={40} placeholder="Nome de um transmigrador" onChange={(e) => setNome(e.target.value)} aria-label="Buscar por nome" />
        <button className="jg-mini-btn" disabled={nome.trim().length < 2}>Buscar</button>
      </form>
      {resultado?.length === 0 ? <p className="jg-muted">Ninguém com esse nome.</p> : null}
      {resultado?.map((p) => (
        <div key={p.user_id} className="jg-hud-linha jg-tecnica">
          <span>{p.nome} <small className="jg-muted">{p.raca} · nív. {p.nivel}</small></span>
          {jaConhecidos.has(p.user_id) ? (
            <small className="jg-muted">já na lista</small>
          ) : (
            <button className="jg-mini-btn" onClick={async () => { if (await pedir(p.user_id)) setResultado(null); }}>Pedir amizade</button>
          )}
        </div>
      ))}
    </div>
  );
}

function CriarGrupo({ criar }: { criar: (nome: string) => Promise<boolean> }) {
  const [nome, setNome] = useState('');
  return (
    <>
      <p className="jg-muted">Você não está em um grupo. Crie um e convide amigos.</p>
      <form className="jg-linha-form" onSubmit={(e) => { e.preventDefault(); if (nome.trim()) criar(nome.trim()); }}>
        <input value={nome} maxLength={40} placeholder="Nome do grupo" onChange={(e) => setNome(e.target.value)} aria-label="Nome do grupo" />
        <button className="jg-mini-btn" disabled={!nome.trim()}>Criar grupo</button>
      </form>
    </>
  );
}

function Desfazer({ onConfirmar }: { onConfirmar: () => void }) {
  const [confirmando, setConfirmando] = useState(false);
  return confirmando ? (
    <button className="jg-mini-btn jg-perigo" onClick={onConfirmar}>Confirmar</button>
  ) : (
    <button className="jg-mini-btn" onClick={() => setConfirmando(true)}>Remover</button>
  );
}

function Conversa({ me, outro, outroId, voltar }: { me: string; outro?: Perfil; outroId: string; voltar: () => void }) {
  const [lista, setLista] = useState<Mensagem[]>([]);
  const [texto, setTexto] = useState('');
  const [erro, setErro] = useState('');
  const carregar = useCallback(async () => {
    const r = await chamar(`/api/jogo/social/mensagens?com=${outroId}`);
    if (r.ok) setLista((r.dados.lista as Mensagem[]) ?? []);
  }, [outroId]);
  useEffect(() => {
    carregar();
    const i = setInterval(carregar, 10_000);
    return () => clearInterval(i);
  }, [carregar]);
  async function enviar() {
    const r = await chamar('/api/jogo/social/mensagens', { para: outroId, texto });
    if (r.ok) { setTexto(''); setErro(''); carregar(); } else setErro(String(r.dados.erro ?? 'Não foi possível enviar.'));
  }
  return (
    <section className="jg-card">
      <div className="jg-hud-linha">
        <p className="eyebrow">Mensagens · {outro?.nome ?? 'Transmigrador'}</p>
        <button className="jg-mini-btn" onClick={voltar}>Voltar</button>
      </div>
      <ol className="jg-conversa">
        {lista.length === 0 ? <li className="jg-muted">Nenhuma mensagem ainda.</li> : null}
        {lista.map((m) => (
          <li key={m.id} className={m.sender === me ? 'minha' : ''}>
            <span>{m.body}</span>
            <small className="jg-muted">{new Date(m.created_at).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}</small>
          </li>
        ))}
      </ol>
      {erro ? <p className="notice error" role="alert">{erro}</p> : null}
      <form className="jg-linha-form" onSubmit={(e) => { e.preventDefault(); if (texto.trim()) enviar(); }}>
        <input value={texto} maxLength={LIMITE_MENSAGEM} placeholder="Escreva uma mensagem" onChange={(e) => setTexto(e.target.value)} aria-label="Mensagem" />
        <button className="jg-mini-btn" disabled={!texto.trim()}>Enviar</button>
      </form>
    </section>
  );
}
