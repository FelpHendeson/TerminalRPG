import type { TipoContrato } from './contratos';
import { calcularStatus, type Atributos } from './atributos';
import { Entidade } from './entidade';
import { type ClassePerigo } from './perigo';
import { chance, inteiroEntre, type Rng } from './rng';

/**
 * Criaturas de Aurorus (cânone, fontes 01 e 02). Nem toda criatura é inimiga:
 * cada uma tem contexto ecológico, e observar, evitar ou fugir é tão válido quanto vencer.
 */
export const ORIGENS_CRIATURA = ['nativa_material', 'nativa_espiritual', 'emergente'] as const;
export type OrigemCriatura = (typeof ORIGENS_CRIATURA)[number];

export const NOMES_ORIGEM: Record<OrigemCriatura, string> = {
  nativa_material: 'Nativa',
  nativa_espiritual: 'Nativa espiritual',
  emergente: 'Emergente',
};

/**
 * - predador: caça; ataca ao encontrar.
 * - territorial: avisa antes; ataca se você insistir; recua quando muito ferida.
 * - presa: foge de você; luta só se encurralada.
 * - passiva: ignora você; foge se for atacada.
 */
export const COMPORTAMENTOS = ['predador', 'territorial', 'presa', 'passiva'] as const;
export type Comportamento = (typeof COMPORTAMENTOS)[number];

export const NOMES_COMPORTAMENTO: Record<Comportamento, string> = {
  predador: 'Predador',
  territorial: 'Territorial',
  presa: 'Presa',
  passiva: 'Passiva',
};

/** Partes aproveitáveis (couro, carne, presas). Não há loot mágico automático. */
export interface ParteAproveitavel {
  itemId: string;
  min: number;
  max: number;
  /** Só sai quem conhece a técnica (ex.: 'caca'). Sem ela, a parte se perde. */
  exigeTecnica?: string;
}

/** Definição (modelo) de uma criatura. Cada encontro cria uma instância nova a partir dela. */
export interface DadosCriatura {
  id: string;
  nome: string;
  descricao: string;
  origem: OrigemCriatura;
  perigo: ClassePerigo;
  comportamento: Comportamento;
  nivel: number;
  atributos: Partial<Atributos>;
  /** Vida máxima própria da espécie (porte importa mais que atributos). Sem ela, usa a fórmula padrão. */
  vida?: number;
  /** Experiência por vencê-la. */
  xp: number;
  partes?: ParteAproveitavel[];
  /** O que Análise ou Identificação revelam. */
  pontoFraco?: string;
  /** Espécie com inteligência de tipo humano (ou em desenvolvimento). Abater não é moralmente neutro. */
  inteligente?: boolean;
  /** Grupo de emergentes inteligentes com quem se pode negociar e ganhar reputação. */
  faccao?: string;
  /** Itens que aceitam como oferta numa negociação. */
  aceita?: string[];
  /** Itens que podem oferecer em troca. */
  trocas?: string[];
  /** Pode firmar contrato (besta ou espiritual), por confiança e oferta. */
  contrato?: TipoContrato;
  /** Existência espiritual sem corpo físico: golpes físicos não a ferem, magia sim. */
  imaterial?: boolean;
}

export type AcaoCriatura = { tipo: 'atacar' } | { tipo: 'fugir' };

let contadorInstancias = 0;

export class Criatura extends Entidade {
  /** Id da definição de origem (o `id` da Entidade é único por instância). */
  readonly modeloId: string;
  readonly definicao: DadosCriatura;

  constructor(definicao: DadosCriatura, instanciaId = `${definicao.id}#${++contadorInstancias}`) {
    super({ id: instanciaId, nome: definicao.nome, nivel: definicao.nivel, atributos: definicao.atributos });
    this.modeloId = definicao.id;
    this.definicao = definicao;
    this.restaurarTudo();
  }

  override modificadores() {
    const mods = super.modificadores();
    if (this.definicao?.vida === undefined) return mods;
    const semVida = calcularStatus(this.atributosBase, this.nivel, mods).vidaMax;
    return [...mods, { alvo: 'vidaMax' as const, tipo: 'plano' as const, valor: this.definicao.vida - semVida, fonte: 'especie' }];
  }

  get comportamento(): Comportamento {
    return this.definicao.comportamento;
  }

  get perigo(): ClassePerigo {
    return this.definicao.perigo;
  }

  escolherAcao(rng: Rng): AcaoCriatura {
    const vidaRelativa = this.vidaAtual / this.statusFinais().vidaMax;
    switch (this.comportamento) {
      case 'predador':
        return vidaRelativa < 0.15 && chance(rng, 0.4) ? { tipo: 'fugir' } : { tipo: 'atacar' };
      case 'territorial':
        return vidaRelativa < 0.3 && chance(rng, 0.6) ? { tipo: 'fugir' } : { tipo: 'atacar' };
      case 'presa':
        return vidaRelativa < 0.6 && chance(rng, 0.6) ? { tipo: 'fugir' } : { tipo: 'atacar' };
      case 'passiva':
        return { tipo: 'fugir' };
    }
  }

  /** Partes que o personagem consegue aproveitar, conforme as técnicas que conhece. */
  extrairPartes(rng: Rng, conheceTecnica: (id: string) => boolean): { itemId: string; quantidade: number }[] {
    const partes: { itemId: string; quantidade: number }[] = [];
    for (const p of this.definicao.partes ?? []) {
      if (p.exigeTecnica && !conheceTecnica(p.exigeTecnica)) continue;
      const quantidade = inteiroEntre(rng, p.min, p.max);
      if (quantidade > 0) partes.push({ itemId: p.itemId, quantidade });
    }
    return partes;
  }
}
