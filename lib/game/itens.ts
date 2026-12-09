import type { Modificador } from './atributos';
import type { Entidade } from './entidade';

export const RARIDADES = ['comum', 'incomum', 'raro', 'epico', 'lendario'] as const;
export type Raridade = (typeof RARIDADES)[number];

export const SLOTS_EQUIPAMENTO = ['arma', 'cabeca', 'peito', 'maos', 'pes', 'acessorio'] as const;
export type SlotEquipamento = (typeof SLOTS_EQUIPAMENTO)[number];

interface DadosItemComum {
  id: string;
  nome: string;
  descricao?: string;
  raridade?: Raridade;
  /** Valor de referência em pontos do Sistema (para mercado, em fases futuras). */
  valor?: number;
}

export interface DadosEquipamento extends DadosItemComum {
  tipo: 'equipamento';
  slot: SlotEquipamento;
  bonus?: Omit<Modificador, 'fonte'>[];
  nivelMinimo?: number;
}

/** Efeitos de consumíveis. Para um efeito novo, acrescente um caso aqui e em aplicarEfeito. */
export type EfeitoConsumivel =
  | { tipo: 'curarVida'; valor: number }
  | { tipo: 'restaurarMana'; valor: number }
  /** Reduz a fome (sobe a saciedade). */
  | { tipo: 'saciar'; valor: number }
  /** Reduz a sede. */
  | { tipo: 'hidratar'; valor: number }
  /** Dano a quem consome (ex.: comida crua ou suspeita). */
  | { tipo: 'ferir'; valor: number };

export interface DadosConsumivel extends DadosItemComum {
  tipo: 'consumivel';
  efeitos: EfeitoConsumivel[];
  maxPilha?: number;
}

export interface DadosMaterial extends DadosItemComum {
  tipo: 'material';
  maxPilha?: number;
}

/** Definição de qualquer item, em formato de dados (pode vir de JSON ou do banco). */
export type DadosItem = DadosEquipamento | DadosConsumivel | DadosMaterial;
export type TipoItem = DadosItem['tipo'];

export abstract class Item {
  abstract readonly tipo: TipoItem;
  readonly id: string;
  readonly nome: string;
  readonly descricao: string;
  readonly raridade: Raridade;
  readonly valor: number;
  /** Quantas unidades cabem em um espaço do inventário. 1 = não empilha. */
  readonly maxPilha: number;

  constructor(dados: DadosItemComum, maxPilha = 1) {
    this.id = dados.id;
    this.nome = dados.nome;
    this.descricao = dados.descricao ?? '';
    this.raridade = dados.raridade ?? 'comum';
    this.valor = dados.valor ?? 0;
    this.maxPilha = Math.max(1, maxPilha);
  }

  get empilhavel(): boolean {
    return this.maxPilha > 1;
  }

  abstract toJSON(): DadosItem;

  protected dadosComuns(): DadosItemComum {
    return { id: this.id, nome: this.nome, descricao: this.descricao, raridade: this.raridade, valor: this.valor };
  }
}

export class Equipamento extends Item {
  readonly tipo = 'equipamento' as const;
  readonly slot: SlotEquipamento;
  readonly bonus: readonly Omit<Modificador, 'fonte'>[];
  readonly nivelMinimo: number;

  constructor(dados: Omit<DadosEquipamento, 'tipo'>) {
    super(dados, 1);
    this.slot = dados.slot;
    this.bonus = dados.bonus ?? [];
    this.nivelMinimo = dados.nivelMinimo ?? 1;
  }

  /** Bônus já marcados com a fonte deste equipamento. */
  modificadores(): Modificador[] {
    return this.bonus.map((b) => ({ ...b, fonte: `equipamento:${this.id}` }));
  }

  toJSON(): DadosEquipamento {
    return { ...this.dadosComuns(), tipo: 'equipamento', slot: this.slot, bonus: [...this.bonus], nivelMinimo: this.nivelMinimo };
  }
}

/** O que um consumível fez. Saciar e hidratar são aplicados por quem tem necessidades (o Personagem). */
export interface ResultadoUso {
  vidaCurada: number;
  manaRestaurada: number;
  saciar: number;
  hidratar: number;
  dano: number;
}

export class Consumivel extends Item {
  readonly tipo = 'consumivel' as const;
  readonly efeitos: readonly EfeitoConsumivel[];

  constructor(dados: Omit<DadosConsumivel, 'tipo'>) {
    super(dados, dados.maxPilha ?? 20);
    this.efeitos = dados.efeitos;
  }

  /** Aplica os efeitos no alvo. Quem chama é responsável por tirar o item do inventário. */
  usar(alvo: Entidade): ResultadoUso {
    const resultado: ResultadoUso = { vidaCurada: 0, manaRestaurada: 0, saciar: 0, hidratar: 0, dano: 0 };
    for (const efeito of this.efeitos) {
      switch (efeito.tipo) {
        case 'curarVida':
          resultado.vidaCurada += alvo.curar(efeito.valor);
          break;
        case 'restaurarMana':
          resultado.manaRestaurada += alvo.restaurarMana(efeito.valor);
          break;
        case 'saciar':
          resultado.saciar += efeito.valor;
          break;
        case 'hidratar':
          resultado.hidratar += efeito.valor;
          break;
        case 'ferir':
          resultado.dano += alvo.receberDano(efeito.valor);
          break;
      }
    }
    return resultado;
  }

  toJSON(): DadosConsumivel {
    return { ...this.dadosComuns(), tipo: 'consumivel', efeitos: [...this.efeitos], maxPilha: this.maxPilha };
  }
}

/** Item sem uso direto (drops, materiais de criação, itens de missão). */
export class Material extends Item {
  readonly tipo = 'material' as const;

  constructor(dados: Omit<DadosMaterial, 'tipo'>) {
    super(dados, dados.maxPilha ?? 99);
  }

  toJSON(): DadosMaterial {
    return { ...this.dadosComuns(), tipo: 'material', maxPilha: this.maxPilha };
  }
}

/** Cria a classe certa a partir dos dados. */
export function criarItem(dados: DadosItem): Item {
  switch (dados.tipo) {
    case 'equipamento':
      return new Equipamento(dados);
    case 'consumivel':
      return new Consumivel(dados);
    case 'material':
      return new Material(dados);
  }
}
