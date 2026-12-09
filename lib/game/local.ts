import { falha, sucesso, type Resultado } from './resultado';
import { chance, sortearPonderado, type Rng } from './rng';

/**
 * Locais e biomas (cânone, fonte 01): mana integra o ambiente e cada bioma tem concentração,
 * recursos e limites próprios. Populações são finitas e se recuperam devagar; nada reaparece infinitamente.
 */
export const BIOMAS = ['clareira', 'floresta', 'rio', 'rochedo', 'campo', 'encosta', 'lago'] as const;
export type Bioma = (typeof BIOMAS)[number];

export interface PopulacaoLocal {
  criaturaId: string;
  /** Peso relativo no sorteio quando a população está cheia. */
  peso: number;
  /** Quantos indivíduos o local sustenta. */
  maximo: number;
  /** Quantos indivíduos voltam por dia (migração, nascimentos). */
  recuperacaoPorDia: number;
  /** Mais comum à noite (predadores noturnos). */
  noturno?: boolean;
}

export interface ColetaPossivel {
  itemId: string;
  peso: number;
  /** Só aparece para quem conhece a técnica (ex.: identificação de flora). */
  exigeTecnica?: string;
}

export interface DadosLocal {
  id: string;
  nome: string;
  descricao?: string;
  bioma: Bioma;
  nivelRecomendado?: number;
  /** Ids dos locais para onde se pode ir a partir daqui. */
  conexoes: string[];
  /** Horas de caminhada até cada conexão (padrão 3). */
  horasViagem?: number;
  /** Concentração de mana do ambiente: multiplica a recuperação de mana no descanso. */
  mana?: number;
  /** Há água potável aqui. */
  agua?: boolean;
  /** Há um abrigo natural que pode ser preparado (gruta, raízes, saliência). */
  abrigoNatural?: boolean;
  /** Chance de encontro ao explorar (0 a 1). */
  chanceEncontro?: number;
  populacoes?: PopulacaoLocal[];
  coleta?: ColetaPossivel[];
}

export class Local {
  readonly id: string;
  readonly nome: string;
  readonly descricao: string;
  readonly bioma: Bioma;
  readonly nivelRecomendado: number;
  readonly conexoes: readonly string[];
  readonly horasViagem: number;
  readonly mana: number;
  readonly agua: boolean;
  readonly abrigoNatural: boolean;
  readonly chanceEncontro: number;
  readonly populacoes: readonly PopulacaoLocal[];
  readonly coleta: readonly ColetaPossivel[];

  constructor(dados: DadosLocal) {
    this.id = dados.id;
    this.nome = dados.nome;
    this.descricao = dados.descricao ?? '';
    this.bioma = dados.bioma;
    this.nivelRecomendado = dados.nivelRecomendado ?? 1;
    this.conexoes = dados.conexoes;
    this.horasViagem = dados.horasViagem ?? 3;
    this.mana = dados.mana ?? 1;
    this.agua = dados.agua ?? false;
    this.abrigoNatural = dados.abrigoNatural ?? false;
    this.chanceEncontro = dados.chanceEncontro ?? 0.5;
    this.populacoes = dados.populacoes ?? [];
    this.coleta = dados.coleta ?? [];
  }

  conectaCom(localId: string): boolean {
    return this.conexoes.includes(localId);
  }

  /**
   * Sorteia uma criatura conforme a população atual (quanto menos indivíduos, mais raro).
   * À noite os encontros são mais frequentes e os noturnos pesam o dobro. Retorna null se nada aconteceu.
   */
  sortearEncontro(rng: Rng, populacaoAtual: (criaturaId: string) => number, noite = false): string | null {
    const chanceFinal = Math.min(0.95, this.chanceEncontro * (noite ? 1.5 : 1));
    if (!chance(rng, chanceFinal)) return null;
    const opcoes = this.populacoes.map((p) => ({
      valor: p.criaturaId,
      peso: p.peso * (populacaoAtual(p.criaturaId) / p.maximo) * (noite && p.noturno ? 2 : 1),
    }));
    return sortearPonderado(rng, opcoes) ?? null;
  }

  /** Sorteia o que se encontra ao coletar, conforme as técnicas conhecidas. */
  sortearColeta(rng: Rng, conheceTecnica: (id: string) => boolean): string | null {
    const opcoes = this.coleta
      .filter((c) => !c.exigeTecnica || conheceTecnica(c.exigeTecnica))
      .map((c) => ({ valor: c.itemId, peso: c.peso }));
    return sortearPonderado(rng, opcoes) ?? null;
  }
}

/** Conjunto de locais e regras de viagem entre eles. */
export class Mundo {
  private readonly locais = new Map<string, Local>();

  constructor(locais: (Local | DadosLocal)[]) {
    for (const l of locais) {
      const local = l instanceof Local ? l : new Local(l);
      if (this.locais.has(local.id)) throw new Error(`Local duplicado: ${local.id}`);
      this.locais.set(local.id, local);
    }
    for (const local of this.locais.values()) {
      for (const destino of local.conexoes) {
        if (!this.locais.has(destino)) throw new Error(`Local ${local.id} conecta com local inexistente: ${destino}`);
      }
    }
  }

  obter(id: string): Local | undefined {
    return this.locais.get(id);
  }

  exigir(id: string): Local {
    const l = this.locais.get(id);
    if (!l) throw new Error(`Local desconhecido: ${id}`);
    return l;
  }

  todos(): Local[] {
    return [...this.locais.values()];
  }

  /** Destinos alcançáveis a partir de um local. */
  vizinhos(id: string): Local[] {
    return (this.locais.get(id)?.conexoes ?? []).map((c) => this.locais.get(c)!);
  }

  podeViajar(origemId: string, destinoId: string): Resultado {
    const origem = this.locais.get(origemId);
    if (!origem) return falha('Local de origem desconhecido.');
    if (!this.locais.has(destinoId)) return falha('Destino desconhecido.');
    if (origemId === destinoId) return falha('Você já está aqui.');
    if (!origem.conectaCom(destinoId)) return falha('Não há caminho direto até esse destino.');
    return sucesso;
  }
}
