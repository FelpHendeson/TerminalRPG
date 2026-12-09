import { criarItem, type DadosItem, type Item } from './itens';
import type { DadosCriatura } from './criatura';
import type { DadosTecnica } from './habilidades';
import type { DadosLivro } from './loja';
import type { DadosMagia } from './magia';
import type { DadosReceita } from './oficios';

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
  readonly criaturas: Registro<DadosCriatura>;
  readonly tecnicas: Registro<DadosTecnica>;
  readonly magias: Registro<DadosMagia>;
  readonly livros: Registro<DadosLivro>;
  readonly receitas: Registro<DadosReceita>;

  constructor(
    dados: {
      itens?: DadosItem[];
      criaturas?: DadosCriatura[];
      tecnicas?: DadosTecnica[];
      magias?: DadosMagia[];
      livros?: DadosLivro[];
      receitas?: DadosReceita[];
    } = {},
  ) {
    this.itens = new Registro((dados.itens ?? []).map(criarItem));
    this.criaturas = new Registro(dados.criaturas ?? []);
    this.tecnicas = new Registro(dados.tecnicas ?? []);
    this.magias = new Registro(dados.magias ?? []);
    this.livros = new Registro(dados.livros ?? []);
    this.receitas = new Registro(dados.receitas ?? []);

    for (const c of this.criaturas.todos()) {
      for (const parte of c.partes ?? []) {
        if (!this.itens.possui(parte.itemId)) throw new Error(`Criatura ${c.id} tem parte com item inexistente: ${parte.itemId}`);
      }
    }
    for (const c of this.criaturas.todos()) {
      for (const id of [...(c.aceita ?? []), ...(c.trocas ?? [])]) {
        if (!this.itens.possui(id)) throw new Error(`Criatura ${c.id} cita item inexistente: ${id}`);
      }
    }
    for (const r of this.receitas.todos()) {
      if (!this.tecnicas.possui(r.tecnica)) throw new Error(`Receita ${r.id} cita técnica inexistente: ${r.tecnica}`);
      for (const q of [...r.ingredientes, r.resultado]) {
        if (!this.itens.possui(q.itemId)) throw new Error(`Receita ${r.id} cita item inexistente: ${q.itemId}`);
      }
    }
    for (const m of this.magias.todos()) {
      if (!this.tecnicas.possui(m.id)) throw new Error(`Magia ${m.id} precisa de uma técnica com o mesmo id.`);
    }
    for (const l of this.livros.todos()) {
      for (const t of [...l.tecnicas, ...(l.requisitos ?? [])]) {
        if (!this.tecnicas.possui(t)) throw new Error(`Livro ${l.id} cita técnica inexistente: ${t}`);
      }
    }
  }
}
