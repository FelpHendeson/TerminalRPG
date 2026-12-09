import { criarItem, type DadosItem, type Item } from './itens';
import type { DadosInimigo } from './inimigo';

/** Registro genérico por id. Base para catálogos de itens, inimigos, locais e o que vier depois. */
export class Registro<T extends { id: string }> {
  private readonly mapa = new Map<string, T>();

  constructor(valores: Iterable<T> = []) {
    for (const v of valores) this.registrar(v);
  }

  registrar(valor: T): void {
    if (this.mapa.has(valor.id)) throw new Error(`Id duplicado no registro: ${valor.id}`);
    this.mapa.set(valor.id, valor);
  }

  obter(id: string): T | undefined {
    return this.mapa.get(id);
  }

  /** Como obter, mas lança erro se não existir (para dados que precisam estar consistentes). */
  exigir(id: string): T {
    const valor = this.mapa.get(id);
    if (!valor) throw new Error(`Id não encontrado no registro: ${id}`);
    return valor;
  }

  possui(id: string): boolean {
    return this.mapa.has(id);
  }

  todos(): T[] {
    return [...this.mapa.values()];
  }
}

/** Todas as definições estáticas do jogo. Os saves guardam só ids e resolvem aqui. */
export class Catalogo {
  readonly itens: Registro<Item>;
  readonly inimigos: Registro<DadosInimigo>;

  constructor(dados: { itens?: DadosItem[]; inimigos?: DadosInimigo[] } = {}) {
    this.itens = new Registro((dados.itens ?? []).map(criarItem));
    this.inimigos = new Registro(dados.inimigos ?? []);
    for (const inimigo of this.inimigos.todos()) {
      for (const loot of inimigo.loot ?? []) {
        if (!this.itens.possui(loot.itemId)) {
          throw new Error(`Inimigo ${inimigo.id} tem loot com item inexistente: ${loot.itemId}`);
        }
      }
    }
  }
}
