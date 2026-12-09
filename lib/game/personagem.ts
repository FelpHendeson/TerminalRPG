import { criarAtributos, type AtributoBase, type Atributos, type Modificador } from './atributos';
import type { Afinidades } from './afinidade';
import type { Registro } from './catalogo';
import { Entidade, type DadosEntidade } from './entidade';
import { ganhoMaestria, obterHabilidadeEspecial, type DadosHabilidadeEspecial, type EfeitoHabilidadeEspecial } from './habilidades';
import { Inventario, type DadosInventario } from './inventario';
import { Consumivel, Equipamento, SLOTS_EQUIPAMENTO, type Item, type ResultadoUso, type SlotEquipamento } from './itens';
import type { Mundo } from './local';
import type { DadosLivro } from './loja';
import { obterRaca, type DadosRaca, type PassivaRacial } from './racas';
import { falha, sucesso, type Resultado } from './resultado';

/** Níveis vão de 1 a 1.000 (cânone). A cada 100 níveis é preciso concluir um Despertar para seguir. */
export const NIVEL_MAXIMO = 1000;
export const NIVEIS_POR_DESPERTAR = 100;
/** Cada Despertar concluído eleva os limites naturais de atributo em 25% do limite inicial. */
export const AUMENTO_LIMITE_POR_DESPERTAR = 0.25;

export const NECESSIDADES = ['fome', 'sede', 'energia'] as const;
export type Necessidade = (typeof NECESSIDADES)[number];
/** 100 = plenamente satisfeito; 0 = em privação. */
export type Necessidades = Record<Necessidade, number>;

export interface EstadoHabilidadeEspecial {
  id: EfeitoHabilidadeEspecial;
  nivel: number;
  maestria: number;
}

export interface RegistroBestiario {
  /** Observada ao menos uma vez (nome, perigo e comportamento conhecidos). */
  observada: boolean;
  /** Analisada a fundo (atributos e ponto fraco conhecidos). */
  analisada: boolean;
  derrotadas: number;
}

export interface DadosPersonagem extends DadosEntidade {
  racaId: string;
  afinidades: Afinidades;
  habilidadeEspecial: EstadoHabilidadeEspecial;
  localAtualId: string;
  xp?: number;
  pontos?: number;
  despertares?: number;
  estimulos?: Partial<Atributos>;
  tecnicas?: Record<string, number>;
  livros?: string[];
  necessidades?: Necessidades;
  bestiario?: Record<string, RegistroBestiario>;
  lesionado?: boolean;
  capacidadeInventario?: number;
}

/** Formato completo para salvar. */
export interface DadosPersonagemSalvos
  extends Required<Omit<DadosPersonagem, 'capacidadeInventario' | 'estimulos'>> {
  estimulos: Atributos;
  inventario: DadosInventario;
  equipados: Partial<Record<SlotEquipamento, string>>;
}

export interface NovoTransmigrador {
  id: string;
  nome: string;
  racaId: string;
  afinidades: Afinidades;
  habilidadeEspecialId: EfeitoHabilidadeEspecial;
  localAtualId: string;
}

export const LESAO: Modificador = { alvo: 'vitalidade', tipo: 'percentual', valor: -0.2, fonte: 'lesao' };
const FRAQUEZA: Modificador[] = [
  { alvo: 'forca', tipo: 'percentual', valor: -0.25, fonte: 'privacao' },
  { alvo: 'destreza', tipo: 'percentual', valor: -0.25, fonte: 'privacao' },
];

export class Personagem extends Entidade {
  readonly racaId: string;
  readonly afinidades: Afinidades;
  habilidadeEspecial: EstadoHabilidadeEspecial;
  xp: number;
  pontos: number;
  despertares: number;
  localAtualId: string;
  estimulos: Atributos;
  tecnicas: Record<string, number>;
  livros: string[];
  necessidades: Necessidades;
  bestiario: Record<string, RegistroBestiario>;
  lesionado: boolean;
  inventario: Inventario;
  private equipados: Partial<Record<SlotEquipamento, Equipamento>> = {};

  constructor(dados: DadosPersonagem) {
    super(dados);
    obterRaca(dados.racaId);
    obterHabilidadeEspecial(dados.habilidadeEspecial.id);
    this.racaId = dados.racaId;
    this.afinidades = { ...dados.afinidades };
    this.habilidadeEspecial = { ...dados.habilidadeEspecial };
    this.xp = dados.xp ?? 0;
    this.pontos = dados.pontos ?? 0;
    this.despertares = dados.despertares ?? 0;
    this.localAtualId = dados.localAtualId;
    this.estimulos = criarAtributos(dados.estimulos);
    this.tecnicas = { ...(dados.tecnicas ?? {}) };
    this.livros = [...(dados.livros ?? [])];
    this.necessidades = { fome: 100, sede: 100, energia: 100, ...(dados.necessidades ?? {}) };
    this.bestiario = structuredClone(dados.bestiario ?? {});
    this.lesionado = dados.lesionado ?? false;
    this.inventario = new Inventario(dados.capacidadeInventario ?? 20);
    // Os bônus raciais só valem depois que os campos acima existem; recalcula os recursos cheios.
    if (dados.vidaAtual === undefined && dados.manaAtual === undefined) this.restaurarTudo();
  }

  /** Cria um transmigrador recém-calibrado: corpo reconstruído pela raça, sem pontos, sem técnicas. */
  static criarTransmigrador(n: NovoTransmigrador): Personagem {
    const raca = obterRaca(n.racaId);
    return new Personagem({
      id: n.id,
      nome: n.nome,
      racaId: n.racaId,
      afinidades: n.afinidades,
      habilidadeEspecial: { id: n.habilidadeEspecialId, nivel: 1, maestria: 0 },
      localAtualId: n.localAtualId,
      atributos: { ...raca.atributosIniciais },
    });
  }

  get raca(): DadosRaca {
    return obterRaca(this.racaId);
  }

  get passivas(): readonly PassivaRacial[] {
    return this.raca.passivas;
  }

  temPassiva(p: PassivaRacial): boolean {
    return this.raca.passivas.includes(p);
  }

  get dadosHabilidadeEspecial(): DadosHabilidadeEspecial {
    return obterHabilidadeEspecial(this.habilidadeEspecial.id);
  }

  temHabilidade(id: EfeitoHabilidadeEspecial): boolean {
    return this.habilidadeEspecial.id === id;
  }

  /** Alguma necessidade zerada: fraqueza física. */
  get emPrivacao(): boolean {
    return NECESSIDADES.some((n) => this.necessidades[n] <= 0);
  }

  override modificadores(): Modificador[] {
    const raciais = this.raca.modificadores.map((m) => ({ ...m, fonte: `raca:${this.racaId}` }));
    const doEquipamento = Object.values(this.equipados).flatMap((e) => e?.modificadores() ?? []);
    const tecnicas: Modificador[] = [];
    if (this.conhece('golpe_preciso')) {
      tecnicas.push({ alvo: 'critico', tipo: 'plano', valor: 0.03 + this.maestriaDe('golpe_preciso') * 0.0007, fonte: 'tecnica:golpe_preciso' });
    }
    return [
      ...super.modificadores(),
      ...raciais,
      ...doEquipamento,
      ...tecnicas,
      ...(this.lesionado ? [LESAO] : []),
      ...(this.emPrivacao ? FRAQUEZA : []),
    ];
  }

  // ---------- Atributos por estímulo ----------

  /** Teto natural do atributo: limite da raça, elevado por Despertares e por Corpo Adaptável. */
  limiteAtributo(atributo: AtributoBase): number {
    const base = this.raca.limites[atributo];
    const adaptavel = this.temHabilidade('corpo_adaptavel') ? 1.1 : 1;
    return Math.floor(base * adaptavel * (1 + this.despertares * AUMENTO_LIMITE_POR_DESPERTAR));
  }

  /** Estímulo acumulado necessário para o atributo subir de `atual` para `atual + 1`. */
  static estimuloParaSubir(atual: number): number {
    return 10 + atual * 3;
  }

  /**
   * Registra esforço real num atributo (lutar, esquivar, conjurar, aguentar dano, treinar).
   * Retorna quantos pontos o atributo subiu. No limite, o estímulo não acumula.
   */
  registrarEstimulo(atributo: AtributoBase, quantidade: number): number {
    if (quantidade <= 0) return 0;
    const limite = this.limiteAtributo(atributo);
    if (this.atributosBase[atributo] >= limite) return 0;
    const mult = this.temHabilidade('corpo_adaptavel') ? 1.5 : 1;
    this.estimulos[atributo] += quantidade * mult;
    let subiu = 0;
    const antes = this.statusFinais();
    while (
      this.atributosBase[atributo] < limite &&
      this.estimulos[atributo] >= Personagem.estimuloParaSubir(this.atributosBase[atributo])
    ) {
      this.estimulos[atributo] -= Personagem.estimuloParaSubir(this.atributosBase[atributo]);
      this.atributosBase[atributo]++;
      subiu++;
    }
    if (this.atributosBase[atributo] >= limite) this.estimulos[atributo] = 0;
    if (subiu > 0) {
      const depois = this.statusFinais();
      this._vida += Math.max(0, depois.vidaMax - antes.vidaMax);
      this._mana += Math.max(0, depois.manaMax - antes.manaMax);
    }
    return subiu;
  }

  // ---------- Nível, experiência e Despertar ----------

  /** XP necessária para sair do nível dado e ir para o próximo. Parâmetro de jogo, não fórmula da novel. */
  static xpParaProximoNivel(nivel: number): number {
    return Math.floor(50 * Math.pow(nivel, 1.5));
  }

  /** No marco de 100, 200... o próximo nível exige concluir o Despertar. */
  get despertarPendente(): boolean {
    return this.nivel % NIVEIS_POR_DESPERTAR === 0 && this.despertares < this.nivel / NIVEIS_POR_DESPERTAR;
  }

  /**
   * Soma XP de qualquer atividade e sobe quantos níveis couberem. Retorna quantos níveis subiu.
   * Com Despertar pendente a XP acumula só até o necessário para o próximo nível.
   */
  ganharXp(quantidade: number): number {
    if (quantidade > 0) {
      const mult = this.temPassiva('versatilidade') ? 1.1 : 1;
      this.xp += Math.floor(quantidade * mult);
    }
    return this.subirNiveis();
  }

  private subirNiveis(): number {
    let niveis = 0;
    while (this.nivel < NIVEL_MAXIMO && !this.despertarPendente && this.xp >= Personagem.xpParaProximoNivel(this.nivel)) {
      this.xp -= Personagem.xpParaProximoNivel(this.nivel);
      this.nivel++;
      niveis++;
    }
    if (this.despertarPendente || this.nivel >= NIVEL_MAXIMO) {
      this.xp = Math.min(this.xp, Personagem.xpParaProximoNivel(this.nivel));
    }
    if (niveis > 0) this.restaurarTudo();
    return niveis;
  }

  /** Conclui o Despertar pendente (a provação em si é conteúdo de fase futura). */
  concluirDespertar(): Resultado {
    if (!this.despertarPendente) return falha('Nenhum Despertar pendente.');
    this.despertares++;
    this.subirNiveis();
    return sucesso;
  }

  // ---------- Pontos do Sistema ----------

  ganharPontos(quantidade: number): void {
    this.pontos += Math.max(0, Math.floor(quantidade));
  }

  gastarPontos(quantidade: number): Resultado {
    if (quantidade > this.pontos) return falha('Pontos insuficientes.');
    this.pontos -= quantidade;
    return sucesso;
  }

  // ---------- Técnicas e maestria ----------

  conhece(tecnicaId: string): boolean {
    return tecnicaId in this.tecnicas;
  }

  maestriaDe(tecnicaId: string): number {
    return this.tecnicas[tecnicaId] ?? 0;
  }

  aprender(tecnicaId: string): void {
    if (!this.conhece(tecnicaId)) this.tecnicas[tecnicaId] = 0;
  }

  private multiplicadorMaestria(): number {
    return this.temPassiva('versatilidade') ? 1.25 : 1;
  }

  /** Usar uma técnica sobe a maestria dela. Retorna o ganho. */
  praticar(tecnicaId: string, intensidade = 1): number {
    if (!this.conhece(tecnicaId)) return 0;
    const ganho = ganhoMaestria(this.tecnicas[tecnicaId], intensidade * this.multiplicadorMaestria());
    this.tecnicas[tecnicaId] = Math.round((this.tecnicas[tecnicaId] + ganho) * 100) / 100;
    return ganho;
  }

  praticarHabilidadeEspecial(intensidade = 1): number {
    const h = this.habilidadeEspecial;
    const ganho = ganhoMaestria(h.maestria, intensidade * this.multiplicadorMaestria());
    h.maestria = Math.round((h.maestria + ganho) * 100) / 100;
    return ganho;
  }

  livroComprado(livroId: string): boolean {
    return this.livros.includes(livroId);
  }

  /** Motivo pelo qual o livro não pode ser comprado agora, ou null se pode. */
  impedimentoLivro(livro: DadosLivro): string | null {
    if (this.livroComprado(livro.id)) return 'Você já assimilou este livro.';
    const faltando = (livro.requisitos ?? []).filter((r) => !this.conhece(r));
    if (faltando.length > 0) return 'Faltam fundamentos pertinentes.';
    if (livro.preco > this.pontos) return 'Pontos insuficientes.';
    return null;
  }

  /** Compra e assimila o livro: as técnicas entram com maestria 0. */
  comprarLivro(livro: DadosLivro): Resultado {
    const impedimento = this.impedimentoLivro(livro);
    if (impedimento) return falha(impedimento);
    this.pontos -= livro.preco;
    this.livros.push(livro.id);
    for (const t of livro.tecnicas) this.aprender(t);
    return sucesso;
  }

  // ---------- Necessidades ----------

  alterarNecessidade(n: Necessidade, delta: number): void {
    this.necessidades[n] = Math.max(0, Math.min(100, Math.round((this.necessidades[n] + delta) * 10) / 10));
  }

  // ---------- Bestiário ----------

  registrarObservacao(criaturaId: string, analisada: boolean): { nova: boolean; novaAnalise: boolean } {
    const r = (this.bestiario[criaturaId] ??= { observada: false, analisada: false, derrotadas: 0 });
    const nova = !r.observada;
    const novaAnalise = analisada && !r.analisada;
    r.observada = true;
    if (analisada) r.analisada = true;
    return { nova, novaAnalise };
  }

  registrarDerrota(criaturaId: string): void {
    const r = (this.bestiario[criaturaId] ??= { observada: false, analisada: false, derrotadas: 0 });
    r.observada = true;
    r.derrotadas++;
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
    if (efeito.saciar) this.alterarNecessidade('fome', efeito.saciar);
    if (efeito.hidratar) this.alterarNecessidade('sede', efeito.hidratar);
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
      racaId: this.racaId,
      afinidades: { ...this.afinidades },
      habilidadeEspecial: { ...this.habilidadeEspecial },
      localAtualId: this.localAtualId,
      xp: this.xp,
      pontos: this.pontos,
      despertares: this.despertares,
      estimulos: { ...this.estimulos },
      tecnicas: { ...this.tecnicas },
      livros: [...this.livros],
      necessidades: { ...this.necessidades },
      bestiario: structuredClone(this.bestiario),
      lesionado: this.lesionado,
      inventario: this.inventario.toJSON(),
      equipados,
    };
  }

  static fromJSON(dados: DadosPersonagemSalvos, itens: Registro<Item>): Personagem {
    const { vidaAtual, manaAtual, inventario, equipados, ...resto } = dados;
    const p = new Personagem({ ...resto, vidaAtual, manaAtual });
    p.inventario = Inventario.fromJSON(inventario, itens);
    for (const [slot, itemId] of Object.entries(equipados)) {
      const item = itens.exigir(itemId!);
      if (!(item instanceof Equipamento) || item.slot !== slot) {
        throw new Error(`Equipamento inválido no slot ${slot}: ${itemId}`);
      }
      p.equipados[item.slot] = item;
    }
    // Vida/mana aplicadas depois dos bônus, para respeitar o máximo correto.
    const status = p.statusFinais();
    p._vida = Math.min(vidaAtual, status.vidaMax);
    p._mana = Math.min(manaAtual, status.manaMax);
    return p;
  }
}

