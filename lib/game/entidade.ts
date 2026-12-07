import { calcularStatus, criarAtributos, type Atributos, type Modificador, type Status } from './atributos';

export interface DadosEntidade {
  id: string;
  nome: string;
  nivel?: number;
  atributos?: Partial<Atributos>;
  /** Vida/mana atuais. Se omitidas, começam cheias. */
  vidaAtual?: number;
  manaAtual?: number;
}

/**
 * Base de tudo que luta (Personagem, Inimigo e futuros NPCs/aliados).
 * Subclasses sobrescrevem `modificadores()` para somar bônus (equipamentos, efeitos etc.).
 */
export abstract class Entidade {
  readonly id: string;
  nome: string;
  nivel: number;
  protected atributosBase: Atributos;
  protected _vida: number;
  protected _mana: number;

  constructor(dados: DadosEntidade) {
    this.id = dados.id;
    this.nome = dados.nome;
    this.nivel = Math.max(1, dados.nivel ?? 1);
    this.atributosBase = criarAtributos(dados.atributos);
    // Na construção as subclasses ainda não inicializaram seus campos (equipamentos etc.),
    // então os recursos iniciais usam só os atributos base. Subclasses podem chamar ajustarRecursos/restaurarTudo depois.
    const status = calcularStatus(this.atributosBase, this.nivel);
    this._vida = limitar(dados.vidaAtual ?? status.vidaMax, 0, status.vidaMax);
    this._mana = limitar(dados.manaAtual ?? status.manaMax, 0, status.manaMax);
  }

  get vidaAtual(): number {
    return this._vida;
  }

  get manaAtual(): number {
    return this._mana;
  }

  /** Cópia dos atributos base (sem bônus). */
  atributos(): Atributos {
    return { ...this.atributosBase };
  }

  /** Todos os modificadores ativos. Sobrescreva e chame super para acrescentar fontes novas. */
  modificadores(): Modificador[] {
    return [];
  }

  /** Atributos e status com todos os modificadores aplicados. */
  statusFinais(): Status {
    return calcularStatus(this.atributosBase, this.nivel, this.modificadores());
  }

  estaVivo(): boolean {
    return this._vida > 0;
  }

  /** Aplica dano já calculado. Retorna quanto de vida foi de fato perdido. */
  receberDano(quantidade: number): number {
    const antes = this._vida;
    this._vida = Math.max(0, this._vida - Math.max(0, Math.floor(quantidade)));
    return antes - this._vida;
  }

  /** Recupera vida (não revive). Retorna quanto foi curado. */
  curar(quantidade: number): number {
    if (!this.estaVivo()) return 0;
    const antes = this._vida;
    this._vida = Math.min(this.statusFinais().vidaMax, this._vida + Math.max(0, Math.floor(quantidade)));
    return this._vida - antes;
  }

  restaurarMana(quantidade: number): number {
    const antes = this._mana;
    this._mana = Math.min(this.statusFinais().manaMax, this._mana + Math.max(0, Math.floor(quantidade)));
    return this._mana - antes;
  }

  /** Gasta mana se houver o suficiente. */
  gastarMana(quantidade: number): boolean {
    if (quantidade > this._mana) return false;
    this._mana -= quantidade;
    return true;
  }

  /** Enche vida e mana (descanso, subida de nível, reviver). */
  restaurarTudo(): void {
    const status = this.statusFinais();
    this._vida = status.vidaMax;
    this._mana = status.manaMax;
  }

  /** Garante que vida/mana atuais não passem do máximo (ex.: depois de tirar um equipamento). */
  protected ajustarRecursos(): void {
    const status = this.statusFinais();
    this._vida = Math.min(this._vida, status.vidaMax);
    this._mana = Math.min(this._mana, status.manaMax);
  }

  protected dadosBase(): Required<DadosEntidade> {
    return {
      id: this.id,
      nome: this.nome,
      nivel: this.nivel,
      atributos: this.atributos(),
      vidaAtual: this._vida,
      manaAtual: this._mana,
    };
  }
}

export function limitar(valor: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, valor));
}
