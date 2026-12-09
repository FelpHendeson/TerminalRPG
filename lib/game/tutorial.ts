import type { Jornada } from './jornada';

/**
 * Tutorial do jogo: uma trilha curta de primeiros passos e dicas que aparecem na primeira vez que
 * cada situação acontece. Ensina sistemas, não conta história: nada aqui fala do passado do jogador.
 * O progresso fica fora do save (é preferência de interface).
 */

export type AbaJogo = 'jornada' | 'status' | 'alma' | 'loja' | 'mochila' | 'oficios' | 'bestiario' | 'social';

export interface ContextoTutorial {
  j: Jornada;
  aba: AbaJogo;
  emCombate: boolean;
}

export interface PassoTutorial {
  id: string;
  titulo: string;
  texto: string;
  /** Aba que o passo pede para abrir (a interface destaca). */
  aba?: AbaJogo;
  /** Concluído sozinho quando o jogador faz o que foi pedido. Sem isso, precisa de "Entendi". */
  concluido?: (c: ContextoTutorial) => boolean;
}

/** Trilha principal, em ordem. */
export const PASSOS_TUTORIAL: PassoTutorial[] = [
  {
    id: 'boas_vindas',
    titulo: 'Como ler a tela',
    texto:
      'No topo ficam Vida, Mana e XP. Fome, Sede e Energia caem com o tempo; se uma delas zerar, você fica fraco e começa a perder vida. Cada ação gasta horas do relógio, e à noite (19h às 6h) as criaturas ficam mais perigosas.',
  },
  {
    id: 'agua',
    titulo: 'Primeiro: água',
    texto:
      'Na aba Jornada, em "Caminhos", vá até o Riacho Musgoso e toque em "Beber água". Lugares com água mostram a etiqueta "Água".',
    aba: 'jornada',
    concluido: ({ j }) => j.guia.agua,
  },
  {
    id: 'comida',
    titulo: 'Comida',
    texto:
      'Toque em "Coletar" para procurar frutas e raízes. Depois abra a Mochila e use o alimento. Cuidado com o que parece bonito demais: nem tudo é comestível.',
    aba: 'mochila',
    concluido: ({ j }) => j.guia.alimento,
  },
  {
    id: 'abrigo',
    titulo: 'Abrigo antes da noite',
    texto:
      'O Rochedo Oco (vizinho da Clareira) tem um abrigo natural. Vá até lá e toque em "Preparar abrigo". Dormir no abrigo recupera tudo e trata lesões; dormir ao relento é arriscado.',
    aba: 'jornada',
    concluido: ({ j }) => j.guia.abrigo,
  },
  {
    id: 'loja',
    titulo: 'Pontos do Sistema e a Loja',
    texto:
      'Toda criatura derrotada e toda planta coletada valem pontos. Na Loja, os livros ensinam técnicas na hora, mas o domínio vem da prática. Um bom primeiro livro: Fundamentos da Sobrevivência Selvagem (12 pts).',
    aba: 'loja',
    concluido: ({ j }) => j.guia.loja,
  },
  {
    id: 'status',
    titulo: 'Seus atributos crescem com esforço',
    texto:
      'Na aba Status não há pontos para distribuir: Força sobe lutando, Destreza esquivando e fugindo, Vitalidade aguentando golpes, Inteligência conjurando. Você também pode "Treinar 2h". Cada raça tem um limite natural.',
    aba: 'status',
  },
  {
    id: 'cautela',
    titulo: 'Lutar é uma escolha',
    texto:
      'Ao encontrar uma criatura, "Observar" revela o que ela é (e dá XP). "Recuar" costuma ser a melhor resposta para algo desconhecido. Perder uma luta não mata: você desmaia e acorda ferido, com uma lesão.',
    aba: 'jornada',
  },
  {
    id: 'proximos',
    titulo: 'O que vem depois',
    texto:
      'Ofícios transformam o que você caça e coleta em comida, armas e preparados. Na aba Alma ficam a Arma da Alma, o companheiro e o Despertar. Em Social você encontra outros transmigradores. O botão "Como jogar" explica tudo de novo quando precisar.',
  },
];

export interface DicaTutorial {
  id: string;
  titulo: string;
  texto: string;
  quando: (c: ContextoTutorial) => boolean;
}

/** Dicas de situação: aparecem uma única vez, na primeira vez que a situação acontece. */
export const DICAS_TUTORIAL: DicaTutorial[] = [
  {
    id: 'encontro',
    titulo: 'Uma criatura apareceu',
    texto:
      'Observar mostra o que ela é e se é perigosa. Recuar evita a luta (predadores podem não deixar). Atacar começa o combate. Territoriais avisam antes de atacar: se você sair, elas deixam.',
    quando: ({ j }) => j.encontro !== null,
  },
  {
    id: 'combate',
    titulo: 'Combate',
    texto:
      'Cada ação é um turno: você age e depois a criatura. Observar revela o ponto fraco, Defender reduz o dano pela metade, Fugir depende da sua Destreza. Magias e itens aparecem abaixo quando você os tiver.',
    quando: ({ emCombate }) => emCombate,
  },
  {
    id: 'privacao',
    titulo: 'Seu corpo está pedindo algo',
    texto:
      'Uma necessidade está baixa. Sede se resolve bebendo onde há água; fome, comendo pela Mochila; energia, dormindo. Se zerar, você enfraquece e perde vida a cada hora.',
    quando: ({ j }) => Object.values(j.personagem.necessidades).some((v) => v < 30),
  },
  {
    id: 'noite',
    titulo: 'Anoiteceu',
    texto: 'À noite surgem predadores que de dia não aparecem. Se puder, durma num abrigo até amanhecer.',
    quando: ({ j }) => j.noite && !j.temAbrigoAqui,
  },
  {
    id: 'lesao',
    titulo: 'Você está lesionado',
    texto: 'A lesão reduz sua Vitalidade até ser tratada. Dormir num abrigo trata a lesão.',
    quando: ({ j }) => j.personagem.lesionado,
  },
  {
    id: 'cena',
    titulo: 'Mundo interior',
    texto:
      'Aqui não há resposta certa nem barra de amizade. O espírito tem vontade própria e reage ao que você escolhe; o vínculo se constrói com o tempo e liberta a forma verdadeira da arma.',
    quando: ({ j }) => j.cena !== null,
  },
  {
    id: 'aba_oficios',
    titulo: 'Ofícios',
    texto:
      'Receitas aparecem quando você aprende um ofício na Loja (categoria Ofícios). Cozinha e alquimia precisam de um abrigo montado no local.',
    quando: ({ aba }) => aba === 'oficios',
  },
  {
    id: 'aba_alma',
    titulo: 'Alma',
    texto:
      'Aço de Alma aparece raramente em lugares de energia espiritual intensa (como o Bosque Sombrio e o Lago Espelhado), e só quem sabe identificá-lo o encontra. Com três porções, saber forjar e um abrigo, você forja sua Arma da Alma.',
    quando: ({ aba }) => aba === 'alma',
  },
  {
    id: 'aba_bestiario',
    titulo: 'Bestiário',
    texto: 'Toda criatura que você observa entra aqui. Com o livro de Identificação ou a Habilidade Análise, você também registra o ponto fraco.',
    quando: ({ aba }) => aba === 'bestiario',
  },
  {
    id: 'aba_social',
    titulo: 'Social',
    texto: 'Outros transmigradores veem só seu nome, raça, nível e feitos. Busque alguém pelo nome para pedir amizade, trocar mensagens e formar um grupo.',
    quando: ({ aba }) => aba === 'social',
  },
];

export interface EstadoTutorial {
  /** Índice do passo atual da trilha principal (igual ao tamanho da trilha quando terminou). */
  passo: number;
  /** Ids das dicas já vistas. */
  vistas: string[];
  /** O jogador desligou o tutorial. */
  desligado: boolean;
}

export const TUTORIAL_INICIAL: EstadoTutorial = { passo: 0, vistas: [], desligado: false };

/** Avança passos já cumpridos (ex.: o jogador achou água antes de ler o passo). */
export function avancarCumpridos(e: EstadoTutorial, c: ContextoTutorial): EstadoTutorial {
  let passo = e.passo;
  while (passo < PASSOS_TUTORIAL.length && PASSOS_TUTORIAL[passo].concluido?.(c)) passo++;
  return passo === e.passo ? e : { ...e, passo };
}

/** O que mostrar agora: uma dica de situação tem prioridade sobre o passo da trilha. */
export function oQueMostrar(e: EstadoTutorial, c: ContextoTutorial): { tipo: 'dica'; dica: DicaTutorial } | { tipo: 'passo'; passo: PassoTutorial; indice: number } | null {
  if (e.desligado) return null;
  const dica = DICAS_TUTORIAL.find((d) => !e.vistas.includes(d.id) && d.quando(c));
  if (dica) return { tipo: 'dica', dica };
  if (c.emCombate || c.j.cena) return null;
  if (e.passo >= PASSOS_TUTORIAL.length) return null;
  return { tipo: 'passo', passo: PASSOS_TUTORIAL[e.passo], indice: e.passo };
}

export function lerEstadoTutorial(bruto: string | null): EstadoTutorial {
  if (!bruto) return TUTORIAL_INICIAL;
  try {
    const v = JSON.parse(bruto);
    return {
      passo: typeof v.passo === 'number' ? Math.max(0, Math.min(PASSOS_TUTORIAL.length, Math.floor(v.passo))) : 0,
      vistas: Array.isArray(v.vistas) ? v.vistas.filter((x: unknown) => typeof x === 'string') : [],
      desligado: v.desligado === true,
    };
  } catch {
    return TUTORIAL_INICIAL;
  }
}
