import { falha, sucesso, type Resultado } from './resultado';
import { chance, sortearPonderado, type Rng } from './rng';

export const TIPOS_LOCAL = ['cidade', 'campo', 'masmorra'] as const;
export type TipoLocal = (typeof TIPOS_LOCAL)[number];

export interface EncontroPossivel {
  inimigoId: string;
  /** Peso relativo no sorteio (quanto maior, mais comum). */
  peso: number;
}

export interface DadosLocal {
  id: string;
  nome: string;
  descricao?: string;
  tipo: TipoLocal;
  nivelRecomendado?: number;
  /** Ids dos locais para onde se pode ir a partir daqui. */
  conexoes: string[];
  /** Local seguro não tem encontros (cidades, acampamentos). */
  seguro?: boolean;
  /** Chance de encontro ao explorar (0 a 1). */
  chanceEncontro?: number;
  encontros?: EncontroPossivel[];
}

export class Local {
  readonly id: string;
  readonly nome: string;
  readonly descricao: string;
  readonly tipo: TipoLocal;
  readonly nivelRecomendado: number;
  readonly conexoes: readonly string[];
  readonly seguro: boolean;
  readonly chanceEncontro: number;
  readonly encontros: readonly EncontroPossivel[];

  constructor(dados: DadosLocal) {
    this.id = dados.id;
    this.nome = dados.nome;
    this.descricao = dados.descricao ?? '';
    this.tipo = dados.tipo;
    this.nivelRecomendado = dados.nivelRecomendado ?? 1;
    this.conexoes = dados.conexoes;
    this.seguro = dados.seguro ?? dados.tipo === 'cidade';
    this.chanceEncontro = this.seguro ? 0 : (dados.chanceEncontro ?? 0.5);
    this.encontros = this.seguro ? [] : (dados.encontros ?? []);
  }

  conectaCom(localId: string): boolean {
    return this.conexoes.includes(localId);
  }

  /** Ao explorar: retorna o id do inimigo encontrado, ou null se nada aconteceu. */
  sortearEncontro(rng: Rng): string | null {
    if (this.encontros.length === 0 || !chance(rng, this.chanceEncontro)) return null;
    return sortearPonderado(rng, this.encontros.map((e) => ({ valor: e.inimigoId, peso: e.peso }))) ?? null;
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
