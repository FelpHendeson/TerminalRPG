'use client';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  afinidadesPara, ATRIBUTOS_BASE, CATEGORIAS_LIVRO, Consumivel, Equipamento, Jornada, NOME_ATRIBUTO, NOMES_CATEGORIA_LIVRO,
  CUSTO_FORMA, CUSTO_LIBERACAO, CUSTO_UNIAO, HABILIDADE_DA_ARMA, NOMES_CONTRATO, NOMES_FORMA_ARMA, ACO_NECESSARIO,
  NOMES_COMPORTAMENTO, NOMES_ELEMENTO, NOMES_FORMA, NOMES_OFICIO, NOMES_ORIGEM, NOMES_PERIGO, nomeVariante, OFICIOS,
  obterTitulo, Personagem, planejarConjuracao, requisitoEvolucaoRacial, SLOTS_EQUIPAMENTO, TECNICA_TRANSFORMACAO,
  type AcaoJogador, type AtributoBase, type EventoBatalha, type JornadaSalva, type Resultado,
} from '../../lib/game';
import { criarCatalogoAurorus, criarMundoAurorus, LOCAL_INICIAL } from '../../lib/game/conteudo/aurorus';
import { Calibracao, type EscolhaCalibracao } from './calibracao';
import { Social } from './social';
import { formatarHora, textoEvento } from './textos';
import { abaDestacada, Tutorial, useTutorial } from './tutorial';

type Aba = 'jornada' | 'status' | 'alma' | 'loja' | 'mochila' | 'oficios' | 'bestiario' | 'social';
const ABAS: { id: Aba; nome: string }[] = [
  { id: 'jornada', nome: 'Jornada' },
  { id: 'status', nome: 'Status' },
  { id: 'alma', nome: 'Alma' },
  { id: 'loja', nome: 'Loja' },
  { id: 'mochila', nome: 'Mochila' },
  { id: 'oficios', nome: 'Ofícios' },
  { id: 'bestiario', nome: 'Bestiário' },
  { id: 'social', nome: 'Social' },
];

const NOMES_SLOT: Record<string, string> = { arma: 'Arma', cabeca: 'Cabeça', peito: 'Peito', maos: 'Mãos', pes: 'Pés', acessorio: 'Acessório' };

function chaveSave(userId: string) {
  return `aurorus:save:${userId}`;
}

export function Jogo({ userId, nomeConta }: { userId: string; nomeConta: string }) {
  const catalogo = useMemo(() => criarCatalogoAurorus(), []);
  const mundo = useMemo(() => criarMundoAurorus(), []);
  const ref = useRef<Jornada | null>(null);
  const [carregado, setCarregado] = useState(false);
  const [, setVersao] = useState(0);
  const [aba, setAba] = useState<Aba>('jornada');
  const tutorial = useTutorial(userId);
  const [aviso, setAviso] = useState('');
  const [eventosCombate, setEventosCombate] = useState<EventoBatalha[]>([]);
  const nuvemDisponivel = useRef(true);
  const timerNuvem = useRef<ReturnType<typeof setTimeout> | null>(null);

  const salvar = useCallback(() => {
    const j = ref.current;
    if (!j) return;
    const dados = j.toJSON();
    try {
      localStorage.setItem(chaveSave(userId), JSON.stringify(dados));
    } catch { /* armazenamento cheio ou bloqueado: segue sem salvar localmente */ }
    if (!nuvemDisponivel.current) return;
    if (timerNuvem.current) clearTimeout(timerNuvem.current);
    timerNuvem.current = setTimeout(() => {
      // Só desiste da nuvem quando o servidor diz que ela não existe (503) ou que a sessão caiu (401).
      // Falha de rede é passageira: o próximo save tenta de novo.
      fetch('/api/jogo/save', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(dados) })
        .then((r) => { if (r.status === 503 || r.status === 401) nuvemDisponivel.current = false; })
        .catch(() => { /* rede instável: tenta no próximo save */ });
    }, 2500);
  }, [userId]);

  /** Envia o save à nuvem já (sem esperar o intervalo), para o perfil público ficar em dia. */
  const salvarAgora = useCallback(() => {
    const j = ref.current;
    if (!j || !nuvemDisponivel.current) return;
    if (timerNuvem.current) clearTimeout(timerNuvem.current);
    fetch('/api/jogo/save', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(j.toJSON()) }).catch(() => {});
  }, []);

  // Carrega o save mais recente entre o do navegador e o da nuvem.
  useEffect(() => {
    let cancelado = false;
    (async () => {
      let local: JornadaSalva | null = null;
      try {
        const bruto = localStorage.getItem(chaveSave(userId));
        if (bruto) local = JSON.parse(bruto);
      } catch { local = null; }
      let nuvem: JornadaSalva | null = null;
      try {
        const r = await fetch('/api/jogo/save', { cache: 'no-store' });
        if (r.ok) nuvem = (await r.json()).save ?? null;
        else nuvemDisponivel.current = false;
      } catch { nuvemDisponivel.current = false; }
      if (cancelado) return;
      const escolhido = [local, nuvem].filter(Boolean).sort((a, b) => (b!.salvoEm ?? '').localeCompare(a!.salvoEm ?? ''))[0] ?? null;
      if (escolhido) {
        try {
          ref.current = Jornada.fromJSON(escolhido, mundo, catalogo);
        } catch {
          ref.current = null;
        }
      }
      setCarregado(true);
    })();
    return () => { cancelado = true; };
  }, [userId, mundo, catalogo]);

  const atualizar = useCallback(() => {
    setVersao((v) => v + 1);
    salvar();
  }, [salvar]);

  const agir = useCallback((fn: (j: Jornada) => Resultado) => {
    const j = ref.current;
    if (!j) return;
    const r = fn(j);
    setAviso(r.ok ? '' : r.motivo);
    if (!j.batalha) setEventosCombate([]);
    atualizar();
  }, [atualizar]);

  const agirEmCombate = useCallback((acao: AcaoJogador) => {
    const j = ref.current;
    if (!j) return;
    const r = j.agirEmCombate(acao);
    if (!r.ok) setAviso(r.motivo);
    else { setAviso(''); setEventosCombate((ev) => [...ev, ...(r.eventos ?? [])].slice(-14)); }
    atualizar();
  }, [atualizar]);

  function iniciar(e: EscolhaCalibracao) {
    const p = Personagem.criarTransmigrador({
      id: userId,
      nome: e.nome,
      racaId: e.racaId,
      afinidades: afinidadesPara(e.primaria, e.secundaria),
      habilidadeEspecialId: e.habilidadeEspecialId,
      localAtualId: LOCAL_INICIAL,
    });
    ref.current = Jornada.iniciar(p, mundo, catalogo);
    setAba('jornada');
    atualizar();
  }

  function recomecar() {
    try { localStorage.removeItem(chaveSave(userId)); } catch { /* nada */ }
    if (nuvemDisponivel.current) fetch('/api/jogo/save', { method: 'DELETE' }).catch(() => {});
    ref.current = null;
    setEventosCombate([]);
    setVersao((v) => v + 1);
  }

  if (!carregado) return <main className="jg-main"><p className="jg-muted">Conectando ao Sistema…</p></main>;

  const j = ref.current;
  if (!j) {
    return (
      <main className="jg-main">
        <Topo />
        <Calibracao nomeInicial={nomeConta} onConcluir={iniciar} />
      </main>
    );
  }

  const p = j.personagem;
  const s = p.statusFinais();
  const emCombate = j.batalha !== null;
  const contextoTutorial = { j, aba, emCombate };
  const destaque = tutorial.pronto ? abaDestacada(tutorial.estado, contextoTutorial) : null;

  return (
    <main className="jg-main">
      <Topo />
      <header className="jg-card jg-hud">
        <div className="jg-hud-linha">
          <div>
            <strong className="jg-nome">{p.nome}</strong>
            <span className="jg-muted"> · {p.raca.nome} · Nível {p.nivel}</span>
          </div>
          <div className="jg-relogio">{j.noite ? '☾' : '☀'} Dia {j.tempo.dia}, {formatarHora(j.tempo.hora)}</div>
        </div>
        <Barra rotulo="Vida" valor={p.vidaAtual} max={s.vidaMax} cor="vida" />
        <Barra rotulo="Mana" valor={p.manaAtual} max={s.manaMax} cor="mana" />
        <Barra rotulo="XP" valor={p.xp} max={Personagem.xpParaProximoNivel(p.nivel)} cor="xp" />
        <div className="jg-necessidades">
          <Mini rotulo="Fome" valor={p.necessidades.fome} />
          <Mini rotulo="Sede" valor={p.necessidades.sede} />
          <Mini rotulo="Energia" valor={p.necessidades.energia} />
          <span className="jg-pontos">{p.pontos} pts</span>
        </div>
        {p.lesionado || p.emPrivacao || p.esgotado ? (
          <p className="jg-alerta">
            {[p.lesionado && 'Lesionado', p.emPrivacao && 'Em privação', p.esgotado && 'Esgotado'].filter(Boolean).join(' · ')}
          </p>
        ) : null}
      </header>

      {!emCombate ? (
        <nav className="jg-abas" aria-label="Interface do Sistema">
          {ABAS.map((a) => (
            <button key={a.id} className={aba === a.id ? 'ativa' : destaque === a.id ? 'jg-destaque' : ''} onClick={() => setAba(a.id)}>{a.nome}</button>
          ))}
        </nav>
      ) : null}

      {tutorial.pronto ? (
        <Tutorial estado={tutorial.estado} salvar={tutorial.salvar} contexto={contextoTutorial} irPara={setAba} />
      ) : null}

      {aviso ? <p className="notice error" role="alert">{aviso}</p> : null}

      {j.cena && !emCombate ? (
        <MundoInterior j={j} agir={agir} />
      ) : emCombate ? (
        <Combate j={j} eventos={eventosCombate} agir={agirEmCombate} encerrar={() => { j.encerrarCombate(); setEventosCombate([]); atualizar(); }} />
      ) : aba === 'jornada' ? (
        <Exploracao j={j} agir={agir} />
      ) : aba === 'status' ? (
        <Status j={j} agir={agir} />
      ) : aba === 'alma' ? (
        <Alma j={j} agir={agir} />
      ) : aba === 'loja' ? (
        <Loja j={j} agir={agir} />
      ) : aba === 'mochila' ? (
        <Mochila j={j} agir={agir} />
      ) : aba === 'oficios' ? (
        <Oficios j={j} agir={agir} />
      ) : aba === 'social' ? (
        <Social mundo={mundo} salvarAgora={salvarAgora} />
      ) : (
        <Bestiario j={j} />
      )}

      {!emCombate ? <Recomecar onConfirmar={recomecar} /> : null}
    </main>
  );
}

function Topo() {
  return (
    <div className="jg-topo">
      <span className="account-brand jg-marca">✧ Aurorus</span>
      <Link className="subtle-link" href="/perfil">Conta</Link>
    </div>
  );
}

function Barra({ rotulo, valor, max, cor }: { rotulo: string; valor: number; max: number; cor: 'vida' | 'mana' | 'xp' }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (valor / max) * 100)) : 0;
  return (
    <div className="jg-barra">
      <span>{rotulo}</span>
      <div className="jg-trilho"><div className={`jg-preenche jg-${cor}`} style={{ width: `${pct}%` }} /></div>
      <span className="jg-num">{Math.floor(valor)}/{max}</span>
    </div>
  );
}

function Mini({ rotulo, valor }: { rotulo: string; valor: number }) {
  const estado = valor <= 0 ? 'critico' : valor < 30 ? 'baixo' : 'ok';
  return <span className={`jg-mini jg-${estado}`}>{rotulo} {Math.round(valor)}</span>;
}

type Agir = (fn: (j: Jornada) => Resultado) => void;

function Exploracao({ j, agir }: { j: Jornada; agir: Agir }) {
  const local = j.local;
  const c = j.criaturaDoEncontro();
  const p = j.personagem;
  const conhecida = c ? p.bestiario[c.id]?.observada : false;
  return (
    <>
      <section className="jg-card">
        <p className="eyebrow">{local.nome}</p>
        <p className="jg-desc">{local.descricao}</p>
        <div className="jg-tags">
          {local.agua ? <span className="jg-tag">Água</span> : null}
          {j.temAbrigoAqui ? <span className="jg-tag">Seu abrigo</span> : local.abrigoNatural ? <span className="jg-tag">Abrigo natural</span> : null}
          {local.mana > 1 ? <span className="jg-tag">Mana densa</span> : null}
          <span className="jg-tag">Nível sugerido {local.nivelRecomendado}</span>
        </div>
      </section>

      {c && j.encontro ? (
        <section className="jg-card jg-encontro">
          <p className="eyebrow">{j.encontro.fase === 'aviso' ? 'Território' : j.encontro.fase === 'percebido' ? 'À espreita' : 'Avistado'}</p>
          <h2 className="jg-titulo">{conhecida ? c.nome : 'Criatura desconhecida'}</h2>
          {conhecida ? <p className="jg-desc">{NOMES_PERIGO[c.perigo]} · {NOMES_COMPORTAMENTO[c.comportamento]}{c.inteligente ? ' · Inteligente' : ''}</p> : null}
          <div className="jg-acoes">
            <button onClick={() => agir((x) => x.responderEncontro('observar'))}>Observar</button>
            {j.podeContratar() ? <button onClick={() => agir((x) => x.responderEncontro('contrato'))}>Propor contrato</button> : null}
            {j.podeNegociar() ? <button onClick={() => agir((x) => x.responderEncontro('negociar'))}>Negociar</button> : null}
            <button onClick={() => agir((x) => x.responderEncontro('recuar'))}>Recuar</button>
            <button className="jg-perigo" onClick={() => agir((x) => x.responderEncontro('atacar'))}>Atacar</button>
          </div>
        </section>
      ) : (
        <section className="jg-card">
          <div className="jg-acoes">
            <button onClick={() => agir((x) => x.explorar())}>Explorar <small>2h</small></button>
            <button onClick={() => agir((x) => x.coletar())}>Coletar <small>2h</small></button>
            {local.agua ? <button onClick={() => agir((x) => x.beber())}>Beber água <small>1h</small></button> : null}
            {j.podeMontarAbrigo() ? <button onClick={() => agir((x) => x.montarAbrigo())}>Preparar abrigo <small>3h</small></button> : null}
            <button onClick={() => agir((x) => x.descansar())}>{j.temAbrigoAqui ? 'Dormir no abrigo' : 'Dormir ao relento'} <small>8h</small></button>
          </div>
          <p className="eyebrow jg-sub">Caminhos</p>
          <div className="jg-acoes">
            {j.mundo.vizinhos(local.id).map((v) => (
              <button key={v.id} onClick={() => agir((x) => x.viajar(v.id))}>
                {v.nome} <small>nív. {v.nivelRecomendado}</small>
              </button>
            ))}
          </div>
        </section>
      )}

      <Guia j={j} />
      <Registro j={j} />
    </>
  );
}

function Guia({ j }: { j: Jornada }) {
  const g = j.guia;
  const itens: [boolean, string][] = [
    [g.agua, 'Localize uma fonte de água'],
    [g.abrigo, 'Encontre um abrigo antes do anoitecer'],
    [g.alimento, 'Identifique fontes de alimento'],
    [g.evitouConfronto, 'Evite confrontos desnecessários'],
    [g.loja, 'Consulte os conhecimentos da Loja'],
  ];
  if (itens.every(([ok]) => ok)) return null;
  return (
    <section className="jg-card">
      <p className="eyebrow">Orientação inicial</p>
      <ul className="jg-guia">
        {itens.map(([ok, t]) => <li key={t} className={ok ? 'feito' : ''}>{ok ? '✓' : '○'} {t}</li>)}
      </ul>
    </section>
  );
}

function Registro({ j }: { j: Jornada }) {
  const ultimas = j.log.slice(-12).reverse();
  return (
    <section className="jg-card">
      <p className="eyebrow">Registros</p>
      <ol className="jg-log">
        {ultimas.map((m) => (
          <li key={m.id} className={`jg-msg-${m.tipo}`}>
            <span className="jg-hora">D{m.dia} {formatarHora(m.hora)}</span> {m.texto}
          </li>
        ))}
      </ol>
    </section>
  );
}

function Combate({ j, eventos, agir, encerrar }: { j: Jornada; eventos: EventoBatalha[]; agir: (a: AcaoJogador) => void; encerrar: () => void }) {
  const b = j.batalha!;
  const p = j.personagem;
  const terminou = b.estado !== 'em_andamento';
  const alvo = b.criaturasAtivas()[0] ?? b.criaturas[0];
  const reg = p.bestiario[alvo.modeloId];
  const conhecida = reg?.observada || b.foiObservada(alvo.id);
  const analisada = reg?.analisada;
  const sa = alvo.statusFinais();
  const magias = Object.keys(p.tecnicas).filter((t) => j.catalogo.magias.possui(t)).map((t) => j.catalogo.magias.exigir(t));
  const consumiveis = itensUnicos(p).filter((e) => e.item instanceof Consumivel);
  const hab = p.dadosHabilidadeEspecial;
  return (
    <>
      <section className="jg-card jg-combate">
        <p className="eyebrow">Combate · turno {b.turno}</p>
        <h2 className="jg-titulo">{conhecida ? alvo.nome : '???'}</h2>
        <p className="jg-desc">
          {conhecida
            ? `${NOMES_ORIGEM[alvo.definicao.origem]} · ${NOMES_PERIGO[alvo.perigo]} · ${NOMES_COMPORTAMENTO[alvo.comportamento]}`
            : 'Observe para saber o que é.'}
        </p>
        <Barra rotulo="Vida" valor={alvo.vidaAtual} max={sa.vidaMax} cor="vida" />
        {b.forma || b.escudoAtual > 0 || b.liberada || b.emUniao || b.temCompanheiro ? (
          <p className="jg-desc jg-efeito">
            {[
              b.forma && NOMES_FORMA[b.forma],
              b.escudoAtual > 0 && `Barreira ${b.escudoAtual}`,
              b.liberada && `${p.armaDaAlma?.nome ?? 'Arma'} liberada`,
              b.emUniao && `União (${b.turnosUniao} turnos)`,
              b.temCompanheiro && 'Companheiro lutando',
            ].filter(Boolean).join(' · ')}
          </p>
        ) : null}
        {analisada ? (
          <p className="jg-desc">Ataque {sa.ataque} · Defesa {sa.defesa} · Ponto fraco: {alvo.definicao.pontoFraco ?? '—'}</p>
        ) : null}
        <ol className="jg-log jg-log-combate">
          {eventos.map((ev, i) => <li key={i}>{textoEvento(ev, j, j.catalogo)}</li>)}
        </ol>
      </section>

      <section className="jg-card">
        {terminou ? (
          <button className="primary" onClick={encerrar}>Continuar <span>→</span></button>
        ) : (
          <>
            <div className="jg-acoes">
              <button className="jg-perigo" onClick={() => agir({ tipo: 'atacar', alvoId: alvo.id })}>Atacar</button>
              <button onClick={() => agir({ tipo: 'observar', alvoId: alvo.id })}>Observar</button>
              <button onClick={() => agir({ tipo: 'defender' })}>Defender</button>
              {hab.ativa && !b.comArmaConjurada ? (
                <button onClick={() => agir({ tipo: 'habilidade' })}>{hab.nome} <small>{hab.custoMana} mana</small></button>
              ) : null}
              <button onClick={() => agir({ tipo: 'fugir' })}>Fugir</button>
            </div>
            {p.armaDaAlma && p.armaEmpunhada && (p.armaDaAlma.liberacao > 0 || p.armaDaAlma.uniaoDespertada) ? (
              <>
                <p className="eyebrow jg-sub">Arma da Alma</p>
                <div className="jg-acoes">
                  {p.armaDaAlma.liberacao > 0 ? (
                    <button onClick={() => agir({ tipo: 'liberar' })}>
                      {b.liberada ? 'Suprimir' : `Liberar ${p.armaDaAlma.nome ?? ''}`} {b.liberada ? null : <small>{CUSTO_LIBERACAO[p.armaDaAlma.liberacao as 1 | 2]} mana/turno</small>}
                    </button>
                  ) : null}
                  {p.armaDaAlma.uniaoDespertada && !b.emUniao ? (
                    <button onClick={() => agir({ tipo: 'uniao' })}>Modo União <small>{CUSTO_UNIAO} mana/turno</small></button>
                  ) : null}
                </div>
              </>
            ) : null}
            {p.formasDisponiveis().length > 0 ? (
              <>
                <p className="eyebrow jg-sub">Transformação</p>
                <div className="jg-acoes">
                  {p.formasDisponiveis().filter((f) => f !== b.forma).map((f) => (
                    <button key={f} onClick={() => agir({ tipo: 'transformar', forma: f })}>
                      {NOMES_FORMA[f]} <small>{CUSTO_FORMA[f]} mana/turno</small>
                    </button>
                  ))}
                  {b.forma ? <button onClick={() => agir({ tipo: 'transformar', forma: null })}>Voltar ao normal</button> : null}
                </div>
              </>
            ) : null}
            {magias.length > 0 ? (
              <>
                <p className="eyebrow jg-sub">Magias</p>
                <div className="jg-acoes">
                  {magias.map((m) => {
                    const plano = planejarConjuracao(p.conjurador(m.id), m);
                    return (
                      <button key={m.id} onClick={() => agir({ tipo: 'conjurar', magiaId: m.id, alvoId: alvo.id })}>
                        {m.nome} <small>{plano.custo} mana{plano.danoSobrecarga ? ' · sobrecarga' : ''}</small>
                      </button>
                    );
                  })}
                </div>
              </>
            ) : null}
            {consumiveis.length > 0 ? (
              <>
                <p className="eyebrow jg-sub">Itens</p>
                <div className="jg-acoes">
                  {consumiveis.map((e) => (
                    <button key={e.item.id} onClick={() => agir({ tipo: 'usarItem', itemId: e.item.id })}>
                      {e.item.nome} <small>×{e.quantidade}</small>
                    </button>
                  ))}
                </div>
              </>
            ) : null}
          </>
        )}
      </section>
    </>
  );
}

function Status({ j, agir }: { j: Jornada; agir: Agir }) {
  const p = j.personagem;
  const s = p.statusFinais();
  const h = p.habilidadeEspecial;
  const magias = Object.keys(p.tecnicas).filter((t) => j.catalogo.magias.possui(t));
  const outras = Object.keys(p.tecnicas).filter((t) => !j.catalogo.magias.possui(t) && t !== TECNICA_TRANSFORMACAO);
  const req = requisitoEvolucaoRacial(p.evolucaoRacial);
  const impEvolucao = p.impedimentoEvolucao();
  const faccoes = Object.entries(p.reputacao);
  return (
    <>
      <section className="jg-card">
        <p className="eyebrow">Identidade</p>
        <dl className="jg-dl">
          <dt>Raça</dt><dd>{p.bencao ? nomeVariante(p.racaId, p.bencao) : p.raca.nome} · evolução racial {p.evolucaoRacial}</dd>
          <dt>Nível</dt><dd>{p.nivel} · Despertares {p.despertares}{p.despertarPendente ? ' · Despertar pendente' : ''}</dd>
          <dt>Afinidades</dt>
          <dd>
            {NOMES_ELEMENTO[p.afinidades.primaria]} (primária)
            {p.afinidades.secundaria ? `, ${NOMES_ELEMENTO[p.afinidades.secundaria]} (secundária)` : ''}
            {p.afinidades.incompativel ? `, ${NOMES_ELEMENTO[p.afinidades.incompativel]} (incompatível)` : ''}
          </dd>
          <dt>Bênção Elemental</dt><dd>{p.bencao ? `${NOMES_ELEMENTO[p.bencao]} (dominação natural)` : 'Não recebida'}</dd>
          <dt>Dias sobrevividos</dt><dd>{j.diasSobrevividos}</dd>
        </dl>
        <ul className="jg-lista">{p.raca.textoPassivas.map((t) => <li key={t}>{t}</li>)}</ul>
      </section>

      <section className="jg-card">
        <p className="eyebrow">Atributos</p>
        <p className="jg-muted">Atributos sobem com esforço real: lutar, apanhar, esquivar, conjurar e treinar. O teto é o limite natural da raça.</p>
        {ATRIBUTOS_BASE.map((a: AtributoBase) => {
          const base = p.atributos()[a];
          const progresso = (p.estimulos[a] / Personagem.estimuloParaSubir(base)) * 100;
          return (
            <div key={a} className="jg-atributo">
              <div className="jg-hud-linha">
                <span>{NOME_ATRIBUTO[a]} <strong>{s[a]}</strong> <small className="jg-muted">/ limite {p.limiteAtributo(a)}</small></span>
                <button className="jg-mini-btn" onClick={() => agir((x) => x.treinar(a))}>Treinar 2h</button>
              </div>
              <div className="jg-trilho fino"><div className="jg-preenche jg-xp" style={{ width: `${Math.min(100, progresso)}%` }} /></div>
            </div>
          );
        })}
        <dl className="jg-dl jg-derivados">
          <dt>Ataque</dt><dd>{s.ataque}</dd>
          <dt>Defesa</dt><dd>{s.defesa}</dd>
          <dt>Crítico</dt><dd>{Math.round(s.critico * 100)}%</dd>
          <dt>Esquiva</dt><dd>{Math.round(s.esquiva * 100)}%</dd>
          <dt>Vazão</dt><dd>{s.vazao}</dd>
          <dt>Controle</dt><dd>{s.controle.toFixed(1)}</dd>
          <dt>Recuperação</dt><dd>{s.recuperacaoMana}/turno</dd>
        </dl>
      </section>

      <section className="jg-card">
        <p className="eyebrow">Evolução racial</p>
        <p className="jg-muted">Cada evolução aproxima o corpo do corpo espiritual e eleva os limites naturais.</p>
        {p.formasDisponiveis().length > 0 || p.conhece(TECNICA_TRANSFORMACAO) ? (
          <div className="jg-hud-linha jg-tecnica">
            <span>Transformação <small className="jg-muted">maestria {Math.floor(p.maestriaDe(TECNICA_TRANSFORMACAO))} · formas: {p.formasDisponiveis().map((f) => NOMES_FORMA[f]).join(', ') || '—'}</small></span>
            <button className="jg-mini-btn" onClick={() => agir((x) => x.praticarTransformacao())}>Treinar 2h</button>
          </div>
        ) : null}
        <div className="jg-hud-linha jg-tecnica">
          <span>Próxima evolução <small className="jg-muted">nível {req.nivel} · maestria {req.maestria}{p.conhece(TECNICA_TRANSFORMACAO) ? ' na transformação' : ' em uma técnica'}</small></span>
          <button className="jg-mini-btn" disabled={!!impEvolucao} onClick={() => agir((x) => x.evoluirRaca())}>Evoluir</button>
        </div>
        {impEvolucao ? <p className="jg-desc jg-muted">{impEvolucao}</p> : null}
      </section>

      {p.titulos.length > 0 || faccoes.length > 0 ? (
        <section className="jg-card">
          <p className="eyebrow">Títulos e relações</p>
          <ul className="jg-lista">
            {p.titulos.map((id) => {
              const t = obterTitulo(id);
              return t ? <li key={id}><strong>{t.nome}</strong> · {t.descricao}</li> : null;
            })}
          </ul>
          {faccoes.map(([f, v]) => (
            <p key={f} className="jg-desc">{NOMES_FACCAO[f] ?? f}: {v >= 3 ? 'amistosos' : v > 0 ? 'curiosos' : v < 0 ? 'hostis' : 'neutros'}</p>
          ))}
        </section>
      ) : null}

      <section className="jg-card">
        <p className="eyebrow">Habilidade Especial</p>
        <h2 className="jg-titulo">{p.dadosHabilidadeEspecial.nome}</h2>
        <p className="jg-desc">{p.dadosHabilidadeEspecial.descricao}</p>
        <p className="jg-desc jg-efeito">{p.dadosHabilidadeEspecial.efeitoNoJogo}</p>
        <p className="jg-desc">Nível {h.nivel} · Maestria {Math.floor(h.maestria)}</p>
      </section>

      <section className="jg-card">
        <p className="eyebrow">Técnicas e magias</p>
        {Object.keys(p.tecnicas).length === 0 ? <p className="jg-muted">Nenhuma ainda. Livros da Loja ensinam fundamentos; a prática traz domínio.</p> : null}
        {magias.map((id) => {
          const m = j.catalogo.magias.exigir(id);
          return (
            <div key={id} className="jg-hud-linha jg-tecnica">
              <span>{m.nome} <small className="jg-muted">aba {m.aba} · {NOMES_ELEMENTO[m.elemento]} · maestria {Math.floor(p.maestriaDe(id))}</small></span>
              <button className="jg-mini-btn" onClick={() => agir((x) => x.praticarMagia(id))}>Praticar 1h</button>
            </div>
          );
        })}
        {outras.map((id) => (
          <div key={id} className="jg-tecnica">
            {j.catalogo.tecnicas.exigir(id).nome} <small className="jg-muted">maestria {Math.floor(p.maestriaDe(id))}</small>
            <p className="jg-desc">{j.catalogo.tecnicas.exigir(id).descricao}</p>
          </div>
        ))}
      </section>
    </>
  );
}

function Loja({ j, agir }: { j: Jornada; agir: Agir }) {
  const p = j.personagem;
  return (
    <>
      <section className="jg-card">
        <p className="eyebrow">Loja do Sistema</p>
        <p className="jg-muted">Saldo: {p.pontos} pontos. Todo ser vivo tem valor em pontos, inclusive a flora. Livros têm assimilação assistida: ensinam, mas não dão domínio.</p>
      </section>
      {CATEGORIAS_LIVRO.map((cat) => (
        <section key={cat} className="jg-card">
          <p className="eyebrow">{NOMES_CATEGORIA_LIVRO[cat]}</p>
          {j.catalogo.livros.todos().filter((l) => l.categoria === cat).map((l) => {
            const imp = p.impedimentoLivro(l);
            const comprado = p.livroComprado(l.id);
            return (
              <div key={l.id} className="jg-livro">
                <div className="jg-hud-linha">
                  <strong>{l.nome}{l.aba ? <small className="jg-muted"> · aba {l.aba}</small> : null}</strong>
                  <button className="jg-mini-btn" disabled={!!imp} onClick={() => agir((x) => x.comprarLivro(l.id))}>
                    {comprado ? 'Assimilado' : `${l.preco} pts`}
                  </button>
                </div>
                <p className="jg-desc">{l.descricao}</p>
                {imp && !comprado && imp !== 'Pontos insuficientes.' ? <p className="jg-desc jg-muted">{imp}</p> : null}
              </div>
            );
          })}
        </section>
      ))}
    </>
  );
}

function Mochila({ j, agir }: { j: Jornada; agir: Agir }) {
  const p = j.personagem;
  const itens = itensUnicos(p);
  return (
    <>
      <section className="jg-card">
        <p className="eyebrow">Equipado</p>
        <dl className="jg-dl">
          {SLOTS_EQUIPAMENTO.map((slot) => {
            const e = p.equipado(slot);
            return (
              <div key={slot} className="jg-slot">
                <dt>{NOMES_SLOT[slot]}</dt>
                <dd>
                  {e ? e.nome : <span className="jg-muted">—</span>}
                  {e ? <button className="jg-mini-btn" onClick={() => agir((x) => x.personagem.desequipar(slot))}>Tirar</button> : null}
                </dd>
              </div>
            );
          })}
        </dl>
      </section>
      <section className="jg-card">
        <p className="eyebrow">Mochila · {p.inventario.espacosUsados}/{p.inventario.capacidade}</p>
        {itens.length === 0 ? <p className="jg-muted">Vazia. Você chegou só com a roupa do corpo.</p> : null}
        {itens.map((e) => (
          <div key={e.item.id} className="jg-livro">
            <div className="jg-hud-linha">
              <strong>{e.item.nome} <small className="jg-muted">×{e.quantidade}</small></strong>
              {e.item instanceof Consumivel ? <button className="jg-mini-btn" onClick={() => agir((x) => x.comer(e.item.id))}>Usar</button> : null}
              {p.companheiro?.tipo === 'besta' && ['carne_assada', 'carne_crua', 'fruta_azulada', 'raiz_amarga'].includes(e.item.id) ? (
                <button className="jg-mini-btn" onClick={() => agir((x) => x.alimentarCompanheiro(e.item.id))}>Alimentar companheiro</button>
              ) : null}
              {e.item instanceof Equipamento ? <button className="jg-mini-btn" onClick={() => agir((x) => x.personagem.equipar(e.item.id))}>Equipar</button> : null}
            </div>
            {e.item.descricao ? <p className="jg-desc">{e.item.descricao}</p> : null}
          </div>
        ))}
      </section>
    </>
  );
}

function MundoInterior({ j, agir }: { j: Jornada; agir: Agir }) {
  const cena = j.cena!;
  return (
    <section className="jg-card jg-interior">
      <p className="eyebrow">Mundo interior</p>
      <p className="jg-desc">{cena.texto}</p>
      <div className="jg-opcoes-cena">
        {cena.opcoes.map((o, i) => (
          <button key={i} onClick={() => agir((x) => x.responderCena(i))}>{o.texto}</button>
        ))}
      </div>
    </section>
  );
}

function Alma({ j, agir }: { j: Jornada; agir: Agir }) {
  const p = j.personagem;
  const a = p.armaDaAlma;
  const hab = HABILIDADE_DA_ARMA[p.habilidadeEspecial.id];
  const comp = p.companheiro;
  const dadosComp = comp ? j.catalogo.criaturas.obter(comp.criaturaId) : undefined;
  return (
    <>
      <section className="jg-card">
        <p className="eyebrow">Arma da Alma</p>
        {!a ? (
          <>
            <p className="jg-desc">
              Aço de Alma surge onde a energia espiritual é abundante. Com {ACO_NECESSARIO} porções, saber forjar e um abrigo, a Forja Guiada
              produz sempre a mesma coisa: uma espada neutra, selada, que só ganha forma verdadeira pela relação com o próprio espírito.
            </p>
            <p className="jg-desc jg-muted">Aço de Alma na mochila: {p.inventario.quantidade('aco_de_alma')}/{ACO_NECESSARIO}</p>
            <button className="jg-mini-btn" onClick={() => agir((x) => x.forjarArmaDaAlma())}>Forjar <small>6h</small></button>
          </>
        ) : (
          <>
            <h2 className="jg-titulo">{a.nome ?? 'Espada selada'}</h2>
            <p className="jg-desc">
              {a.liberacao === 0 ? 'Selada · espada neutra' : `${a.liberacao === 1 ? 'Primeira Liberação' : 'Liberação Superior'} · ${a.forma ? NOMES_FORMA_ARMA[a.forma] : ''}`}
              {' · '}maestria {Math.floor(a.maestria)}{a.uniaoDespertada ? ' · Modo União' : ''}
            </p>
            {a.liberacao > 0 ? <p className="jg-desc jg-efeito">{hab.nome}: {hab.descricao}</p> : null}
            <div className="jg-acoes">
              <button onClick={() => agir((x) => x.personagem.alternarArmaDaAlma())}>{p.armaEmpunhada ? 'Guardar a arma' : 'Empunhar'}</button>
              {!a.nomePendente ? <button onClick={() => agir((x) => x.meditar())}>Meditar com a arma <small>2h</small></button> : null}
            </div>
            {a.nomePendente ? <NomeEspirito onNomear={(nome) => agir((x) => x.nomearArma(nome))} /> : null}
            <p className="jg-muted">O espírito tem vontade própria. Ele não é uma ferramenta, e o que vocês constroem não aparece em números.</p>
          </>
        )}
      </section>

      <section className="jg-card">
        <p className="eyebrow">Companheiro</p>
        {comp && dadosComp ? (
          <>
            <h2 className="jg-titulo">{comp.apelido ?? dadosComp.nome}</h2>
            <p className="jg-desc">{dadosComp.nome} · {NOMES_CONTRATO[comp.tipo]} · nível {comp.nivel}{comp.tipo === 'besta' ? ` · ${comp.saciedade <= 0 ? 'faminto' : comp.saciedade < 40 ? 'com fome' : 'alimentado'}` : ''}</p>
            <NomeCompanheiro atual={comp.apelido ?? ''} onNomear={(n) => agir((x) => x.nomearCompanheiro(n))} />
            <button className="jg-mini-btn" onClick={() => agir((x) => x.desfazerContrato())}>Desfazer contrato</button>
          </>
        ) : (
          <p className="jg-muted">
            Nenhum. Com o livro de vínculos, você pode propor contrato a bestas (com comida) e a espíritos (com mana) quando os encontrar.
            Ninguém é obrigado a aceitar.
          </p>
        )}
      </section>

      {p.despertarPendente ? (
        <section className="jg-card">
          <p className="eyebrow">Despertar</p>
          <p className="jg-desc">
            Seu nível chegou a um marco. A provação do Despertar torna sua natureza mais pronunciada, mas pode falhar e ferir.
            Chegue inteiro, alimentado e descansado.
          </p>
          <button className="jg-mini-btn" onClick={() => agir((x) => x.tentarDespertar())}>Tentar o Despertar <small>8h</small></button>
        </section>
      ) : null}
    </>
  );
}

function NomeEspirito({ onNomear }: { onNomear: (nome: string) => void }) {
  const [nome, setNome] = useState('');
  return (
    <form className="jg-linha-form" onSubmit={(e) => { e.preventDefault(); onNomear(nome); }}>
      <input value={nome} maxLength={30} placeholder="O nome que você ouviu" onChange={(e) => setNome(e.target.value)} aria-label="Nome do espírito" />
      <button className="jg-mini-btn" disabled={nome.trim().length < 2}>Chamar</button>
    </form>
  );
}

function NomeCompanheiro({ atual, onNomear }: { atual: string; onNomear: (nome: string) => void }) {
  const [nome, setNome] = useState(atual);
  return (
    <form className="jg-linha-form" onSubmit={(e) => { e.preventDefault(); onNomear(nome); }}>
      <input value={nome} maxLength={24} placeholder="Dar um nome" onChange={(e) => setNome(e.target.value)} aria-label="Nome do companheiro" />
      <button className="jg-mini-btn">Salvar</button>
    </form>
  );
}

const NOMES_FACCAO: Record<string, string> = { goblins_encosta: 'Goblins da Encosta' };

function Oficios({ j, agir }: { j: Jornada; agir: Agir }) {
  const receitas = j.receitasConhecidas();
  return (
    <>
      <section className="jg-card">
        <p className="eyebrow">Ofícios</p>
        <p className="jg-muted">
          Nada cai pronto: o que você cria vem das partes que aproveitou e do que sabe fazer. Livros de ofício estão na Loja.
          Cozinha e alquimia precisam de um abrigo montado no local.
        </p>
      </section>
      {receitas.length === 0 ? null : OFICIOS.map((o) => {
        const lista = receitas.filter((r) => r.oficio === o);
        if (lista.length === 0) return null;
        return (
          <section key={o} className="jg-card">
            <p className="eyebrow">{NOMES_OFICIO[o]}</p>
            {lista.map((r) => {
              const imp = j.impedimentoReceita(r);
              const ing = r.ingredientes.map((i) => `${i.quantidade}× ${j.catalogo.itens.exigir(i.itemId).nome}`).join(', ');
              return (
                <div key={r.id} className="jg-livro">
                  <div className="jg-hud-linha">
                    <strong>{r.nome} <small className="jg-muted">{r.horas}h</small></strong>
                    <button className="jg-mini-btn" disabled={!!imp} onClick={() => agir((x) => x.criar(r.id))}>Criar</button>
                  </div>
                  <p className="jg-desc">{ing}{r.exigeAbrigo ? ' · no abrigo' : ''}{r.maestriaMinima ? ` · maestria ${r.maestriaMinima}` : ''}</p>
                  {imp ? <p className="jg-desc jg-muted">{imp}</p> : null}
                </div>
              );
            })}
          </section>
        );
      })}
    </>
  );
}

function Bestiario({ j }: { j: Jornada }) {
  const p = j.personagem;
  const vistas = j.catalogo.criaturas.todos().filter((c) => p.bestiario[c.id]?.observada);
  return (
    <section className="jg-card">
      <p className="eyebrow">Bestiário pessoal · {vistas.length}/{j.catalogo.criaturas.todos().length}</p>
      {vistas.length === 0 ? <p className="jg-muted">Nada registrado. Observar uma criatura é tão valioso quanto vencê-la.</p> : null}
      {vistas.map((c) => {
        const r = p.bestiario[c.id];
        return (
          <div key={c.id} className="jg-livro">
            <strong>{c.nome}</strong>
            <p className="jg-desc">{NOMES_ORIGEM[c.origem]} · {NOMES_PERIGO[c.perigo]} · {NOMES_COMPORTAMENTO[c.comportamento]}{c.inteligente ? ' · Inteligente' : ''}</p>
            <p className="jg-desc">{c.descricao}</p>
            {r.analisada ? <p className="jg-desc jg-efeito">Ponto fraco: {c.pontoFraco ?? '—'}</p> : null}
            {r.derrotadas > 0 ? <p className="jg-desc jg-muted">Derrotadas: {r.derrotadas}</p> : null}
          </div>
        );
      })}
    </section>
  );
}

/** Agrupa pilhas do mesmo item numa linha só. */
function itensUnicos(p: Personagem) {
  const vistos = new Map<string, { item: ReturnType<Personagem['inventario']['listar']>[number]['item']; quantidade: number }>();
  for (const e of p.inventario.listar()) if (!vistos.has(e.item.id)) vistos.set(e.item.id, { item: e.item, quantidade: p.inventario.quantidade(e.item.id) });
  return [...vistos.values()];
}

function Recomecar({ onConfirmar }: { onConfirmar: () => void }) {
  const [confirmando, setConfirmando] = useState(false);
  return (
    <div className="jg-recomecar">
      {confirmando ? (
        <>
          <span className="jg-muted">Apagar este transmigrador e recomeçar?</span>
          <button className="jg-mini-btn jg-perigo" onClick={onConfirmar}>Sim, recomeçar</button>
          <button className="jg-mini-btn" onClick={() => setConfirmando(false)}>Cancelar</button>
        </>
      ) : (
        <button className="subtle-link" onClick={() => setConfirmando(true)}>Recomeçar jornada</button>
      )}
    </div>
  );
}
