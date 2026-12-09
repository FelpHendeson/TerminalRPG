/**
 * Atributos base e status derivados (calculados).
 * Em Aurorus não há distribuição manual: atributos sobem por estímulo (ver treino.ts), até o limite da raça.
 * Para adicionar um atributo ou status novo, inclua-o nas listas abaixo e na fórmula de calcularStatus.
 */
export const ATRIBUTOS_BASE = ['forca', 'destreza', 'inteligencia', 'vitalidade'] as const;
export type AtributoBase = (typeof ATRIBUTOS_BASE)[number];
export type Atributos = Record<AtributoBase, number>;

/**
 * vazao: mana máxima que dá para liberar num turno sem Sobrecarga.
 * controle: precisão na manipulação de mana; reduz a chance de Descontrole.
 * recuperacaoMana: mana recuperada por turno de combate.
 */
export const STATUS_DERIVADOS = ['vidaMax', 'manaMax', 'ataque', 'defesa', 'critico', 'esquiva', 'vazao', 'controle', 'recuperacaoMana'] as const;
export type StatusDerivado = (typeof STATUS_DERIVADOS)[number];
export type StatusDerivados = Record<StatusDerivado, number>;

/** Atributos base finais + status derivados. */
export type Status = Atributos & StatusDerivados;

/**
 * Modificador de status. Equipamentos, buffs, classes e passivas futuras
 * devem todos se expressar como modificadores.
 * - plano: soma o valor.
 * - percentual: multiplica por (1 + valor), ex.: 0.1 = +10%.
 */
export interface Modificador {
  alvo: AtributoBase | StatusDerivado;
  tipo: 'plano' | 'percentual';
  valor: number;
  /** De onde vem o modificador (ex.: "equipamento:espada_ferro"). Ajuda a mostrar na UI e a remover depois. */
  fonte?: string;
}

export const LIMITE_CRITICO = 0.5;
export const LIMITE_ESQUIVA = 0.4;

export function atributosZerados(): Atributos {
  return { forca: 0, destreza: 0, inteligencia: 0, vitalidade: 0 };
}

export function criarAtributos(parcial: Partial<Atributos> = {}): Atributos {
  return { ...atributosZerados(), ...parcial };
}

function aplicar(valorBase: number, alvo: string, modificadores: readonly Modificador[]): number {
  let plano = 0;
  let percentual = 0;
  for (const m of modificadores) {
    if (m.alvo !== alvo) continue;
    if (m.tipo === 'plano') plano += m.valor;
    else percentual += m.valor;
  }
  return (valorBase + plano) * (1 + percentual);
}

/** Fórmulas dos status derivados a partir dos atributos finais e do nível. */
export function derivarStatus(atr: Atributos, nivel: number): StatusDerivados {
  return {
    vidaMax: 50 + atr.vitalidade * 10 + nivel * 5,
    manaMax: 20 + atr.inteligencia * 5 + nivel * 2,
    ataque: 5 + atr.forca * 2,
    defesa: atr.vitalidade + Math.floor(atr.forca / 2),
    critico: 0.05 + atr.destreza * 0.01,
    esquiva: 0.02 + atr.destreza * 0.005,
    vazao: 6 + atr.inteligencia + Math.floor(nivel / 2),
    controle: 2 + atr.inteligencia * 0.5 + atr.destreza * 0.25,
    recuperacaoMana: 1 + atr.inteligencia * 0.2,
  };
}

/** Calcula o status final: modificadores nos atributos base, depois derivação, depois modificadores nos derivados. */
export function calcularStatus(base: Atributos, nivel: number, modificadores: readonly Modificador[] = []): Status {
  const atributos = {} as Atributos;
  for (const a of ATRIBUTOS_BASE) atributos[a] = Math.floor(aplicar(base[a], a, modificadores));

  const derivadosBrutos = derivarStatus(atributos, nivel);
  const derivados = {} as StatusDerivados;
  for (const s of STATUS_DERIVADOS) derivados[s] = aplicar(derivadosBrutos[s], s, modificadores);

  derivados.vidaMax = Math.max(1, Math.floor(derivados.vidaMax));
  derivados.manaMax = Math.max(0, Math.floor(derivados.manaMax));
  derivados.ataque = Math.max(0, Math.floor(derivados.ataque));
  derivados.defesa = Math.max(0, Math.floor(derivados.defesa));
  derivados.critico = Math.min(LIMITE_CRITICO, Math.max(0, derivados.critico));
  derivados.esquiva = Math.min(LIMITE_ESQUIVA, Math.max(0, derivados.esquiva));
  derivados.vazao = Math.max(1, Math.floor(derivados.vazao));
  derivados.controle = Math.max(0, derivados.controle);
  derivados.recuperacaoMana = Math.max(0, Math.floor(derivados.recuperacaoMana));

  return { ...atributos, ...derivados };
}
