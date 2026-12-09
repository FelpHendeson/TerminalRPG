/**
 * Ofícios (Fase 2): transformar partes aproveitáveis em comida, equipamento e preparados.
 * Não há loot mágico: o que se cria vem do que se coletou e do que se sabe fazer.
 */
export const OFICIOS = ['culinaria', 'curtimento', 'forja', 'alquimia'] as const;
export type Oficio = (typeof OFICIOS)[number];

export const NOMES_OFICIO: Record<Oficio, string> = {
  culinaria: 'Culinária',
  curtimento: 'Curtimento',
  forja: 'Forja primitiva',
  alquimia: 'Alquimia',
};

export interface QuantidadeItem {
  itemId: string;
  quantidade: number;
}

export interface DadosReceita {
  id: string;
  nome: string;
  oficio: Oficio;
  /** Técnica que ensina a receita; a maestria dela pode render uma unidade extra. */
  tecnica: string;
  ingredientes: QuantidadeItem[];
  resultado: QuantidadeItem;
  horas: number;
  /** Precisa de um abrigo montado no local (fogo, bancada). */
  exigeAbrigo?: boolean;
  /** Maestria mínima na técnica. */
  maestriaMinima?: number;
}

/** Chance de render uma unidade extra pela maestria (0 a 100). */
export function chanceExtraOficio(maestria: number): number {
  return Math.min(0.5, maestria / 200);
}
