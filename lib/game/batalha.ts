import type { Catalogo } from './catalogo';
import { calcularAtaque, chanceDeFuga } from './combate';
import type { Inimigo, Recompensa } from './inimigo';
import type { Personagem } from './personagem';
import { chance, rngPadrao, type Rng } from './rng';

export type EstadoBatalha = 'em_andamento' | 'vitoria' | 'derrota' | 'fuga';

export type AcaoJogador =
  | { tipo: 'atacar'; alvoId: string }
  | { tipo: 'usarItem'; itemId: string }
  | { tipo: 'fugir' };

/** Tudo que acontece vira um evento. A UI só precisa ler o log para narrar a luta. */
export type EventoBatalha =
  | { tipo: 'ataque'; atacanteId: string; alvoId: string; dano: number; critico: boolean; esquivou: boolean }
  | { tipo: 'itemUsado'; usuarioId: string; itemId: string; vidaCurada: number; manaRestaurada: number }
  | { tipo: 'fuga'; entidadeId: string; sucesso: boolean }
  | { tipo: 'derrotado'; entidadeId: string }
  | { tipo: 'fim'; estado: Exclude<EstadoBatalha, 'em_andamento'>; recompensa?: RecompensaBatalha };

export interface RecompensaBatalha extends Recompensa {
  niveisGanhos: number;
  /** Itens que não couberam no inventário. */
  itensPerdidos: { itemId: string; quantidade: number }[];
}

/**
 * Combate por turnos: o personagem age, depois cada inimigo vivo age.
 * Ordem por iniciativa, habilidades e aliados podem entrar aqui depois sem mudar a interface pública.
 */
export class Batalha {
  readonly personagem: Personagem;
  readonly inimigos: readonly Inimigo[];
  private _estado: EstadoBatalha = 'em_andamento';
  private _turno = 1;
  private readonly fugiram = new Set<string>();
  private readonly _log: EventoBatalha[] = [];

  constructor(
    personagem: Personagem,
    inimigos: Inimigo[],
    private readonly catalogo: Catalogo,
    private readonly rng: Rng = rngPadrao,
  ) {
    if (inimigos.length === 0) throw new Error('Batalha precisa de pelo menos um inimigo.');
    if (!personagem.estaVivo()) throw new Error('Personagem derrotado não pode iniciar batalha.');
    this.personagem = personagem;
    this.inimigos = inimigos;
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

  /** Inimigos que ainda estão lutando. */
  inimigosAtivos(): Inimigo[] {
    return this.inimigos.filter((i) => i.estaVivo() && !this.fugiram.has(i.id));
  }

  /** Executa um turno completo e retorna os eventos dele. Lança erro se a ação for inválida. */
  executarTurno(acao: AcaoJogador): EventoBatalha[] {
    if (this._estado !== 'em_andamento') throw new Error('A batalha já terminou.');
    const eventos: EventoBatalha[] = [];

    this.acaoDoJogador(acao, eventos);
    this.verificarFim(eventos);

    if (this._estado === 'em_andamento') {
      for (const inimigo of this.inimigosAtivos()) {
        this.acaoDoInimigo(inimigo, eventos);
        if (!this.personagem.estaVivo()) break;
      }
      this.verificarFim(eventos);
    }

    this._turno++;
    this._log.push(...eventos);
    return eventos;
  }

  private acaoDoJogador(acao: AcaoJogador, eventos: EventoBatalha[]): void {
    const p = this.personagem;
    switch (acao.tipo) {
      case 'atacar': {
        const alvo = this.inimigosAtivos().find((i) => i.id === acao.alvoId);
        if (!alvo) throw new Error(`Alvo inválido: ${acao.alvoId}`);
        this.atacar(p, alvo, eventos);
        return;
      }
      case 'usarItem': {
        const r = p.usarItem(acao.itemId);
        if (!r.ok) throw new Error(r.motivo);
        eventos.push({ tipo: 'itemUsado', usuarioId: p.id, itemId: acao.itemId, ...r.efeito! });
        return;
      }
      case 'fugir': {
        const maisRapido = this.inimigosAtivos().reduce((a, b) =>
          b.statusFinais().destreza > a.statusFinais().destreza ? b : a,
        );
        const conseguiu = chance(this.rng, chanceDeFuga(p, maisRapido));
        eventos.push({ tipo: 'fuga', entidadeId: p.id, sucesso: conseguiu });
        if (conseguiu) this.encerrar('fuga', eventos);
        return;
      }
    }
  }

  private acaoDoInimigo(inimigo: Inimigo, eventos: EventoBatalha[]): void {
    const acao = inimigo.escolherAcao(this.rng);
    if (acao.tipo === 'fugir') {
      const conseguiu = chance(this.rng, chanceDeFuga(inimigo, this.personagem));
      eventos.push({ tipo: 'fuga', entidadeId: inimigo.id, sucesso: conseguiu });
      if (conseguiu) this.fugiram.add(inimigo.id);
      return;
    }
    this.atacar(inimigo, this.personagem, eventos);
  }

  private atacar(atacante: Personagem | Inimigo, alvo: Personagem | Inimigo, eventos: EventoBatalha[]): void {
    const r = calcularAtaque(atacante, alvo, this.rng);
    const dano = alvo.receberDano(r.dano);
    eventos.push({ tipo: 'ataque', atacanteId: atacante.id, alvoId: alvo.id, dano, critico: r.critico, esquivou: r.esquivou });
    if (!alvo.estaVivo()) eventos.push({ tipo: 'derrotado', entidadeId: alvo.id });
  }

  private verificarFim(eventos: EventoBatalha[]): void {
    if (this._estado !== 'em_andamento') return;
    if (!this.personagem.estaVivo()) this.encerrar('derrota', eventos);
    else if (this.inimigosAtivos().length === 0) this.encerrar('vitoria', eventos);
  }

  private encerrar(estado: Exclude<EstadoBatalha, 'em_andamento'>, eventos: EventoBatalha[]): void {
    this._estado = estado;
    eventos.push(estado === 'vitoria' ? { tipo: 'fim', estado, recompensa: this.entregarRecompensa() } : { tipo: 'fim', estado });
  }

  /** Soma as recompensas dos inimigos derrotados (quem fugiu não dá nada) e entrega ao personagem. */
  private entregarRecompensa(): RecompensaBatalha {
    const total: RecompensaBatalha = { xp: 0, ouro: 0, itens: [], niveisGanhos: 0, itensPerdidos: [] };
    for (const inimigo of this.inimigos) {
      if (inimigo.estaVivo()) continue;
      const r = inimigo.gerarRecompensa(this.rng);
      total.xp += r.xp;
      total.ouro += r.ouro;
      total.itens.push(...r.itens);
    }
    const p = this.personagem;
    p.adicionarOuro(total.ouro);
    total.niveisGanhos = p.ganharXp(total.xp);
    for (const drop of total.itens) {
      if (!p.inventario.adicionar(this.catalogo.itens.exigir(drop.itemId), drop.quantidade)) {
        total.itensPerdidos.push(drop);
      }
    }
    return total;
  }
}
