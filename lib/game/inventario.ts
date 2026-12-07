import type { Registro } from './catalogo';
import type { Item } from './itens';

export interface EspacoInventario {
  item: Item;
  quantidade: number;
}

/** Formato salvo: só ids e quantidades, resolvidos pelo catálogo ao carregar. */
export interface DadosInventario {
  capacidade: number;
  espacos: { itemId: string; quantidade: number }[];
}

/** Inventário por espaços. Itens empilháveis dividem um espaço até o limite de pilha. */
export class Inventario {
  capacidade: number;
  private espacos: EspacoInventario[] = [];

  constructor(capacidade = 20) {
    this.capacidade = capacidade;
  }

  get espacosUsados(): number {
    return this.espacos.length;
  }

  get espacosLivres(): number {
    return this.capacidade - this.espacos.length;
  }

  /** Quantos espaços novos seriam necessários para guardar essa quantidade. */
  private espacosNecessarios(item: Item, quantidade: number): number {
    let restante = quantidade;
    if (item.empilhavel) {
      for (const e of this.espacos) {
        if (e.item.id === item.id) restante -= item.maxPilha - e.quantidade;
      }
    }
    return restante <= 0 ? 0 : Math.ceil(restante / item.maxPilha);
  }

  cabe(item: Item, quantidade = 1): boolean {
    return this.espacosNecessarios(item, quantidade) <= this.espacosLivres;
  }

  /** Adiciona tudo ou nada. Retorna false se não couber. */
  adicionar(item: Item, quantidade = 1): boolean {
    if (quantidade <= 0) return true;
    if (!this.cabe(item, quantidade)) return false;
    let restante = quantidade;
    if (item.empilhavel) {
      for (const e of this.espacos) {
        if (restante === 0) break;
        if (e.item.id !== item.id) continue;
        const entra = Math.min(item.maxPilha - e.quantidade, restante);
        e.quantidade += entra;
        restante -= entra;
      }
    }
    while (restante > 0) {
      const entra = Math.min(item.maxPilha, restante);
      this.espacos.push({ item, quantidade: entra });
      restante -= entra;
    }
    return true;
  }

  /** Remove tudo ou nada. Retorna false se não houver o suficiente. */
  remover(itemId: string, quantidade = 1): boolean {
    if (this.quantidade(itemId) < quantidade) return false;
    let restante = quantidade;
    // Tira das últimas pilhas primeiro, para manter as primeiras cheias.
    for (let i = this.espacos.length - 1; i >= 0 && restante > 0; i--) {
      const e = this.espacos[i];
      if (e.item.id !== itemId) continue;
      const sai = Math.min(e.quantidade, restante);
      e.quantidade -= sai;
      restante -= sai;
      if (e.quantidade === 0) this.espacos.splice(i, 1);
    }
    return true;
  }

  quantidade(itemId: string): number {
    return this.espacos.reduce((soma, e) => (e.item.id === itemId ? soma + e.quantidade : soma), 0);
  }

  possui(itemId: string, quantidade = 1): boolean {
    return this.quantidade(itemId) >= quantidade;
  }

  obter(itemId: string): Item | undefined {
    return this.espacos.find((e) => e.item.id === itemId)?.item;
  }

  listar(): readonly EspacoInventario[] {
    return this.espacos.map((e) => ({ ...e }));
  }

  toJSON(): DadosInventario {
    return {
      capacidade: this.capacidade,
      espacos: this.espacos.map((e) => ({ itemId: e.item.id, quantidade: e.quantidade })),
    };
  }

  static fromJSON(dados: DadosInventario, itens: Registro<Item>): Inventario {
    const inv = new Inventario(dados.capacidade);
    for (const e of dados.espacos) inv.espacos.push({ item: itens.exigir(e.itemId), quantidade: e.quantidade });
    return inv;
  }
}
