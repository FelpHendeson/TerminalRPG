'use client';
import { useCallback, useEffect, useState } from 'react';
import {
  avancarCumpridos, lerEstadoTutorial, oQueMostrar, PASSOS_TUTORIAL, TUTORIAL_INICIAL,
  type AbaJogo, type ContextoTutorial, type EstadoTutorial,
} from '../../lib/game';

const NOMES_ABA: Record<AbaJogo, string> = {
  jornada: 'Jornada', status: 'Status', alma: 'Alma', loja: 'Loja', mochila: 'Mochila', oficios: 'Ofícios', bestiario: 'Bestiário', social: 'Social',
};

function chave(userId: string) {
  return `aurorus:tutorial:${userId}`;
}

/** Estado do tutorial guardado no navegador (é preferência de interface, não faz parte do save). */
export function useTutorial(userId: string) {
  const [estado, setEstado] = useState<EstadoTutorial>(TUTORIAL_INICIAL);
  const [pronto, setPronto] = useState(false);

  useEffect(() => {
    try {
      setEstado(lerEstadoTutorial(window.localStorage.getItem(chave(userId))));
    } catch {
      /* sem localStorage: tutorial só desta sessão */
    }
    setPronto(true);
  }, [userId]);

  const salvar = useCallback((novo: EstadoTutorial) => {
    setEstado(novo);
    try { window.localStorage.setItem(chave(userId), JSON.stringify(novo)); } catch { /* ignora */ }
  }, [userId]);

  return { estado, salvar, pronto };
}

/** Aba que o passo atual pede, para a interface destacar. */
export function abaDestacada(estado: EstadoTutorial, c: ContextoTutorial): AbaJogo | null {
  const m = oQueMostrar(estado, c);
  if (m?.tipo !== 'passo' || !m.passo.aba || m.passo.aba === c.aba) return null;
  return m.passo.aba;
}

export function Tutorial({ estado, salvar, contexto, irPara }: {
  estado: EstadoTutorial;
  salvar: (e: EstadoTutorial) => void;
  contexto: ContextoTutorial;
  irPara: (aba: AbaJogo) => void;
}) {
  const [manual, setManual] = useState(false);
  const atual = avancarCumpridos(estado, contexto);

  useEffect(() => {
    if (atual !== estado) salvar(atual);
  }, [atual, estado, salvar]);

  const m = oQueMostrar(atual, contexto);

  return (
    <>
      {m ? (
        <section className="jg-card jg-tutorial" aria-live="polite">
          <p className="jg-tutorial-rotulo">
            {m.tipo === 'passo' ? `Tutorial · ${m.indice + 1} de ${PASSOS_TUTORIAL.length}` : 'Dica do Sistema'}
          </p>
          <h3 className="jg-tutorial-titulo">{m.tipo === 'passo' ? m.passo.titulo : m.dica.titulo}</h3>
          <p className="jg-desc">{m.tipo === 'passo' ? m.passo.texto : m.dica.texto}</p>
          <div className="jg-botoes jg-tutorial-botoes">
            {m.tipo === 'passo' && m.passo.aba && m.passo.aba !== contexto.aba ? (
              <button className="jg-mini-btn" onClick={() => irPara(m.passo.aba!)}>Abrir {NOMES_ABA[m.passo.aba]}</button>
            ) : null}
            {m.tipo === 'passo' && m.passo.concluido ? (
              <button className="jg-mini-btn" onClick={() => salvar({ ...atual, passo: atual.passo + 1 })}>Pular passo</button>
            ) : (
              <button
                className="jg-mini-btn jg-tutorial-ok"
                onClick={() => salvar(m.tipo === 'dica' ? { ...atual, vistas: [...atual.vistas, m.dica.id] } : { ...atual, passo: atual.passo + 1 })}
              >Entendi</button>
            )}
            {m.tipo === 'passo' ? (
              <button className="jg-mini-btn" onClick={() => salvar({ ...atual, desligado: true })}>Desligar tutorial</button>
            ) : null}
          </div>
        </section>
      ) : null}

      <div className="jg-tutorial-links">
        <button className="subtle-link" onClick={() => setManual(true)}>Como jogar</button>
        {atual.desligado || atual.passo >= PASSOS_TUTORIAL.length ? (
          <button className="subtle-link" onClick={() => salvar(TUTORIAL_INICIAL)}>Rever tutorial</button>
        ) : null}
      </div>

      {manual ? <ComoJogar fechar={() => setManual(false)} /> : null}
    </>
  );
}

const SECOES: { titulo: string; itens: string[] }[] = [
  {
    titulo: 'O básico',
    itens: [
      'Vida, Mana e XP ficam no topo. Fome, Sede e Energia caem com o tempo; se uma delas zerar, você entra em privação e perde vida a cada hora.',
      'Toda ação gasta horas. À noite (19h às 6h) aparecem predadores que não saem de dia.',
      'Água: beba em lugares com a etiqueta "Água". Comida: "Coletar" e depois usar o alimento na Mochila. Energia: dormir.',
      'Abrigo: o Rochedo Oco tem abrigo natural; em outros lugares você precisa saber montar um. Dormir no abrigo recupera tudo e trata lesões.',
      'Seu progresso é salvo sozinho, neste navegador e na sua conta.',
    ],
  },
  {
    titulo: 'Explorar e lutar',
    itens: [
      'Em "Caminhos" você se move para os lugares vizinhos. Cada lugar tem um nível recomendado: respeite-o no começo.',
      'Num encontro: Observar mostra o que a criatura é, Recuar evita a luta, Atacar começa o combate. Territoriais deixam você ir; predadores nem sempre.',
      'No combate: Atacar, Defender (metade do dano), Observar (revela o ponto fraco), Fugir (depende da Destreza), magias e itens.',
      'Perder não mata: você desmaia e acorda horas depois, ferido e com uma lesão. Seus pontos não se perdem.',
      'Não existe loot mágico: criaturas deixam partes aproveitáveis (couro, presas, carne) que os ofícios transformam.',
    ],
  },
  {
    titulo: 'Crescer',
    itens: [
      'Pontos do Sistema vêm de criaturas derrotadas e plantas coletadas. Gaste na Loja: livros ensinam técnicas, magias, ofícios e equipamentos.',
      'Não há pontos de atributo para distribuir. Força sobe lutando, Destreza esquivando e fugindo, Vitalidade aguentando golpes, Inteligência conjurando. "Treinar 2h" também ajuda.',
      'Técnicas sobem de nível com o uso. Cada raça tem um limite natural de atributos, que sobe com a evolução racial.',
      'Raças não humanas têm Transformação (formas Parcial, Híbrida e Verdadeira), que custa mana por turno em combate.',
      'Títulos aparecem sozinhos por feitos e dão pequenos bônus. Veja em Status.',
    ],
  },
  {
    titulo: 'Magia e Bênção',
    itens: [
      'Magias são aprendidas por livro e conjuradas com mana. Cada raça tem afinidade com alguns elementos.',
      'A Bênção Elemental não se compra. Usar muito um elemento pode, um dia, chamar a atenção de quem governa aquele elemento.',
    ],
  },
  {
    titulo: 'Ofícios',
    itens: [
      'Aprenda um ofício na Loja (categoria Ofícios) e as receitas aparecem na aba Ofícios.',
      'Cozinha e alquimia precisam de um abrigo montado no local. Ofícios sobem de nível com o uso e às vezes rendem uma unidade a mais.',
    ],
  },
  {
    titulo: 'Alma',
    itens: [
      'Aço de Alma aparece raramente em lugares de energia espiritual intensa, e só para quem sabe identificar flora e fauna.',
      'Com três porções, a técnica de forja e um abrigo, você forja a Arma da Alma. Ela começa selada e cresce com você.',
      'Meditar leva ao mundo interior da arma. As escolhas ali constroem o vínculo; não há barra visível nem resposta certa.',
      'Com vínculo suficiente vêm as liberações e o Modo União. Criaturas também podem aceitar um contrato e lutar ao seu lado.',
      'O Despertar é uma provação que aparece perto do limite de nível e abre o caminho para o próximo patamar.',
    ],
  },
  {
    titulo: 'Social',
    itens: [
      'Outros jogadores veem só seu nome, raça, nível e feitos. Busque pelo nome para pedir amizade.',
      'Amigos trocam mensagens e podem formar grupos de até 4.',
    ],
  },
];

function ComoJogar({ fechar }: { fechar: () => void }) {
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => { if (e.key === 'Escape') fechar(); };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [fechar]);

  return (
    <div className="jg-modal" role="dialog" aria-modal="true" aria-label="Como jogar" onClick={fechar}>
      <div className="jg-card jg-modal-corpo" onClick={(e) => e.stopPropagation()}>
        <div className="jg-hud-linha">
          <h2 className="jg-titulo">Como jogar</h2>
          <button className="jg-mini-btn" onClick={fechar}>Fechar</button>
        </div>
        {SECOES.map((s, i) => (
          <details key={s.titulo} className="jg-manual" open={i === 0}>
            <summary>{s.titulo}</summary>
            <ul className="jg-lista">{s.itens.map((t) => <li key={t}>{t}</li>)}</ul>
          </details>
        ))}
      </div>
    </div>
  );
}
