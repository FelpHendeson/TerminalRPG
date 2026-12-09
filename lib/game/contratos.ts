/**
 * Contratos (cânone, fonte 03): conexão sobrenatural com condições, custo e autonomia. Contrato de besta liga a
 * uma criatura viva, que mantém necessidades próprias (precisa comer); contrato espiritual liga a uma entidade
 * espiritual. Não é preciso derrotar a criatura: confiança e oferta bastam. Coerção não gera lealdade.
 * Aqui, um companheiro por vez (capacidade de vínculo do início); números são do jogo.
 */
export type TipoContrato = 'besta' | 'espiritual';

export const NOMES_CONTRATO: Record<TipoContrato, string> = { besta: 'Contrato de besta', espiritual: 'Contrato espiritual' };

export interface Companheiro {
  criaturaId: string;
  tipo: TipoContrato;
  /** Nome dado pelo jogador (opcional). */
  apelido: string | null;
  nivel: number;
  xp: number;
  /** Só bestas: 0 a 100. Sem comida, não luta. */
  saciedade: number;
  contratadoNoDia: number;
}

export const TECNICA_VINCULOS = 'vinculos';
export const CUSTO_MANA_CONTRATO_ESPIRITUAL = 12;
export const NIVEL_MAXIMO_COMPANHEIRO = 10;

export function xpCompanheiroParaSubir(nivel: number): number {
  return 3 + nivel * 2;
}

/** Atributos crescem 12% por nível do companheiro. */
export function fatorNivelCompanheiro(nivel: number): number {
  return 1 + (nivel - 1) * 0.12;
}

export function novoCompanheiro(criaturaId: string, tipo: TipoContrato, dia: number): Companheiro {
  return { criaturaId, tipo, apelido: null, nivel: 1, xp: 0, saciedade: 80, contratadoNoDia: dia };
}

/** Ganha uma vitória compartilhada. Retorna true se subiu de nível. */
export function registrarVitoriaCompanheiro(c: Companheiro): boolean {
  if (c.nivel >= NIVEL_MAXIMO_COMPANHEIRO) return false;
  c.xp++;
  if (c.xp >= xpCompanheiroParaSubir(c.nivel)) {
    c.xp = 0;
    c.nivel++;
    return true;
  }
  return false;
}

export function podeLutar(c: Companheiro): boolean {
  return c.tipo === 'espiritual' || c.saciedade > 0;
}
