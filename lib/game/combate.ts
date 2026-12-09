import type { Entidade } from './entidade';
import { chance, type Rng } from './rng';

export const MULTIPLICADOR_CRITICO = 1.5;

export interface ResultadoAtaque {
  dano: number;
  critico: boolean;
  esquivou: boolean;
}

/**
 * Fórmula de dano de um ataque básico. Não altera ninguém, só calcula.
 * Ordem: esquiva do defensor, variação de 90% a 110%, crítico, redução pela metade da defesa. Dano mínimo 1.
 */
export interface OpcoesAtaque {
  /** Soma na chance de crítico (ex.: Instinto Predatório). */
  bonusCritico?: number;
  /** Multiplica o dano final antes da defesa (ex.: ponto fraco revelado por Análise). */
  multiplicadorDano?: number;
}

export function calcularAtaque(atacante: Entidade, defensor: Entidade, rng: Rng, opcoes: OpcoesAtaque = {}): ResultadoAtaque {
  const a = atacante.statusFinais();
  const d = defensor.statusFinais();
  if (chance(rng, d.esquiva)) return { dano: 0, critico: false, esquivou: true };
  const variacao = 0.9 + rng() * 0.2;
  const critico = chance(rng, a.critico + (opcoes.bonusCritico ?? 0));
  const bruto = a.ataque * variacao * (critico ? MULTIPLICADOR_CRITICO : 1) * (opcoes.multiplicadorDano ?? 1);
  return { dano: Math.max(1, Math.round(bruto - d.defesa / 2)), critico, esquivou: false };
}

/** Chance de fugir: 50% base, +5% por ponto de destreza a mais que o oponente, entre 10% e 90%. */
export function chanceDeFuga(quemFoge: Entidade, oponente: Entidade): number {
  const diferenca = quemFoge.statusFinais().destreza - oponente.statusFinais().destreza;
  return Math.min(0.9, Math.max(0.1, 0.5 + diferenca * 0.05));
}
