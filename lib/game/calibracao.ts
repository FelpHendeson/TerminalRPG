import { ELEMENTOS, OPOSTO_SUGERIDO, type Afinidades, type Elemento } from './afinidade';
import type { EfeitoHabilidadeEspecial } from './habilidades';
import { RACAS } from './racas';

/**
 * Calibração (cânone, fonte 01): na chegada, o Sistema analisa mente consciente e subconsciente
 * e reconstrói o corpo. No jogo, um questionário curto sugere raça, afinidade e Habilidade Especial;
 * o jogador confirma ou troca cada uma.
 */
export interface Peso {
  racas?: Record<string, number>;
  elementos?: Partial<Record<Elemento, number>>;
  habilidades?: Partial<Record<EfeitoHabilidadeEspecial, number>>;
}

export interface OpcaoCalibracao {
  texto: string;
  peso: Peso;
}

export interface PerguntaCalibracao {
  id: string;
  texto: string;
  opcoes: OpcaoCalibracao[];
}

export const PERGUNTAS_CALIBRACAO: PerguntaCalibracao[] = [
  {
    id: 'perigo',
    texto: 'Diante de algo desconhecido e possivelmente perigoso, o que você faz primeiro?',
    opcoes: [
      { texto: 'Observo com atenção antes de qualquer movimento.', peso: { racas: { elfo: 2, humano: 1 }, habilidades: { analise: 3 } } },
      { texto: 'Avanço. Se for para enfrentar, que seja logo.', peso: { racas: { dragao: 2, lobisomem: 1 }, habilidades: { armado: 2, corpo_adaptavel: 1 } } },
      { texto: 'Me coloco entre o perigo e quem está perto de mim.', peso: { racas: { anjo: 3 }, elementos: { luz: 2 }, habilidades: { armado: 1 } } },
      { texto: 'Recuo para a sombra e espero o momento certo.', peso: { racas: { vampiro: 2, lobisomem: 1 }, elementos: { sombras: 3 } } },
    ],
  },
  {
    id: 'paisagem',
    texto: 'Qual paisagem parece chamar você?',
    opcoes: [
      { texto: 'Uma floresta à noite, cheia de sons.', peso: { racas: { lobisomem: 2 }, elementos: { sombras: 3 } } },
      { texto: 'Uma montanha de rocha viva sob o sol.', peso: { racas: { dragao: 1 }, elementos: { terra: 3, fogo: 1 } } },
      { texto: 'Um rio largo, de corrente forte.', peso: { elementos: { agua: 3 }, racas: { humano: 1 } } },
      { texto: 'Um campo aberto varrido pelo vento.', peso: { elementos: { vento: 3 }, racas: { elfo: 1 } } },
      { texto: 'O céu escuro pouco antes da tempestade.', peso: { elementos: { raio: 3 }, racas: { demonio: 1 } } },
      { texto: 'Um vulcão ainda quente.', peso: { elementos: { fogo: 3 }, racas: { dragao: 1, demonio: 1 } } },
      { texto: 'Uma planície branca de gelo e silêncio.', peso: { elementos: { gelo: 3 }, racas: { elfo: 1 } } },
      { texto: 'Um amanhecer limpo, depois de muito tempo.', peso: { elementos: { luz: 3 }, racas: { anjo: 1 } } },
    ],
  },
  {
    id: 'falta',
    texto: 'O que mais faltava na sua vida na antiga Terra?',
    opcoes: [
      { texto: 'Liberdade.', peso: { racas: { lobisomem: 2 }, elementos: { vento: 1 } } },
      { texto: 'Poder para mudar as coisas.', peso: { racas: { dragao: 1, demonio: 2 } } },
      { texto: 'Conhecimento e tempo para aprender.', peso: { racas: { elfo: 2 }, habilidades: { analise: 2 } } },
      { texto: 'Pertencer a algum lugar.', peso: { racas: { humano: 2, anjo: 1 } } },
      { texto: 'Descanso. Fôlego.', peso: { habilidades: { folego_interior: 3 } } },
      { texto: 'Um corpo que acompanhasse a vontade.', peso: { habilidades: { corpo_adaptavel: 3 } } },
    ],
  },
  {
    id: 'problemas',
    texto: 'Como você costuma resolver um problema difícil?',
    opcoes: [
      { texto: 'Planejo, comparo hipóteses, testo.', peso: { habilidades: { analise: 2 }, racas: { humano: 1 } } },
      { texto: 'Construo a ferramenta de que preciso.', peso: { habilidades: { armado: 3 } } },
      { texto: 'Com calma e persistência, um passo por vez.', peso: { habilidades: { folego_interior: 2 }, racas: { anjo: 1 } } },
      { texto: 'Me adapto e improviso no caminho.', peso: { habilidades: { corpo_adaptavel: 2 }, racas: { humano: 2 } } },
    ],
  },
  {
    id: 'desejo',
    texto: 'Se pudesse admitir um desejo só para você, qual seria?',
    opcoes: [
      { texto: 'Que a noite durasse mais.', peso: { racas: { vampiro: 3 }, elementos: { sombras: 1 } } },
      { texto: 'Reescrever regras que nunca fizeram sentido.', peso: { racas: { demonio: 3 } } },
      { texto: 'Proteger alguém até o fim.', peso: { racas: { anjo: 2 }, elementos: { luz: 1 } } },
      { texto: 'Ser respeitado à primeira vista.', peso: { racas: { dragao: 3 } } },
      { texto: 'Correr sem destino, com quem me entende.', peso: { racas: { lobisomem: 3 } } },
      { texto: 'Entender como tudo funciona.', peso: { racas: { elfo: 2, humano: 1 }, habilidades: { analise: 1 } } },
    ],
  },
];

export interface SugestaoCalibracao {
  racaId: string;
  afinidades: Afinidades;
  habilidadeEspecialId: EfeitoHabilidadeEspecial;
}

const HABILIDADES: EfeitoHabilidadeEspecial[] = ['analise', 'armado', 'folego_interior', 'corpo_adaptavel'];

function maior<T extends string>(opcoes: readonly T[], pontos: Partial<Record<T, number>>): T {
  return opcoes.reduce((melhor, atual) => ((pontos[atual] ?? 0) > (pontos[melhor] ?? 0) ? atual : melhor), opcoes[0]);
}

/** Soma os pesos das respostas (índice da opção escolhida em cada pergunta) e sugere a calibração. */
export function sugerirCalibracao(respostas: Record<string, number>): SugestaoCalibracao {
  const racas: Record<string, number> = {};
  const elementos: Partial<Record<Elemento, number>> = {};
  const habilidades: Partial<Record<EfeitoHabilidadeEspecial, number>> = {};
  for (const pergunta of PERGUNTAS_CALIBRACAO) {
    const opcao = pergunta.opcoes[respostas[pergunta.id]];
    if (!opcao) continue;
    for (const [k, v] of Object.entries(opcao.peso.racas ?? {})) racas[k] = (racas[k] ?? 0) + v;
    for (const [k, v] of Object.entries(opcao.peso.elementos ?? {})) elementos[k as Elemento] = (elementos[k as Elemento] ?? 0) + v!;
    for (const [k, v] of Object.entries(opcao.peso.habilidades ?? {})) {
      habilidades[k as EfeitoHabilidadeEspecial] = (habilidades[k as EfeitoHabilidadeEspecial] ?? 0) + v!;
    }
  }
  const racaId = maior(RACAS.map((r) => r.id), racas);
  const primaria = maior(ELEMENTOS, elementos);
  const restantes = ELEMENTOS.filter((e) => e !== primaria && e !== OPOSTO_SUGERIDO[primaria]);
  const secundaria = (elementos[maior(restantes, elementos)] ?? 0) > 0 ? maior(restantes, elementos) : undefined;
  return {
    racaId,
    afinidades: { primaria, secundaria, incompativel: OPOSTO_SUGERIDO[primaria] },
    habilidadeEspecialId: maior(HABILIDADES, habilidades),
  };
}

/** Monta afinidades coerentes a partir de uma primária escolhida pelo jogador. */
export function afinidadesPara(primaria: Elemento, secundaria?: Elemento): Afinidades {
  const incompativel = OPOSTO_SUGERIDO[primaria];
  return {
    primaria,
    secundaria: secundaria && secundaria !== primaria && secundaria !== incompativel ? secundaria : undefined,
    incompativel,
  };
}
