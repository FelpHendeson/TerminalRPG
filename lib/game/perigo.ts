/**
 * Classificação universal de perigo (cânone de Aurorus, fonte 01).
 * A classe é do ser, não do observador: não muda porque o jogador ficou mais forte.
 * Todo ser vivo, inclusive flora, tem um valor-base em pontos derivado dela.
 * Os números de pontos e XP são parâmetros de balanceamento do jogo, não fórmulas da novel.
 */
export const CLASSES_PERIGO = [
  'insignificante',
  'comum',
  'perigosa',
  'letal',
  'devastadora',
  'catastrofica',
  'calamidade',
  'apocaliptica',
  'mundial',
  'divina',
] as const;
export type ClassePerigo = (typeof CLASSES_PERIGO)[number];

export const NOMES_PERIGO: Record<ClassePerigo, string> = {
  insignificante: 'Insignificante',
  comum: 'Comum',
  perigosa: 'Perigosa',
  letal: 'Letal',
  devastadora: 'Devastadora',
  catastrofica: 'Catastrófica',
  calamidade: 'Calamidade',
  apocaliptica: 'Apocalíptica',
  mundial: 'Mundial',
  divina: 'Divina',
};

export const DESCRICOES_PERIGO: Record<ClassePerigo, string> = {
  insignificante: 'Capacidade ofensiva reduzida',
  comum: 'Ameaça natural menor',
  perigosa: 'Capacidade ofensiva relevante',
  letal: 'Elevado potencial destrutivo',
  devastadora: 'Pode comprometer comunidades',
  catastrofica: 'Pode devastar grandes territórios',
  calamidade: 'Destruição extraordinária',
  apocaliptica: 'Ameaça à continuidade de grandes civilizações',
  mundial: 'Ameaça de escala planetária',
  divina: 'Magnitude sobrenatural extrema',
};

const VALOR_BASE: Record<ClassePerigo, number> = {
  insignificante: 2,
  comum: 8,
  perigosa: 30,
  letal: 120,
  devastadora: 500,
  catastrofica: 2_000,
  calamidade: 8_000,
  apocaliptica: 30_000,
  mundial: 120_000,
  divina: 500_000,
};

/** Valor-base universal em pontos de um ser dessa classe. Nunca é zero. */
export function valorBasePontos(classe: ClassePerigo): number {
  return VALOR_BASE[classe];
}

/**
 * Reparte a recompensa-base entre os participantes (evita multiplicar pontos pelo golpe final).
 * Arredonda para baixo, com mínimo de 1 por participante.
 */
export function dividirRecompensa(valor: number, participantes: number): number {
  return Math.max(1, Math.floor(valor / Math.max(1, participantes)));
}

export function indicePerigo(classe: ClassePerigo): number {
  return CLASSES_PERIGO.indexOf(classe);
}
