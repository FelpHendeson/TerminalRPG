import { fatorAfinidade, type Afinidades, type Elemento, type ElementoOuNeutro } from './afinidade';
import type { Status } from './atributos';
import { bonusMaestria } from './habilidades';
import type { PassivaRacial } from './racas';
import type { Rng } from './rng';

/**
 * Magia (cânone, fonte 03): as dez abas são degraus de complexidade do conhecimento, não classes.
 * A Fase 1 traz só a aba 1 (fundamentos, projétil, propriedade elemental inicial).
 * Riscos de mana: Esgotamento (reserva zerada), Sobrecarga (liberar mais que a vazão) e Descontrole (falha).
 */
export interface DadosMagia {
  id: string;
  nome: string;
  aba: number;
  elemento: ElementoOuNeutro;
  /** Custo de mana antes de afinidade e maestria. */
  custo: number;
  /** Potência base do efeito. */
  potencia: number;
  descricao: string;
  /**
   * Efeito em combate. dano (padrão): fere o alvo. rajada: vários golpes menores.
   * revestimento: envolve o corpo e soma ataque até o fim da luta. barreira: escudo que absorve dano.
   */
  efeito?: EfeitoMagia;
  /** Golpes de uma rajada. */
  golpes?: number;
}

export const EFEITOS_MAGIA = ['dano', 'rajada', 'revestimento', 'barreira'] as const;
export type EfeitoMagia = (typeof EFEITOS_MAGIA)[number];

export interface Conjurador {
  status: Status;
  afinidades: Afinidades;
  maestria: number;
  passivas: readonly PassivaRacial[];
  /** Elemento da Bênção Elemental, se houver: dominação natural desse elemento. */
  bencao?: Elemento | null;
}

/** Dominação natural (Bênção Elemental): sem Descontrole, custo -25%, potência +25%. */
export const DOMINACAO_CUSTO = 0.75;
export const DOMINACAO_POTENCIA = 1.25;

function dominado(c: Conjurador, magia: DadosMagia): boolean {
  return !!c.bencao && c.bencao === magia.elemento;
}

export interface PlanoConjuracao {
  custo: number;
  /** Mana mínima de vazão para liberar sem Sobrecarga. */
  vazaoNecessaria: number;
  /** Vida que a Sobrecarga vai tirar do próprio conjurador (0 se a vazão basta). */
  danoSobrecarga: number;
  chanceDescontrole: number;
}

export const CHANCE_MINIMA_DESCONTROLE = 0.02;
export const CHANCE_MAXIMA_DESCONTROLE = 0.6;

/** Calcula custo, vazão e riscos de uma conjuração. Não altera ninguém. */
export function planejarConjuracao(c: Conjurador, magia: DadosMagia): PlanoConjuracao {
  const afin = fatorAfinidade(c.afinidades, magia.elemento);
  const m = bonusMaestria(c.maestria);
  const elfo = c.passivas.includes('ressonancia_elfica') ? 0.9 : 1;
  const dom = dominado(c, magia);
  const custo = Math.max(1, Math.ceil(magia.custo * afin.custo * m.custo * elfo * (dom ? DOMINACAO_CUSTO : 1)));
  const vazaoNecessaria = custo + (c.passivas.includes('ressonancia_draconica') ? 1 : 0);
  const excesso = Math.max(0, vazaoNecessaria - c.status.vazao);
  const chanceDescontrole = Math.min(
    CHANCE_MAXIMA_DESCONTROLE,
    Math.max(CHANCE_MINIMA_DESCONTROLE, 0.25 - c.status.controle * 0.015 + afin.falhaExtra + m.falha),
  );
  return { custo, vazaoNecessaria, danoSobrecarga: excesso * 3, chanceDescontrole: dom ? 0 : chanceDescontrole };
}

/** Potência efetiva (sem variação nem defesa): base para dano, revestimento e barreira. */
export function potenciaEfetiva(c: Conjurador, magia: DadosMagia): number {
  const afin = fatorAfinidade(c.afinidades, magia.elemento);
  const m = bonusMaestria(c.maestria);
  const draco = c.passivas.includes('ressonancia_draconica') ? 1.1 : 1;
  const dom = dominado(c, magia) ? DOMINACAO_POTENCIA : 1;
  return (magia.potencia + c.status.inteligencia * 1.5) * afin.potencia * m.potencia * draco * dom;
}

/** Dano de uma magia ofensiva contra a defesa dada. Magia ignora 3/4 da defesa. Mínimo 1. */
export function calcularDanoMagico(c: Conjurador, magia: DadosMagia, defesaAlvo: number, rng: Rng): number {
  const variacao = 0.9 + rng() * 0.2;
  return Math.max(1, Math.round(potenciaEfetiva(c, magia) * variacao - defesaAlvo / 4));
}
