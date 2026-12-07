import type { Atributos } from './atributos';
import { Entidade } from './entidade';
import { chance, inteiroEntre, type Rng } from './rng';

export const TIPOS_INIMIGO = ['fera', 'humanoide', 'morto_vivo', 'elemental', 'demonio'] as const;
export type TipoInimigo = (typeof TIPOS_INIMIGO)[number];

/** Como o inimigo decide o que fazer em combate. Acrescente novos comportamentos aqui e em escolherAcao. */
export type Comportamento = 'agressivo' | 'covarde';

export interface EntradaLoot {
  itemId: string;
  /** Probabilidade de cair (0 a 1). */
  chance: number;
  min?: number;
  max?: number;
}

/** Definição (modelo) de um inimigo. Cada encontro cria uma instância nova a partir dela. */
export interface DadosInimigo {
  id: string;
  nome: string;
  nivel: number;
  tipo: TipoInimigo;
  atributos: Partial<Atributos>;
  comportamento?: Comportamento;
  xp: number;
  ouro: { min: number; max: number };
  loot?: EntradaLoot[];
}

export type AcaoInimigo = { tipo: 'atacar' } | { tipo: 'fugir' };

export interface Recompensa {
  xp: number;
  ouro: number;
  itens: { itemId: string; quantidade: number }[];
}

let contadorInstancias = 0;

export class Inimigo extends Entidade {
  /** Id da definição de origem (o `id` da Entidade é único por instância). */
  readonly modeloId: string;
  readonly tipo: TipoInimigo;
  readonly comportamento: Comportamento;
  private readonly definicao: DadosInimigo;

  constructor(definicao: DadosInimigo, instanciaId = `${definicao.id}#${++contadorInstancias}`) {
    super({ id: instanciaId, nome: definicao.nome, nivel: definicao.nivel, atributos: definicao.atributos });
    this.modeloId = definicao.id;
    this.tipo = definicao.tipo;
    this.comportamento = definicao.comportamento ?? 'agressivo';
    this.definicao = definicao;
  }

  escolherAcao(rng: Rng): AcaoInimigo {
    const vidaRelativa = this.vidaAtual / this.statusFinais().vidaMax;
    if (this.comportamento === 'covarde' && vidaRelativa < 0.25 && chance(rng, 0.5)) return { tipo: 'fugir' };
    return { tipo: 'atacar' };
  }

  gerarRecompensa(rng: Rng): Recompensa {
    const { xp, ouro, loot = [] } = this.definicao;
    const itens: Recompensa['itens'] = [];
    for (const entrada of loot) {
      if (!chance(rng, entrada.chance)) continue;
      itens.push({ itemId: entrada.itemId, quantidade: inteiroEntre(rng, entrada.min ?? 1, entrada.max ?? entrada.min ?? 1) });
    }
    return { xp, ouro: inteiroEntre(rng, ouro.min, ouro.max), itens };
  }
}
