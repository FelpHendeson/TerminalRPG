import type { AtributoBase } from './atributos';
import type { Catalogo } from './catalogo';
import { calcularAtaque, chanceDeFuga } from './combate';
import type { Criatura } from './criatura';
import { calcularDanoMagico, planejarConjuracao, potenciaEfetiva } from './magia';
import { CUSTO_FORMA, modificadoresForma, type Forma } from './racas';
import { CUSTO_LIBERACAO, CUSTO_UNIAO, duracaoUniao, modificadoresLiberacao, modificadoresUniao } from './alma';
import { fatorNivelCompanheiro, podeLutar, registrarVitoriaCompanheiro } from './contratos';
import { Criatura as CriaturaClasse } from './criatura';
import { TECNICA_TRANSFORMACAO } from './personagem';
import { dividirRecompensa, valorBasePontos } from './perigo';
import type { Personagem } from './personagem';
import { chance, rngPadrao, type Rng } from './rng';

/** dispersou: todas as criaturas fugiram sem nenhuma ser derrotada. */
export type EstadoBatalha = 'em_andamento' | 'vitoria' | 'derrota' | 'fuga' | 'dispersou';

export type AcaoJogador =
  | { tipo: 'atacar'; alvoId: string }
  | { tipo: 'conjurar'; magiaId: string; alvoId: string }
  | { tipo: 'observar'; alvoId: string }
  | { tipo: 'defender' }
  | { tipo: 'habilidade' }
  | { tipo: 'usarItem'; itemId: string }
  /** Manifesta uma forma racial (ou volta ao normal com forma null). */
  | { tipo: 'transformar'; forma: Forma | null }
  /** Libera a Arma da Alma (ou a suprime de volta ao estado selado). */
  | { tipo: 'liberar' }
  /** Modo União com o espírito da arma. */
  | { tipo: 'uniao' }
  | { tipo: 'fugir' };

/** Tudo que acontece vira um evento. A UI só precisa ler o log para narrar a luta. */
export type EventoBatalha =
  | { tipo: 'ataque'; atacanteId: string; alvoId: string; dano: number; critico: boolean; esquivou: boolean; imaterial?: boolean }
  | {
      tipo: 'magia';
      conjuradorId: string;
      alvoId: string;
      magiaId: string;
      dano: number;
      custo: number;
      vidaPaga: number;
      descontrole: boolean;
      sobrecarga: number;
      /** Efeitos de suporte: ataque somado (revestimento) ou escudo criado (barreira). */
      revestimento?: number;
      barreira?: number;
      golpes?: number;
    }
  | { tipo: 'transformacao'; entidadeId: string; forma: Forma | null; forcada?: boolean }
  | { tipo: 'barreiraAbsorveu'; entidadeId: string; absorvido: number }
  | { tipo: 'liberacao'; ativa: boolean; nivel: number; forcada?: boolean }
  | { tipo: 'uniao'; ativa: boolean; forcada?: boolean }
  | { tipo: 'companheiro'; alvoId: string; dano: number; critico: boolean; esquivou: boolean; semEfeito?: boolean }
  | { tipo: 'companheiroSubiu'; nivel: number }
  | { tipo: 'observacao'; alvoId: string; analisada: boolean; xp: number }
  | { tipo: 'defesa'; entidadeId: string }
  | { tipo: 'habilidade'; entidadeId: string; habilidadeId: string; bonusAtaque: number }
  | { tipo: 'itemUsado'; usuarioId: string; itemId: string; vidaCurada: number; manaRestaurada: number }
  | { tipo: 'fuga'; entidadeId: string; sucesso: boolean }
  | { tipo: 'atributoSubiu'; atributo: AtributoBase; quantidade: number }
  | { tipo: 'esgotamento'; entidadeId: string }
  | { tipo: 'derrotado'; entidadeId: string }
  | { tipo: 'fim'; estado: Exclude<EstadoBatalha, 'em_andamento'>; recompensa?: RecompensaBatalha };

export interface RecompensaBatalha {
  xp: number;
  pontos: number;
  partes: { itemId: string; quantidade: number }[];
  niveisGanhos: number;
  /** Partes que não couberam no inventário. */
  partesPerdidas: { itemId: string; quantidade: number }[];
  /** Ids dos modelos das criaturas derrotadas. */
  derrotadas: string[];
  /** Novo nível do companheiro, se subiu. */
  companheiroSubiu?: number;
}

export const XP_OBSERVACAO = 4;
export const BONUS_PONTO_FRACO = 0.15;
export const BONUS_INSTINTO = 0.1;

/**
 * Combate por turnos: o personagem age, depois cada criatura ativa age.
 * Lutar é uma das opções: observar, defender e fugir também são jogadas válidas.
 */
export class Batalha {
  readonly personagem: Personagem;
  readonly criaturas: readonly Criatura[];
  private _estado: EstadoBatalha = 'em_andamento';
  private _turno = 1;
  private readonly fugiram = new Set<string>();
  private readonly observadas = new Set<string>();
  private defendendo = false;
  private armaConjurada = false;
  private revestido = false;
  private _forma: Forma | null = null;
  private escudo = 0;
  private _liberada = false;
  private _uniaoTurnos = 0;
  private companheiroEntidade: CriaturaClasse | null = null;
  private readonly _log: EventoBatalha[] = [];

  constructor(
    personagem: Personagem,
    criaturas: Criatura[],
    private readonly catalogo: Catalogo,
    private readonly rng: Rng = rngPadrao,
  ) {
    if (criaturas.length === 0) throw new Error('Batalha precisa de pelo menos uma criatura.');
    if (!personagem.estaVivo()) throw new Error('Personagem derrotado não pode iniciar batalha.');
    this.personagem = personagem;
    this.criaturas = criaturas;
    const comp = personagem.companheiro;
    if (comp && podeLutar(comp)) {
      const def = catalogo.criaturas.obter(comp.criaturaId);
      if (def) {
        const f = fatorNivelCompanheiro(comp.nivel);
        const atributos = Object.fromEntries(Object.entries(def.atributos).map(([k, v]) => [k, Math.round((v ?? 0) * f)]));
        this.companheiroEntidade = new CriaturaClasse({ ...def, atributos, nivel: def.nivel + comp.nivel - 1 }, 'companheiro');
      }
    }
  }

  get estado(): EstadoBatalha {
    return this._estado;
  }

  get turno(): number {
    return this._turno;
  }

  get log(): readonly EventoBatalha[] {
    return this._log;
  }

  get temCompanheiro(): boolean {
    return this.companheiroEntidade !== null;
  }

  get comArmaConjurada(): boolean {
    return this.armaConjurada;
  }

  get forma(): Forma | null {
    return this._forma;
  }

  get liberada(): boolean {
    return this._liberada;
  }

  get emUniao(): boolean {
    return this._uniaoTurnos > 0;
  }

  get turnosUniao(): number {
    return this._uniaoTurnos;
  }

  get escudoAtual(): number {
    return this.escudo;
  }

  foiObservada(criaturaId: string): boolean {
    return this.observadas.has(criaturaId);
  }

  /** Criaturas que ainda estão na luta. */
  criaturasAtivas(): Criatura[] {
    return this.criaturas.filter((c) => c.estaVivo() && !this.fugiram.has(c.id));
  }

  /** Executa um turno completo e retorna os eventos dele. Lança erro se a ação for inválida. */
  executarTurno(acao: AcaoJogador): EventoBatalha[] {
    if (this._estado !== 'em_andamento') throw new Error('A batalha já terminou.');
    const eventos: EventoBatalha[] = [];
    this.defendendo = false;

    this.acaoDoJogador(acao, eventos);
    this.verificarFim(eventos);
    if (this._estado === 'em_andamento' && acao.tipo !== 'fugir') this.acaoDoCompanheiro(eventos);
    this.verificarFim(eventos);

    if (this._estado === 'em_andamento') {
      for (const c of this.criaturasAtivas()) {
        this.acaoDaCriatura(c, eventos);
        if (!this.personagem.estaVivo()) break;
      }
      this.verificarFim(eventos);
    }

    if (this._estado === 'em_andamento') this.recuperarMana(eventos);
    this._turno++;
    this._log.push(...eventos);
    return eventos;
  }

  private alvo(id: string): Criatura {
    const alvo = this.criaturasAtivas().find((c) => c.id === id);
    if (!alvo) throw new Error(`Alvo inválido: ${id}`);
    return alvo;
  }

  private estimular(atributo: AtributoBase, quantidade: number, eventos: EventoBatalha[]): void {
    const responsivo = this._liberada && this.personagem.temHabilidade('corpo_adaptavel') ? 2 : 1;
    const subiu = this.personagem.registrarEstimulo(atributo, quantidade * responsivo);
    if (subiu > 0) eventos.push({ tipo: 'atributoSubiu', atributo, quantidade: subiu });
  }

  private acaoDoJogador(acao: AcaoJogador, eventos: EventoBatalha[]): void {
    const p = this.personagem;
    switch (acao.tipo) {
      case 'atacar': {
        const alvo = this.alvo(acao.alvoId);
        this.ataqueDoJogador(alvo, eventos);
        this.estimular('forca', 1, eventos);
        return;
      }
      case 'conjurar': {
        this.conjurar(acao.magiaId, this.alvo(acao.alvoId), eventos);
        return;
      }
      case 'observar': {
        const alvo = this.alvo(acao.alvoId);
        const analisa = p.temHabilidade('analise') || p.conhece('identificacao');
        const r = p.registrarObservacao(alvo.modeloId, analisa);
        this.observadas.add(alvo.id);
        let xp = 0;
        if (r.nova || r.novaAnalise) {
          xp = XP_OBSERVACAO * (p.temHabilidade('analise') ? 2 : 1);
          p.ganharXp(xp);
        }
        if (p.temHabilidade('analise')) p.praticarHabilidadeEspecial();
        if (p.conhece('identificacao')) p.praticar('identificacao');
        eventos.push({ tipo: 'observacao', alvoId: alvo.id, analisada: analisa, xp });
        return;
      }
      case 'defender': {
        this.defendendo = true;
        if (p.conhece('guarda')) p.praticar('guarda');
        eventos.push({ tipo: 'defesa', entidadeId: p.id });
        return;
      }
      case 'habilidade': {
        const h = p.dadosHabilidadeEspecial;
        if (!h.ativa) throw new Error('Sua Habilidade Especial não é usada como ação.');
        if (this.armaConjurada) throw new Error('A arma de mana já está conjurada.');
        if (!p.gastarMana(h.custoMana ?? 0)) throw new Error('Mana insuficiente.');
        const forja = this._liberada ? 2 : 1;
        const bonus = Math.round((4 + this.nivelHabilidade() * 2 + p.habilidadeEspecial.maestria / 10) * forja);
        p.adicionarEfeito({ alvo: 'ataque', tipo: 'plano', valor: bonus, fonte: 'habilidade:armado' });
        this.armaConjurada = true;
        p.praticarHabilidadeEspecial(2);
        eventos.push({ tipo: 'habilidade', entidadeId: p.id, habilidadeId: h.id, bonusAtaque: bonus });
        if (p.esgotado) eventos.push({ tipo: 'esgotamento', entidadeId: p.id });
        return;
      }
      case 'usarItem': {
        const r = p.usarItem(acao.itemId);
        if (!r.ok) throw new Error(r.motivo);
        eventos.push({ tipo: 'itemUsado', usuarioId: p.id, itemId: acao.itemId, vidaCurada: r.efeito!.vidaCurada, manaRestaurada: r.efeito!.manaRestaurada });
        return;
      }
      case 'transformar': {
        if (acao.forma === this._forma) throw new Error('Você já está nessa forma.');
        if (acao.forma && !p.formasDisponiveis().includes(acao.forma)) throw new Error('Essa forma ainda não está ao seu alcance.');
        if (acao.forma && p.manaAtual < CUSTO_FORMA[acao.forma]) throw new Error('Mana insuficiente para sustentar a forma.');
        this.aplicarForma(acao.forma);
        if (acao.forma) p.praticar(TECNICA_TRANSFORMACAO, 1.5);
        eventos.push({ tipo: 'transformacao', entidadeId: p.id, forma: acao.forma });
        return;
      }
      case 'liberar': {
        const a = p.armaDaAlma;
        if (!a || !p.armaEmpunhada) throw new Error('Você precisa empunhar a Arma da Alma.');
        if (this._liberada) {
          this.definirLiberacao(false);
          eventos.push({ tipo: 'liberacao', ativa: false, nivel: a.liberacao });
          return;
        }
        if (a.liberacao === 0) throw new Error('A arma ainda está selada. O espírito precisa revelar o nome.');
        if (p.manaAtual < CUSTO_LIBERACAO[a.liberacao]) throw new Error('Mana insuficiente para sustentar a liberação.');
        this.definirLiberacao(true);
        p.praticarArma(1.5);
        eventos.push({ tipo: 'liberacao', ativa: true, nivel: a.liberacao });
        return;
      }
      case 'uniao': {
        const a = p.armaDaAlma;
        if (!a || !a.uniaoDespertada) throw new Error('O Modo União ainda não está ao seu alcance.');
        if (this._uniaoTurnos > 0) throw new Error('A União já está ativa.');
        if (p.manaAtual < CUSTO_UNIAO * 2) throw new Error('Mana insuficiente para a União.');
        this._uniaoTurnos = duracaoUniao(a.vinculo);
        for (const m of modificadoresUniao(a.vinculo)) p.adicionarEfeito(m);
        p.praticarArma(2);
        eventos.push({ tipo: 'uniao', ativa: true });
        return;
      }
      case 'fugir': {
        const ativas = this.criaturasAtivas();
        const ninguemPersegue = ativas.every((c) => c.comportamento === 'presa' || c.comportamento === 'passiva');
        const maisRapida = ativas.reduce((a, b) => (b.statusFinais().destreza > a.statusFinais().destreza ? b : a));
        const conseguiu = ninguemPersegue || chance(this.rng, chanceDeFuga(p, maisRapida));
        eventos.push({ tipo: 'fuga', entidadeId: p.id, sucesso: conseguiu });
        this.estimular('destreza', 1, eventos);
        if (conseguiu) this.encerrar('fuga', eventos);
        return;
      }
    }
  }

  private nivelHabilidade(): number {
    return this.personagem.nivelHabilidadeEfetivo(this._forma !== null);
  }

  private definirLiberacao(ativa: boolean): void {
    const p = this.personagem;
    p.limparEfeitos('liberacao');
    this._liberada = ativa;
    if (ativa && p.armaDaAlma) {
      for (const m of modificadoresLiberacao(p.armaDaAlma.liberacao, p.armaDaAlma.maestria, p.habilidadeEspecial.id)) p.adicionarEfeito(m);
    }
  }

  private encerrarUniao(): void {
    this.personagem.limparEfeitos('uniao');
    this._uniaoTurnos = 0;
  }

  private acaoDoCompanheiro(eventos: EventoBatalha[]): void {
    const c = this.companheiroEntidade;
    const alvo = this.criaturasAtivas()[0];
    if (!c || !alvo) return;
    if (alvo.definicao.imaterial && !c.definicao.imaterial) {
      eventos.push({ tipo: 'companheiro', alvoId: alvo.id, dano: 0, critico: false, esquivou: false, semEfeito: true });
      return;
    }
    const r = calcularAtaque(c, alvo, this.rng);
    const dano = alvo.receberDano(r.dano);
    eventos.push({ tipo: 'companheiro', alvoId: alvo.id, dano, critico: r.critico, esquivou: r.esquivou });
    if (!alvo.estaVivo()) eventos.push({ tipo: 'derrotado', entidadeId: alvo.id });
  }

  private aplicarForma(forma: Forma | null): void {
    const p = this.personagem;
    if (this._forma) p.limparEfeitos(`forma:${this._forma}`);
    this._forma = forma;
    if (forma) for (const m of modificadoresForma(p.raca, forma)) p.adicionarEfeito(m);
  }

  private ataqueDoJogador(alvo: Criatura, eventos: EventoBatalha[]): void {
    const p = this.personagem;
    const observada = this.observadas.has(alvo.id);
    // Golpes físicos não ferem seres imateriais; a arma de mana do Armado, sim.
    const leitura = this._liberada && p.temHabilidade('analise');
    if (alvo.definicao.imaterial && !this.armaConjurada && !this.revestido && !leitura && !this.emUniao) {
      eventos.push({ tipo: 'ataque', atacanteId: p.id, alvoId: alvo.id, dano: 0, critico: false, esquivou: false, imaterial: true });
      return;
    }
    const bonusCritico = observada && p.temPassiva('instinto_predatorio') ? BONUS_INSTINTO : 0;
    const multiplicadorDano =
      observada && p.temHabilidade('analise') ? 1 + BONUS_PONTO_FRACO * (leitura ? 2 : 1) + (this.nivelHabilidade() - 1) * 0.05 : 1;
    const r = calcularAtaque(p, alvo, this.rng, { bonusCritico, multiplicadorDano });
    const dano = alvo.receberDano(r.dano);
    if (p.conhece('golpe_preciso')) p.praticar('golpe_preciso', 0.5);
    if (p.armaDaAlma && p.armaEmpunhada) p.praticarArma(0.5);
    eventos.push({ tipo: 'ataque', atacanteId: p.id, alvoId: alvo.id, dano, critico: r.critico, esquivou: r.esquivou });
    if (!alvo.estaVivo()) eventos.push({ tipo: 'derrotado', entidadeId: alvo.id });
  }

  private conjurar(magiaId: string, alvo: Criatura, eventos: EventoBatalha[]): void {
    const p = this.personagem;
    if (!p.conhece(magiaId)) throw new Error('Você não conhece essa magia.');
    const magia = this.catalogo.magias.exigir(magiaId);
    const conjurador = p.conjurador(magiaId);
    const plano = planejarConjuracao(conjurador, magia);

    let vidaPaga = 0;
    const falta = Math.max(0, plano.custo - p.manaAtual);
    if (falta > 0) {
      // Hemomancia Natural: o vampiro completa a mana que falta com o próprio sangue.
      if (!p.temPassiva('hemomancia') || p.vidaAtual <= falta * 2) throw new Error('Mana insuficiente.');
      vidaPaga = p.receberDano(falta * 2);
    }
    p.gastarMana(plano.custo - falta);
    const sobrecarga = plano.danoSobrecarga > 0 ? p.receberDano(plano.danoSobrecarga) : 0;
    const descontrole = chance(this.rng, plano.chanceDescontrole);

    let dano = 0;
    let revestimento: number | undefined;
    let barreira: number | undefined;
    let golpes: number | undefined;
    if (!descontrole) {
      switch (magia.efeito ?? 'dano') {
        case 'dano':
          dano = alvo.receberDano(calcularDanoMagico(conjurador, magia, alvo.statusFinais().defesa, this.rng));
          break;
        case 'rajada': {
          golpes = magia.golpes ?? 3;
          for (let i = 0; i < golpes && alvo.estaVivo(); i++) {
            dano += alvo.receberDano(calcularDanoMagico(conjurador, magia, alvo.statusFinais().defesa, this.rng));
          }
          break;
        }
        case 'revestimento': {
          revestimento = Math.max(1, Math.round(potenciaEfetiva(conjurador, magia) * 0.4));
          p.limparEfeitos('magia:revestimento');
          p.adicionarEfeito({ alvo: 'ataque', tipo: 'plano', valor: revestimento, fonte: 'magia:revestimento' });
          // Revestir o corpo de mana também atinge seres imateriais.
          this.revestido = true;
          break;
        }
        case 'barreira':
          barreira = Math.max(1, Math.round(potenciaEfetiva(conjurador, magia) * 1.2));
          this.escudo = Math.max(this.escudo, barreira);
          break;
      }
    }
    p.praticar(magiaId, descontrole ? 0.5 : 1);
    p.registrarUsoElemento(magia, descontrole ? 0.5 : 1);
    eventos.push({ tipo: 'magia', conjuradorId: p.id, alvoId: alvo.id, magiaId, dano, custo: plano.custo, vidaPaga, descontrole, sobrecarga, revestimento, barreira, golpes });
    this.estimular('inteligencia', 1.5, eventos);
    if (p.esgotado) eventos.push({ tipo: 'esgotamento', entidadeId: p.id });
    if (!alvo.estaVivo()) eventos.push({ tipo: 'derrotado', entidadeId: alvo.id });
    if (!p.estaVivo()) eventos.push({ tipo: 'derrotado', entidadeId: p.id });
  }

  private acaoDaCriatura(c: Criatura, eventos: EventoBatalha[]): void {
    const acao = c.escolherAcao(this.rng);
    if (acao.tipo === 'fugir') {
      const conseguiu = chance(this.rng, chanceDeFuga(c, this.personagem));
      eventos.push({ tipo: 'fuga', entidadeId: c.id, sucesso: conseguiu });
      if (conseguiu) this.fugiram.add(c.id);
      return;
    }
    const p = this.personagem;
    const r = calcularAtaque(c, p, this.rng);
    let bruto = this.defendendo ? Math.ceil(r.dano * (p.conhece('guarda') ? 0.35 : 0.5)) : r.dano;
    if (this.escudo > 0 && bruto > 0) {
      const absorvido = Math.min(this.escudo, bruto);
      this.escudo -= absorvido;
      bruto -= absorvido;
      eventos.push({ tipo: 'barreiraAbsorveu', entidadeId: p.id, absorvido });
    }
    const dano = p.receberDano(bruto);
    eventos.push({ tipo: 'ataque', atacanteId: c.id, alvoId: p.id, dano, critico: r.critico, esquivou: r.esquivou });
    if (r.esquivou) this.estimular('destreza', 1.5, eventos);
    else this.estimular('vitalidade', this.defendendo ? 1.5 : 1, eventos);
    if (!p.estaVivo()) eventos.push({ tipo: 'derrotado', entidadeId: p.id });
  }

  private recuperarMana(eventos: EventoBatalha[]): void {
    const p = this.personagem;
    if (this._forma) {
      // Sustentar a forma custa mana a cada turno; sem mana, o corpo volta ao normal.
      if (!p.gastarMana(CUSTO_FORMA[this._forma])) {
        this.aplicarForma(null);
        eventos.push({ tipo: 'transformacao', entidadeId: p.id, forma: null, forcada: true });
      } else p.praticar(TECNICA_TRANSFORMACAO, 0.3);
    }
    if (this._liberada && p.armaDaAlma) {
      const custo = CUSTO_LIBERACAO[p.armaDaAlma.liberacao as 1 | 2];
      if (!p.gastarMana(custo)) {
        this.definirLiberacao(false);
        eventos.push({ tipo: 'liberacao', ativa: false, nivel: p.armaDaAlma.liberacao, forcada: true });
      } else p.praticarArma(0.3);
    }
    if (this._uniaoTurnos > 0) {
      this._uniaoTurnos--;
      if (this._uniaoTurnos === 0 || !p.gastarMana(CUSTO_UNIAO)) {
        this.encerrarUniao();
        eventos.push({ tipo: 'uniao', ativa: false, forcada: true });
      }
    }
    const base = p.statusFinais().recuperacaoMana;
    const ressonante = this._liberada && p.temHabilidade('folego_interior') ? 2 : 0;
    p.restaurarMana((p.temHabilidade('folego_interior') ? base * 2 : base) + ressonante);
  }

  private verificarFim(eventos: EventoBatalha[]): void {
    if (this._estado !== 'em_andamento') return;
    if (!this.personagem.estaVivo()) this.encerrar('derrota', eventos);
    else if (this.criaturasAtivas().length === 0) {
      this.encerrar(this.criaturas.some((c) => !c.estaVivo()) ? 'vitoria' : 'dispersou', eventos);
    }
  }

  private encerrar(estado: Exclude<EstadoBatalha, 'em_andamento'>, eventos: EventoBatalha[]): void {
    this._estado = estado;
    this.personagem.limparEfeitos();
    this.armaConjurada = false;
    this._forma = null;
    this.escudo = 0;
    this.revestido = false;
    this._liberada = false;
    this._uniaoTurnos = 0;
    eventos.push(estado === 'vitoria' ? { tipo: 'fim', estado, recompensa: this.entregarRecompensa() } : { tipo: 'fim', estado });
  }

  /**
   * Recompensa das criaturas derrotadas (quem fugiu não dá nada): XP, o valor-base universal
   * em pontos pela classe de perigo, e as partes que o personagem sabe aproveitar.
   */
  private entregarRecompensa(): RecompensaBatalha {
    const p = this.personagem;
    const total: RecompensaBatalha = { xp: 0, pontos: 0, partes: [], niveisGanhos: 0, partesPerdidas: [], derrotadas: [] };
    for (const c of this.criaturas) {
      if (c.estaVivo()) continue;
      total.derrotadas.push(c.modeloId);
      total.xp += c.definicao.xp;
      total.pontos += dividirRecompensa(valorBasePontos(c.perigo), 1);
      total.partes.push(...c.extrairPartes(this.rng, (t) => p.conhece(t)));
      p.registrarDerrota(c.modeloId);
    }
    if (p.conhece('caca') && total.partes.length > 0) p.praticar('caca');
    if (this.companheiroEntidade && p.companheiro && total.derrotadas.length > 0 && registrarVitoriaCompanheiro(p.companheiro)) {
      total.companheiroSubiu = p.companheiro.nivel;
    }
    p.ganharPontos(total.pontos);
    total.niveisGanhos = p.ganharXp(total.xp);
    for (const parte of total.partes) {
      if (!p.inventario.adicionar(this.catalogo.itens.exigir(parte.itemId), parte.quantidade)) total.partesPerdidas.push(parte);
    }
    return total;
  }
}
