import type { Modificador } from './atributos';
import type { EfeitoHabilidadeEspecial } from './habilidades';

/**
 * Armas da Alma (cânone, fonte 03, reforma aprovada):
 * - Aço de Alma é forjado por Forja Guiada: o resultado é sempre uma espada neutra simples, selada (nível 0),
 *   cujo tamanho responde à mana do portador.
 * - A forma verdadeira depende da identidade e das afinidades, não da técnica de luta. Cada habilidade da arma
 *   é extensão da Habilidade Especial, com maestria própria.
 * - Liberações não são evolução racial, Despertar nem Modo União; vêm da relação com o espírito no mundo interior.
 * - Modo União exige vínculo genuíno e recíproco (reconhecimento, compreensão, confiança, integração).
 *   Essas dimensões ficam ocultas: não há barra de amizade nem sequência de missões.
 * Números, nomes de habilidades e cenas são do jogo; o nome verdadeiro de cada arma quem dá é o jogador.
 */

export const DIMENSOES_VINCULO = ['reconhecimento', 'compreensao', 'confianca', 'integracao'] as const;
export type DimensaoVinculo = (typeof DIMENSOES_VINCULO)[number];
export type Vinculo = Record<DimensaoVinculo, number>;

export const FORMAS_ARMA = ['espada', 'foice', 'lanca', 'martelo', 'escudo', 'arco', 'manoplas'] as const;
export type FormaArma = (typeof FORMAS_ARMA)[number];

export const NOMES_FORMA_ARMA: Record<FormaArma, string> = {
  espada: 'Espada', foice: 'Foice', lanca: 'Lança', martelo: 'Martelo', escudo: 'Escudo', arco: 'Arco', manoplas: 'Manoplas',
};

/** Estado de liberação: 0 selada, 1 primeira liberação, 2 liberação superior. */
export type NivelLiberacao = 0 | 1 | 2;

export interface ArmaDaAlma {
  forjadaNoDia: number;
  liberacao: NivelLiberacao;
  /** Nome verdadeiro, revelado na Primeira Liberação (escolhido pelo jogador). */
  nome: string | null;
  forma: FormaArma | null;
  maestria: number;
  vinculo: Vinculo;
  /** Cenas do mundo interior já vividas. */
  cenas: string[];
  /** O espírito revelou o nome e espera ser chamado (Primeira Liberação pendente de nome). */
  nomePendente: boolean;
  uniaoDespertada: boolean;
}

export const ACO_DE_ALMA = 'aco_de_alma';
export const ACO_NECESSARIO = 3;

export function novaArmaDaAlma(dia: number): ArmaDaAlma {
  return {
    forjadaNoDia: dia, liberacao: 0, nome: null, forma: null, maestria: 0,
    vinculo: { reconhecimento: 0, compreensao: 0, confianca: 0, integracao: 0 },
    cenas: [], nomePendente: false, uniaoDespertada: false,
  };
}

/**
 * Forma verdadeira a partir da Habilidade Especial (identidade) e da afinidade primária.
 * Exemplo do cânone: Armado tende ao martelo. As demais combinações são do jogo.
 */
const FORMA_POR_HABILIDADE: Record<EfeitoHabilidadeEspecial, FormaArma> = {
  analise: 'arco', armado: 'martelo', folego_interior: 'manoplas', corpo_adaptavel: 'lanca',
};
const FORMA_POR_ELEMENTO: Partial<Record<string, FormaArma>> = { sombras: 'foice', terra: 'escudo', vento: 'espada' };

export function formaVerdadeira(habilidade: EfeitoHabilidadeEspecial, elementoPrimario: string): FormaArma {
  // A afinidade só se impõe quando é muito marcada (sombras, terra, vento) e a habilidade é passiva.
  const porElemento = FORMA_POR_ELEMENTO[elementoPrimario];
  if (porElemento && (habilidade === 'analise' || habilidade === 'folego_interior')) return porElemento;
  return FORMA_POR_HABILIDADE[habilidade];
}

/** Habilidade exclusiva da arma: extensão da Habilidade Especial. */
export const HABILIDADE_DA_ARMA: Record<EfeitoHabilidadeEspecial, { nome: string; descricao: string }> = {
  analise: { nome: 'Leitura da Alma', descricao: 'Liberada, a arma enxerga a estrutura do alvo: o bônus de ponto fraco dobra e golpes acertam seres imateriais.' },
  armado: { nome: 'Forja Espiritual', descricao: 'Liberada, reforça o que você conjura: a arma de mana do Armado sai com o dobro de força.' },
  folego_interior: { nome: 'Respiração Ressonante', descricao: 'Liberada, a arma respira com você: recupera mana extra a cada turno.' },
  corpo_adaptavel: { nome: 'Corpo Responsivo', descricao: 'Liberada, o corpo aprende com cada golpe: defesa extra e estímulo dobrado em combate.' },
};

/** Espada selada: só o tamanho responde à mana (aqui, à inteligência base, que define a reserva). */
export function modificadoresArmaSelada(inteligenciaBase: number, maestria: number): Modificador[] {
  return [{ alvo: 'ataque', tipo: 'plano', valor: Math.round(4 + inteligenciaBase * 0.8 + maestria * 0.05), fonte: 'arma_da_alma' }];
}

/** Bônus enquanto liberada em combate. */
export function modificadoresLiberacao(liberacao: NivelLiberacao, maestria: number, habilidade: EfeitoHabilidadeEspecial): Modificador[] {
  if (liberacao === 0) return [];
  const escala = liberacao === 1 ? 1 : 1.8;
  const m: Modificador[] = [
    { alvo: 'ataque', tipo: 'percentual', valor: (0.15 + maestria * 0.002) * escala, fonte: 'liberacao' },
  ];
  if (habilidade === 'corpo_adaptavel') m.push({ alvo: 'defesa', tipo: 'percentual', valor: 0.2 * escala, fonte: 'liberacao' });
  return m;
}

export const CUSTO_LIBERACAO: Record<1 | 2, number> = { 1: 3, 2: 5 };
export const CUSTO_UNIAO = 6;

export function modificadoresUniao(v: Vinculo): Modificador[] {
  const forca = 0.2 + v.integracao * 0.002;
  return [
    { alvo: 'ataque', tipo: 'percentual', valor: forca, fonte: 'uniao' },
    { alvo: 'defesa', tipo: 'percentual', valor: forca, fonte: 'uniao' },
    { alvo: 'controle', tipo: 'plano', valor: 2, fonte: 'uniao' },
  ];
}

/** Turnos que a União se sustenta antes de se desfazer. */
export function duracaoUniao(v: Vinculo): number {
  return 3 + Math.floor(v.integracao / 20);
}

// ---------- Condições (ocultas) ----------

const minimo = (v: Vinculo, d: Partial<Vinculo>) => DIMENSOES_VINCULO.every((k) => v[k] >= (d[k] ?? 0));

/** Comunicação e compreensão do espírito permitem que ele revele o nome. */
export function prontaPrimeiraLiberacao(a: ArmaDaAlma): boolean {
  return a.liberacao === 0 && minimo(a.vinculo, { reconhecimento: 25, compreensao: 25 });
}

/** Domínio e reconhecimento mútuos permitem a materialização. */
export function prontaLiberacaoSuperior(a: ArmaDaAlma): boolean {
  return a.liberacao === 1 && a.maestria >= 35 && minimo(a.vinculo, { reconhecimento: 55, compreensao: 55, confianca: 40 });
}

/** Vínculo genuíno e recíproco. */
export function uniaoPossivel(a: ArmaDaAlma): boolean {
  return minimo(a.vinculo, { reconhecimento: 45, compreensao: 45, confianca: 60, integracao: 40 });
}

export function ajustarVinculo(v: Vinculo, delta: Partial<Vinculo>): void {
  for (const k of DIMENSOES_VINCULO) v[k] = Math.max(0, Math.min(100, v[k] + (delta[k] ?? 0)));
}

// ---------- Mundo interior ----------

export interface OpcaoCena {
  texto: string;
  efeito: Partial<Vinculo>;
  /** Reação do espírito, narrada depois da escolha. */
  reacao: string;
}

export interface CenaInterior {
  id: string;
  texto: string;
  opcoes: OpcaoCena[];
  /** Só aparece a partir desta liberação. */
  liberacaoMinima?: NivelLiberacao;
}

/**
 * Cenas do mundo interior. Genéricas de propósito: o mundo interior reflete o jogador, e nada aqui
 * afirma fatos sobre o passado dele. Não há escolha "certa" para tudo; coerção custa confiança.
 */
export const CENAS_INTERIORES: CenaInterior[] = [
  {
    id: 'primeiro_contato',
    texto: 'Você fecha os olhos e encontra um lugar que é seu, embora nunca tenha estado ali. Uma presença observa de longe, sem forma definida.',
    opcoes: [
      { texto: 'Esperar em silêncio até ela se aproximar.', efeito: { reconhecimento: 8, confianca: 5 }, reacao: 'A presença se aproxima um pouco. Parece surpresa por você não exigir nada.' },
      { texto: 'Chamar por ela e perguntar o que é.', efeito: { reconhecimento: 6, compreensao: 4 }, reacao: 'Ela não responde com palavras, mas a pergunta ecoa pelo lugar inteiro.' },
      { texto: 'Ordenar que se mostre.', efeito: { reconhecimento: 3, confianca: -6 }, reacao: 'A presença recua. Ela não é uma ferramenta que obedece.' },
    ],
  },
  {
    id: 'paisagem',
    texto: 'O cenário do mundo interior mudou desde a última vez. Algumas partes parecem bem cuidadas; outras, abandonadas.',
    opcoes: [
      { texto: 'Caminhar pelas partes abandonadas.', efeito: { compreensao: 8, integracao: 3 }, reacao: 'O espírito acompanha seus passos de perto, atento ao que você evita olhar.' },
      { texto: 'Perguntar ao espírito por que mudou.', efeito: { compreensao: 6, reconhecimento: 3 }, reacao: '“Porque você mudou”, a presença parece dizer, sem voz.' },
      { texto: 'Ignorar e treinar com a arma.', efeito: { integracao: 4 }, reacao: 'O espírito observa o treino em silêncio. Talvez esperasse outra coisa.' },
    ],
  },
  {
    id: 'divergencia',
    texto: 'O espírito discorda de uma decisão sua em combate. Pela primeira vez, a discordância é clara.',
    opcoes: [
      { texto: 'Ouvir as razões dele até o fim.', efeito: { compreensao: 7, confianca: 6 }, reacao: 'Ele explica do jeito dele. Você não concorda com tudo, mas entende.' },
      { texto: 'Explicar as suas razões e pedir que confie.', efeito: { confianca: 4, reconhecimento: 4 }, reacao: 'O espírito considera. A confiança não vem de uma vez.' },
      { texto: 'Lembrar que a arma é sua.', efeito: { confianca: -10 }, reacao: 'Silêncio pesado. Uma arma vinculada não é posse, e ele faz questão de mostrar.' },
    ],
  },
  {
    id: 'teste',
    texto: 'O espírito propõe um teste: enfrentar, no mundo interior, uma versão de um medo seu.',
    opcoes: [
      { texto: 'Aceitar e enfrentar sozinho.', efeito: { reconhecimento: 7, integracao: 4 }, reacao: 'Você sai cansado, mas o espírito o olha de outro jeito.' },
      { texto: 'Aceitar e pedir que lute ao seu lado.', efeito: { confianca: 7, integracao: 6 }, reacao: 'Lado a lado, por um instante, vocês se movem como um só.' },
      { texto: 'Recusar por enquanto.', efeito: { compreensao: 3 }, reacao: 'O espírito aceita a recusa. Ele também sabe esperar.' },
    ],
  },
  {
    id: 'cansaco',
    texto: 'Você chega ao mundo interior exausto. O espírito percebe antes de você dizer qualquer coisa.',
    opcoes: [
      { texto: 'Admitir o cansaço e só descansar ali.', efeito: { confianca: 8, compreensao: 3 }, reacao: 'O lugar fica mais silencioso, como se cuidasse de você.' },
      { texto: 'Fingir que está bem e pedir treino.', efeito: { compreensao: -3, integracao: 3 }, reacao: 'O espírito treina com você, mas não acredita no que você disse.' },
    ],
  },
  {
    id: 'valor',
    texto: 'O espírito pergunta, à maneira dele, o que você faria se ele deixasse de ser útil.',
    opcoes: [
      { texto: 'Dizer que ele não é uma utilidade.', efeito: { confianca: 9, reconhecimento: 4 }, reacao: 'Por um momento, a presença parece mais nítida do que nunca.' },
      { texto: 'Responder com sinceridade que não sabe.', efeito: { compreensao: 6, confianca: 3 }, reacao: 'A sinceridade pesa mais que uma promessa bonita.' },
      { texto: 'Dizer que procuraria outro poder.', efeito: { confianca: -12, reconhecimento: -3 }, reacao: 'O mundo interior esfria. Algumas palavras não se desdizem com facilidade.' },
    ],
  },
  {
    id: 'sacrificio',
    liberacaoMinima: 1,
    texto: 'Numa lembrança de combate revivida no mundo interior, o espírito se coloca entre você e o golpe.',
    opcoes: [
      { texto: 'Prometer que da próxima vez quem protege é você.', efeito: { confianca: 8, integracao: 6 }, reacao: 'Ele não responde, mas não se afasta.' },
      { texto: 'Agradecer e pedir que não faça de novo.', efeito: { compreensao: 5, confianca: 5 }, reacao: 'O espírito entende o que você quis dizer. Não promete nada.' },
    ],
  },
  {
    id: 'ritmo',
    liberacaoMinima: 1,
    texto: 'Vocês treinam juntos. O ritmo dele e o seu ainda não se encaixam.',
    opcoes: [
      { texto: 'Seguir o ritmo dele.', efeito: { integracao: 8, compreensao: 3 }, reacao: 'Desconfortável no começo. Depois, natural.' },
      { texto: 'Pedir que ele siga o seu.', efeito: { integracao: 4, reconhecimento: 2 }, reacao: 'Ele tenta. Funciona em parte.' },
      { texto: 'Procurar um terceiro ritmo, dos dois.', efeito: { integracao: 7, confianca: 4 }, reacao: 'Demora, mas o que surge não é de nenhum dos dois sozinho.' },
    ],
  },
  {
    id: 'silencio',
    texto: 'Hoje o espírito não aparece. O mundo interior está vazio e quieto.',
    opcoes: [
      { texto: 'Esperar mesmo assim.', efeito: { confianca: 5, reconhecimento: 3 }, reacao: 'Quando você já ia embora, sente a presença voltar. Ela viu que você esperou.' },
      { texto: 'Ir embora e voltar outro dia.', efeito: { compreensao: 2 }, reacao: 'Às vezes, dar espaço também é uma resposta.' },
    ],
  },
];

/** Escolhe a próxima cena: prioriza as não vistas; depois repete as que fazem sentido para a liberação atual. */
export function proximaCena(a: ArmaDaAlma, rng: () => number): CenaInterior {
  const elegiveis = CENAS_INTERIORES.filter((c) => (c.liberacaoMinima ?? 0) <= a.liberacao);
  const novas = elegiveis.filter((c) => !a.cenas.includes(c.id));
  const lista = novas.length > 0 ? novas : elegiveis.filter((c) => c.id !== 'primeiro_contato');
  return lista[Math.floor(rng() * lista.length)];
}

export function obterCena(id: string): CenaInterior | undefined {
  return CENAS_INTERIORES.find((c) => c.id === id);
}
