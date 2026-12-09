import type { JornadaSalva } from './jornada';
import { obterRaca } from './racas';

/**
 * Fase 3 (social): o que outros transmigradores podem ver de você. Derivado do save,
 * sem nada privado (inventário, afinidades e Habilidade Especial ficam de fora).
 */
export interface PerfilPublico {
  nome: string;
  raca: string;
  nivel: number;
  despertares: number;
  dias: number;
  derrotas: number;
  analisadas: number;
  titulos: number;
  local: string;
}

export const CRITERIOS_RANKING = ['nivel', 'dias', 'analisadas', 'derrotas'] as const;
export type CriterioRanking = (typeof CRITERIOS_RANKING)[number];

export const NOMES_CRITERIO: Record<CriterioRanking, string> = {
  nivel: 'Nível',
  dias: 'Dias sobrevividos',
  analisadas: 'Espécies analisadas',
  derrotas: 'Criaturas derrotadas',
};

export const TAMANHO_MAXIMO_GRUPO = 4;
export const LIMITE_MENSAGEM = 500;

const inteiro = (v: unknown, max = 1_000_000) => (typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0);

/** Extrai o perfil público de um save. Valores fora do formato viram 0 (o save vem do cliente). */
export function perfilDoSave(save: JornadaSalva): PerfilPublico {
  const p = save.personagem;
  const bestiario = Object.values(p.bestiario ?? {});
  let raca = 'Desconhecida';
  try {
    raca = obterRaca(p.racaId).nome;
  } catch { /* raça inválida no save */ }
  return {
    nome: String(p.nome ?? '').trim().slice(0, 40) || 'Transmigrador',
    raca,
    nivel: Math.max(1, inteiro(p.nivel, 1000)),
    despertares: inteiro(p.despertares, 10),
    dias: inteiro(save.diasSobrevividos),
    derrotas: bestiario.reduce((s, r) => s + inteiro(r?.derrotadas), 0),
    analisadas: bestiario.filter((r) => r?.analisada === true).length,
    titulos: Array.isArray(p.titulos) ? p.titulos.length : 0,
    local: String(p.localAtualId ?? '').slice(0, 60),
  };
}
