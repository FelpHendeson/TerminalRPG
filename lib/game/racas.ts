import type { Atributos, Modificador } from './atributos';

/**
 * Raças de transmigradores (cânone, fonte 02): seis categorias principais.
 * Homens-Fera são uma família de espécies; a Fase 1 traz Lobisomem e Vampiro.
 * Raça não determina moralidade. Atributos crescem por estímulo até o limite da raça;
 * o Despertar (a cada 100 níveis) eleva esses limites.
 */
export const CATEGORIAS_RACIAIS = ['humano', 'homem_fera', 'anjo', 'demonio', 'elfo', 'dragao'] as const;
export type CategoriaRacial = (typeof CATEGORIAS_RACIAIS)[number];

/** Passivas raciais com efeito mecânico na Fase 1. */
export type PassivaRacial =
  | 'versatilidade'
  | 'instinto_predatorio'
  | 'sentidos_agucados'
  | 'hemomancia'
  | 'ressonancia_elfica'
  | 'constituicao_draconica'
  | 'ressonancia_draconica'
  | 'natureza_angelical'
  | 'natureza_demoniaca';

export interface DadosRaca {
  id: string;
  nome: string;
  categoria: CategoriaRacial;
  descricao: string;
  /** Atributos com que o corpo reconstruído começa. */
  atributosIniciais: Atributos;
  /** Teto natural de cada atributo antes do primeiro Despertar. */
  limites: Atributos;
  modificadores: Omit<Modificador, 'fonte'>[];
  passivas: PassivaRacial[];
  /** Texto curto de cada passiva para a interface. */
  textoPassivas: string[];
}

export const RACAS: DadosRaca[] = [
  {
    id: 'humano',
    nome: 'Humano',
    categoria: 'humano',
    descricao: 'Alma humana comum. Versáteis, aprendem de tudo um pouco e são os únicos capazes de transmutar a própria raça.',
    atributosIniciais: { forca: 3, destreza: 3, inteligencia: 3, vitalidade: 3 },
    limites: { forca: 30, destreza: 30, inteligencia: 30, vitalidade: 30 },
    modificadores: [],
    passivas: ['versatilidade'],
    textoPassivas: ['Versatilidade: +25% de ganho de maestria e +10% de experiência.'],
  },
  {
    id: 'lobisomem',
    nome: 'Lobisomem',
    categoria: 'homem_fera',
    descricao: 'Homem-Fera de alma lupina. Sentidos e instintos apurados; a forma verdadeira é a de um lobo sobrenatural.',
    atributosIniciais: { forca: 4, destreza: 4, inteligencia: 2, vitalidade: 4 },
    limites: { forca: 36, destreza: 36, inteligencia: 24, vitalidade: 34 },
    modificadores: [{ alvo: 'critico', tipo: 'plano', valor: 0.03 }],
    passivas: ['instinto_predatorio', 'sentidos_agucados'],
    textoPassivas: [
      'Instinto Predatório: depois de observar uma criatura em combate, +10% de chance de crítico contra ela.',
      'Sentidos aguçados: mais chance de perceber predadores antes de ser emboscado.',
    ],
  },
  {
    id: 'vampiro',
    nome: 'Vampiro',
    categoria: 'homem_fera',
    descricao: 'Homem-Fera de alma de morcego sobrenatural. Hemomancia Natural obrigatória; não é morto-vivo nem teme o sol.',
    atributosIniciais: { forca: 3, destreza: 4, inteligencia: 4, vitalidade: 3 },
    limites: { forca: 30, destreza: 34, inteligencia: 32, vitalidade: 28 },
    modificadores: [],
    passivas: ['hemomancia'],
    textoPassivas: ['Hemomancia Natural: quando falta mana, paga o restante com 2 de vida por ponto de mana.'],
  },
  {
    id: 'elfo',
    nome: 'Elfo',
    categoria: 'elfo',
    descricao: 'Alma élfica. Ressonância com o idioma élfico: magia mais precisa e eficiente.',
    atributosIniciais: { forca: 2, destreza: 4, inteligencia: 5, vitalidade: 2 },
    limites: { forca: 24, destreza: 34, inteligencia: 38, vitalidade: 24 },
    modificadores: [{ alvo: 'controle', tipo: 'plano', valor: 2 }],
    passivas: ['ressonancia_elfica'],
    textoPassivas: ['Ressonância Linguística Élfica: magias custam 10% menos mana e têm +2 de controle.'],
  },
  {
    id: 'anjo',
    nome: 'Ser Angelical',
    categoria: 'anjo',
    descricao: 'Alma angelical. Marcas douradas refletem a Habilidade Especial; a ativação racial chega com a primeira evolução racial.',
    atributosIniciais: { forca: 3, destreza: 3, inteligencia: 4, vitalidade: 4 },
    limites: { forca: 30, destreza: 28, inteligencia: 34, vitalidade: 34 },
    modificadores: [{ alvo: 'vidaMax', tipo: 'percentual', valor: 0.1 }],
    passivas: ['natureza_angelical'],
    textoPassivas: ['Natureza angelical: +10% de vida máxima. Ativação racial na evolução racial 1 (em breve).'],
  },
  {
    id: 'demonio',
    nome: 'Demônio',
    categoria: 'demonio',
    descricao: 'Alma demoníaca. Marcas vermelhas refletem a Habilidade Especial; a ativação racial chega com a primeira evolução racial.',
    atributosIniciais: { forca: 4, destreza: 3, inteligencia: 4, vitalidade: 3 },
    limites: { forca: 34, destreza: 30, inteligencia: 34, vitalidade: 30 },
    modificadores: [{ alvo: 'ataque', tipo: 'percentual', valor: 0.1 }],
    passivas: ['natureza_demoniaca'],
    textoPassivas: ['Natureza demoníaca: +10% de ataque. Ativação racial na evolução racial 1 (em breve).'],
  },
  {
    id: 'dragao',
    nome: 'Dragão humanoide',
    categoria: 'dragao',
    descricao: 'Alma dracônica. Constituição robusta e ressonância com o idioma dracônico: potência e imposição.',
    atributosIniciais: { forca: 5, destreza: 2, inteligencia: 3, vitalidade: 5 },
    limites: { forca: 40, destreza: 22, inteligencia: 28, vitalidade: 40 },
    modificadores: [{ alvo: 'defesa', tipo: 'percentual', valor: 0.15 }],
    passivas: ['constituicao_draconica', 'ressonancia_draconica'],
    textoPassivas: [
      'Constituição dracônica: +15% de defesa.',
      'Ressonância Linguística Dracônica: magias com +10% de potência, porém exigem 1 de vazão a mais.',
    ],
  },
];

const PORID = new Map(RACAS.map((r) => [r.id, r]));

export function obterRaca(id: string): DadosRaca {
  const raca = PORID.get(id);
  if (!raca) throw new Error(`Raça desconhecida: ${id}`);
  return raca;
}
