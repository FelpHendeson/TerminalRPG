/**
 * Elementos e afinidades (cânone, fontes 01 a 03).
 * Sombras, Trevas e Escuridão são o mesmo elemento. A lista não é fechada; a Fase 1 usa estes oito.
 * Afinidade facilita, não concede domínio: primária > secundária > neutra > incompatível (que dificulta, não proíbe).
 */
export const ELEMENTOS = ['fogo', 'agua', 'gelo', 'vento', 'terra', 'raio', 'luz', 'sombras'] as const;
export type Elemento = (typeof ELEMENTOS)[number];
/** Mana informe, sem propriedade elemental. Sempre neutra. */
export type ElementoOuNeutro = Elemento | 'neutro';

export const NOMES_ELEMENTO: Record<ElementoOuNeutro, string> = {
  fogo: 'Fogo',
  agua: 'Água',
  gelo: 'Gelo',
  vento: 'Vento',
  terra: 'Terra',
  raio: 'Raio',
  luz: 'Luz',
  sombras: 'Sombras',
  neutro: 'Mana informe',
};

export interface Afinidades {
  primaria: Elemento;
  secundaria?: Elemento;
  incompativel?: Elemento;
}

export type GrauAfinidade = 'primaria' | 'secundaria' | 'neutra' | 'incompativel';

export function grauAfinidade(afinidades: Afinidades, elemento: ElementoOuNeutro): GrauAfinidade {
  if (elemento === 'neutro') return 'neutra';
  if (elemento === afinidades.primaria) return 'primaria';
  if (elemento === afinidades.secundaria) return 'secundaria';
  if (elemento === afinidades.incompativel) return 'incompativel';
  return 'neutra';
}

export interface FatorAfinidade {
  /** Multiplica o custo de mana. */
  custo: number;
  /** Multiplica a potência. */
  potencia: number;
  /** Soma na chance de Descontrole. */
  falhaExtra: number;
}

const FATORES: Record<GrauAfinidade, FatorAfinidade> = {
  primaria: { custo: 0.8, potencia: 1.25, falhaExtra: -0.03 },
  secundaria: { custo: 0.9, potencia: 1.1, falhaExtra: 0 },
  neutra: { custo: 1, potencia: 1, falhaExtra: 0 },
  incompativel: { custo: 1.3, potencia: 0.8, falhaExtra: 0.15 },
};

export function fatorAfinidade(afinidades: Afinidades, elemento: ElementoOuNeutro): FatorAfinidade {
  return FATORES[grauAfinidade(afinidades, elemento)];
}

/** Elemento "oposto" usado como incompatibilidade sugerida na calibração. É sugestão, não lei do mundo. */
export const OPOSTO_SUGERIDO: Record<Elemento, Elemento> = {
  fogo: 'agua',
  agua: 'fogo',
  gelo: 'fogo',
  vento: 'terra',
  terra: 'vento',
  raio: 'terra',
  luz: 'sombras',
  sombras: 'luz',
};
