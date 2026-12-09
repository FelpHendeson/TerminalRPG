import type { AtributoBase, Modificador } from './atributos';
import type { Registro } from './catalogo';
import { Entidade, type DadosEntidade } from './entidade';
import { Inventario, type DadosInventario } from './inventario';
import { Consumivel, Equipamento, SLOTS_EQUIPAMENTO, type Item, type ResultadoUso, type SlotEquipamento } from './itens';
import type { Mundo } from './local';
import { falha, sucesso, type Resultado } from './resultado';

export const PONTOS_POR_NIVEL = 3;
export const NIVEL_MAXIMO = 100;

export interface DadosPersonagem extends DadosEntidade {
  xp?: number;
  ouro?: number;
  pontosLivres?: number;
  localAtualId: string;
  capacidadeInventario?: number;
}

/** Formato completo para salvar (ex.: no Supabase). */
export interface DadosPersonagemSalvos extends Required<Omit<DadosPersonagem, 'capacidadeInventario'>> {
  inventario: DadosInventario;
  equipados: Partial<Record<SlotEquipamento, string>>;
}

export class Personagem extends Entidade {
  xp: number;
  ouro: number;
  pontosLivres: number;
  localAtualId: string;
  inventario: Inventario;
  private equipados: Partial<Record<SlotEquipamento, Equipamento>> = {};

  constructor(dados: DadosPersonagem) {
    super(dados);
    this.xp = dados.xp ?? 0;
    this.ouro = dados.ouro ?? 0;
    this.pontosLivres = dados.pontosLivres ?? 0;
    this.localAtualId = dados.localAtualId;
    this.inventario = new Inventario(dados.capacidadeInventario ?? 20);
  }

  /** XP necessária para sair do nível dado e ir para o próximo. */
  static xpParaProximoNivel(nivel: number): number {
    return Math.floor(100 * Math.pow(nivel, 1.5));
  }

  override modificadores(): Modificador[] {
    const doEquipamento = Object.values(this.equipados).flatMap((e) => e?.modificadores() ?? []);
    return [...super.modificadores(), ...doEquipamento];
  }

  // ---------- Progressão ----------

  /** Soma XP e sobe quantos níveis couberem. Retorna quantos níveis subiu. */
  ganharXp(quantidade: number): number {
    if (quantidade <= 0) return 0;
    this.xp += Math.floor(quantidade);
    let niveis = 0;
    while (this.nivel < NIVEL_MAXIMO && this.xp >= Personagem.xpParaProximoNivel(this.nivel)) {
      this.xp -= Personagem.xpParaProximoNivel(this.nivel);
      this.nivel++;
      this.pontosLivres += PONTOS_POR_NIVEL;
      niveis++;
    }
    if (niveis > 0) this.restaurarTudo();
    return niveis;
  }

  distribuirPonto(atributo: AtributoBase, quantidade = 1): Resultado {
    if (quantidade <= 0) return falha('Quantidade inválida.');
    if (quantidade > this.pontosLivres) return falha('Pontos insuficientes.');
    const antes = this.statusFinais();
    this.atributosBase[atributo] += quantidade;
    this.pontosLivres -= quantidade;
    // Ganhos de vida/mana máxima entram também na vida/mana atual.
    const depois = this.statusFinais();
    this._vida += Math.max(0, depois.vidaMax - antes.vidaMax);
    this._mana += Math.max(0, depois.manaMax - antes.manaMax);
    return sucesso;
  }

  // ---------- Ouro ----------

  adicionarOuro(quantidade: number): void {
    this.ouro += Math.max(0, Math.floor(quantidade));
  }

  gastarOuro(quantidade: number): Resultado {
    if (quantidade > this.ouro) return falha('Ouro insuficiente.');
    this.ouro -= quantidade;
    return sucesso;
  }

  // ---------- Equipamento ----------

  equipado(slot: SlotEquipamento): Equipamento | undefined {
    return this.equipados[slot];
  }

  todosEquipados(): Partial<Record<SlotEquipamento, Equipamento>> {
    return { ...this.equipados };
  }

  /** Equipa um item do inventário. O que estava no slot volta para o inventário. */
  equipar(itemId: string): Resultado {
    const item = this.inventario.obter(itemId);
    if (!item) return falha('Item não está no inventário.');
    if (!(item instanceof Equipamento)) return falha('Este item não é um equipamento.');
    if (this.nivel < item.nivelMinimo) return falha(`Requer nível ${item.nivelMinimo}.`);

    this.inventario.remover(itemId);
    const anterior = this.equipados[item.slot];
    if (anterior && !this.inventario.adicionar(anterior)) {
      this.inventario.adicionar(item);
      return falha('Inventário cheio para guardar o item atual.');
    }
    this.equipados[item.slot] = item;
    this.ajustarRecursos();
    return sucesso;
  }

  desequipar(slot: SlotEquipamento): Resultado {
    const item = this.equipados[slot];
    if (!item) return falha('Nada equipado neste slot.');
    if (!this.inventario.adicionar(item)) return falha('Inventário cheio.');
    delete this.equipados[slot];
    this.ajustarRecursos();
    return sucesso;
  }

  // ---------- Itens ----------

  usarItem(itemId: string): Resultado & { efeito?: ResultadoUso } {
    const item = this.inventario.obter(itemId);
    if (!item) return falha('Item não está no inventário.');
    if (!(item instanceof Consumivel)) return falha('Este item não pode ser usado.');
    if (!this.estaVivo()) return falha('Personagem derrotado.');
    const efeito = item.usar(this);
    this.inventario.remover(itemId);
    return { ok: true, efeito };
  }

  // ---------- Viagem ----------

  viajarPara(mundo: Mundo, destinoId: string): Resultado {
    const pode = mundo.podeViajar(this.localAtualId, destinoId);
    if (!pode.ok) return pode;
    this.localAtualId = destinoId;
    return sucesso;
  }

  // ---------- Persistência ----------

  toJSON(): DadosPersonagemSalvos {
    const equipados: Partial<Record<SlotEquipamento, string>> = {};
    for (const slot of SLOTS_EQUIPAMENTO) {
      const e = this.equipados[slot];
      if (e) equipados[slot] = e.id;
    }
    return {
      ...this.dadosBase(),
      xp: this.xp,
      ouro: this.ouro,
      pontosLivres: this.pontosLivres,
      localAtualId: this.localAtualId,
      inventario: this.inventario.toJSON(),
      equipados,
    };
  }

  static fromJSON(dados: DadosPersonagemSalvos, itens: Registro<Item>): Personagem {
    const { vidaAtual, manaAtual, ...resto } = dados;
    const p = new Personagem(resto);
    p.inventario = Inventario.fromJSON(dados.inventario, itens);
    for (const [slot, itemId] of Object.entries(dados.equipados)) {
      const item = itens.exigir(itemId!);
      if (!(item instanceof Equipamento) || item.slot !== slot) {
        throw new Error(`Equipamento inválido no slot ${slot}: ${itemId}`);
      }
      p.equipados[item.slot] = item;
    }
    // Vida/mana aplicadas depois dos equipamentos, para respeitar o máximo com bônus.
    const status = p.statusFinais();
    p._vida = Math.min(vidaAtual, status.vidaMax);
    p._mana = Math.min(manaAtual, status.manaMax);
    return p;
  }
}
