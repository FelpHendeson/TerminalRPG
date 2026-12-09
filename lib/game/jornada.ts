import type { AtributoBase } from './atributos';
import { Batalha, XP_OBSERVACAO, type AcaoJogador, type EventoBatalha } from './batalha';
import type { Catalogo } from './catalogo';
import { Criatura, type DadosCriatura } from './criatura';
import type { Mundo } from './local';
import { NOMES_ELEMENTO } from './afinidade';
import {
  ACO_DE_ALMA, ACO_NECESSARIO, ajustarVinculo, formaVerdadeira, HABILIDADE_DA_ARMA, NOMES_FORMA_ARMA, novaArmaDaAlma, obterCena,
  prontaLiberacaoSuperior, prontaPrimeiraLiberacao, proximaCena, uniaoPossivel, type CenaInterior,
} from './alma';
import { CUSTO_MANA_CONTRATO_ESPIRITUAL, novoCompanheiro, TECNICA_VINCULOS } from './contratos';
import { planejarConjuracao } from './magia';
import { chanceExtraOficio, type DadosReceita } from './oficios';
import { indicePerigo } from './perigo';
import { Personagem, TECNICA_TRANSFORMACAO, type DadosPersonagemSalvos } from './personagem';
import { CUSTO_FORMA, NOMES_FORMA, nomeVariante } from './racas';
import { ATRIBUTOS_BASE } from './atributos';
import { falha, sucesso, type Resultado } from './resultado';
import { chance, rngPadrao, type Rng } from './rng';

/**
 * Jornada: a sessão de jogo de um transmigrador. Orquestra tempo, necessidades, exploração,
 * encontros, combate, descanso e treino sobre o Personagem e o Mundo.
 * Tempo, valores de XP e taxas são parâmetros de jogo, não regras da novel.
 */
export const XP = {
  explorar: 3,
  coletar: 2,
  abrigo: 15,
  diaSobrevivido: 20,
  livro: 5,
  treino: 2,
  fugaBemSucedida: 2,
  criar: 4,
  negociar: 10,
  evolucao: 60,
  forja: 40,
  cena: 6,
  contrato: 30,
  despertar: 0,
} as const;

/** Atenção acumulada a partir da qual uma Bênção Elemental pode (ou não) ser concedida. */
export const LIMIAR_ATENCAO_BENCAO = 40;
/** Reputação a partir da qual um grupo de emergentes deixa de tratar você como ameaça. */
export const REPUTACAO_AMIGAVEL = 3;

export const HORA_INICIAL = 14;
export const INICIO_NOITE = 19;
export const FIM_NOITE = 6;

export interface Tempo {
  dia: number;
  hora: number;
}

export type TipoMensagem = 'sistema' | 'info' | 'sucesso' | 'perigo';

export interface Mensagem {
  id: number;
  dia: number;
  hora: number;
  tipo: TipoMensagem;
  texto: string;
}

/**
 * Encontro fora de combate:
 * - aviso: territorial que avisa antes de atacar;
 * - percebido: predador notado antes da emboscada;
 * - avistado: presa ou criatura passiva.
 */
export type FaseEncontro = 'aviso' | 'percebido' | 'avistado';

export interface Encontro {
  criaturaId: string;
  fase: FaseEncontro;
}

/** Dicas do Guia de chegada (cânone): recomendações, não missões obrigatórias. */
export interface Guia {
  agua: boolean;
  abrigo: boolean;
  alimento: boolean;
  evitouConfronto: boolean;
  loja: boolean;
}

export interface JornadaSalva {
  versao: 1;
  personagem: DadosPersonagemSalvos;
  tempo: Tempo;
  populacoes: Record<string, Record<string, number>>;
  abrigos: string[];
  guia: Guia;
  diasSobrevividos: number;
  encontro: Encontro | null;
  log: Mensagem[];
  salvoEm: string;
  /** Cena do mundo interior aguardando resposta. */
  cenaPendente?: string | null;
}

const LIMITE_LOG = 80;

export class Jornada {
  readonly personagem: Personagem;
  tempo: Tempo;
  populacoes: Record<string, Record<string, number>>;
  abrigos: string[];
  guia: Guia;
  diasSobrevividos: number;
  encontro: Encontro | null = null;
  batalha: Batalha | null = null;
  cenaPendente: string | null = null;
  log: Mensagem[] = [];
  private proximoId = 1;

  constructor(
    personagem: Personagem,
    readonly mundo: Mundo,
    readonly catalogo: Catalogo,
    private readonly rng: Rng = rngPadrao,
    estado?: Omit<JornadaSalva, 'personagem' | 'versao' | 'salvoEm'>,
  ) {
    this.personagem = personagem;
    this.tempo = estado?.tempo ?? { dia: 1, hora: HORA_INICIAL };
    this.populacoes = estado?.populacoes ?? this.populacoesIniciais();
    this.abrigos = estado?.abrigos ?? [];
    this.guia = estado?.guia ?? { agua: false, abrigo: false, alimento: false, evitouConfronto: false, loja: false };
    this.diasSobrevividos = estado?.diasSobrevividos ?? 0;
    this.encontro = estado?.encontro ?? null;
    this.log = estado?.log ?? [];
    this.cenaPendente = estado?.cenaPendente ?? null;
    this.proximoId = this.log.reduce((m, l) => Math.max(m, l.id), 0) + 1;
  }

  /** Começa uma jornada nova com as mensagens fundadoras e o Guia de chegada. */
  static iniciar(personagem: Personagem, mundo: Mundo, catalogo: Catalogo, rng?: Rng): Jornada {
    const j = new Jornada(personagem, mundo, catalogo, rng);
    j.registrar('sistema', 'Seja bem-vindo, jogador. Você está em um novo mundo, Aurorus.');
    j.registrar('sistema', 'Calibração concluída. Reconstrução física e espiritual estabilizada. Interface individual disponibilizada.');
    j.registrar(
      'sistema',
      'Orientação inicial: sua localização apresenta riscos ambientais e biológicos. Localize uma fonte de água, encontre um abrigo antes do anoitecer, identifique fontes de alimento e evite confrontos desnecessários. Conhecimentos auxiliares estão disponíveis na Loja do Sistema.',
    );
    return j;
  }

  // ---------- Consultas ----------

  get local() {
    return this.mundo.exigir(this.personagem.localAtualId);
  }

  get noite(): boolean {
    return this.tempo.hora >= INICIO_NOITE || this.tempo.hora < FIM_NOITE;
  }

  get temAbrigoAqui(): boolean {
    return this.abrigos.includes(this.local.id);
  }

  /** Há uma situação que impede outras ações (encontro ou combate). */
  get ocupado(): boolean {
    return this.encontro !== null || this.cenaPendente !== null || (this.batalha !== null && this.batalha.estado === 'em_andamento');
  }

  get cena(): CenaInterior | null {
    return this.cenaPendente ? obterCena(this.cenaPendente) ?? null : null;
  }

  populacao(localId: string, criaturaId: string): number {
    return this.populacoes[localId]?.[criaturaId] ?? 0;
  }

  criaturaDoEncontro(): DadosCriatura | null {
    return this.encontro ? this.catalogo.criaturas.exigir(this.encontro.criaturaId) : null;
  }

  // ---------- Log ----------

  registrar(tipo: TipoMensagem, texto: string): void {
    this.log.push({ id: this.proximoId++, dia: this.tempo.dia, hora: this.tempo.hora, tipo, texto });
    if (this.log.length > LIMITE_LOG) this.log.splice(0, this.log.length - LIMITE_LOG);
  }

  private ganharXp(quantidade: number): void {
    const niveis = this.personagem.ganharXp(quantidade);
    if (niveis > 0) this.registrar('sucesso', `Nível ${this.personagem.nivel} alcançado.`);
    if (this.personagem.despertarPendente) {
      this.registrar('sistema', 'Marco atingido. O próximo nível exige concluir o Despertar.');
    }
    this.checarTitulos();
  }

  private checarTitulos(): void {
    for (const t of this.personagem.verificarTitulos()) this.registrar('sistema', `Título obtido: ${t.nome}. ${t.descricao}`);
  }

  private estimular(atributo: AtributoBase, quantidade: number): void {
    const subiu = this.personagem.registrarEstimulo(atributo, quantidade);
    if (subiu > 0) this.registrar('sucesso', `${NOME_ATRIBUTO[atributo]} aumentou para ${this.personagem.atributos()[atributo]}.`);
  }

  // ---------- Tempo e necessidades ----------

  /**
   * Avança o relógio hora a hora: necessidades caem (devagar durante o sono), privação fere,
   * populações se recuperam a cada novo dia.
   */
  passarTempo(horas: number, dormindo = false): void {
    const p = this.personagem;
    const sobrevivente = p.conhece('sobrevivencia_basica') ? 0.8 : 1;
    for (let i = 0; i < horas && p.estaVivo(); i++) {
      if (dormindo) {
        p.alterarNecessidade('sede', -1.5 * sobrevivente);
        p.alterarNecessidade('fome', -1 * sobrevivente);
      } else {
        p.alterarNecessidade('sede', -4 * sobrevivente);
        p.alterarNecessidade('fome', -2.5 * sobrevivente);
        p.alterarNecessidade('energia', -3);
      }
      const privacoes = (['fome', 'sede', 'energia'] as const).filter((n) => p.necessidades[n] <= 0).length;
      if (privacoes > 0) p.receberDano(Math.ceil(p.statusFinais().vidaMax * 0.02 * privacoes));

      this.tempo.hora++;
      if (this.tempo.hora >= 24) {
        this.tempo.hora = 0;
        this.tempo.dia++;
        this.novoDia();
      }
    }
    if (!p.estaVivo()) this.desmaiar('privação');
  }

  private novoDia(): void {
    for (const local of this.mundo.todos()) {
      for (const pop of local.populacoes) {
        const atual = this.populacao(local.id, pop.criaturaId);
        (this.populacoes[local.id] ??= {})[pop.criaturaId] = Math.min(pop.maximo, atual + pop.recuperacaoPorDia);
      }
    }
    this.diasSobrevividos++;
    this.personagem.contar('diasSobrevividos');
    const comp = this.personagem.companheiro;
    if (comp?.tipo === 'besta') {
      comp.saciedade = Math.max(0, comp.saciedade - 20);
      if (comp.saciedade === 0) this.registrar('perigo', 'Seu companheiro está faminto e não vai lutar até comer.');
    }
    this.talvezConcederBencao();
    if (this.personagem.conhece('sobrevivencia_basica')) this.personagem.praticar('sobrevivencia_basica');
    this.registrar('sucesso', `Dia ${this.tempo.dia}. Você sobreviveu a mais uma noite em Aurorus.`);
    this.ganharXp(XP.diaSobrevivido);
  }

  /**
   * Bênção Elemental (cânone): não se compra nem se reivindica. Exercitar o elemento primário acumula
   * uma atenção que o jogador não vê; a concessão é rara e discricionária, decidida a cada amanhecer.
   */
  private talvezConcederBencao(): void {
    const p = this.personagem;
    const e = p.afinidades.primaria;
    if (p.bencao || !e) return;
    const atencao = p.atencaoPrimordial[e] ?? 0;
    if (atencao < LIMIAR_ATENCAO_BENCAO) return;
    if (!chance(this.rng, Math.min(0.2, 0.03 + (atencao - LIMIAR_ATENCAO_BENCAO) / 1000))) return;
    p.receberBencao(e);
    this.registrar('info', 'Antes do amanhecer, por um instante, algo vasto e antigo parece voltar a atenção para você.');
    this.registrar(
      'sistema',
      `Bênção Elemental recebida: ${NOMES_ELEMENTO[e]}. Seu domínio sobre esse elemento passa a ser natural. Variante: ${nomeVariante(p.racaId, e)}.`,
    );
  }

  private populacoesIniciais(): Record<string, Record<string, number>> {
    const r: Record<string, Record<string, number>> = {};
    for (const local of this.mundo.todos()) {
      r[local.id] = {};
      for (const pop of local.populacoes) r[local.id][pop.criaturaId] = pop.maximo;
    }
    return r;
  }

  /** Derrota: o personagem desmaia, acorda horas depois ferido e com uma lesão. Pontos não se perdem. */
  private desmaiar(causa: 'combate' | 'privação'): void {
    const p = this.personagem;
    this.batalha = null;
    this.encontro = null;
    p.limparEfeitos();
    p.lesionado = true;
    p.reanimar(0.2);
    p.alterarNecessidade('energia', 30);
    p.alterarNecessidade('sede', Math.max(0, 25 - p.necessidades.sede));
    p.alterarNecessidade('fome', Math.max(0, 25 - p.necessidades.fome));
    this.tempo.hora += 6;
    if (this.tempo.hora >= 24) {
      this.tempo.hora -= 24;
      this.tempo.dia++;
      this.novoDia();
    }
    this.registrar(
      'perigo',
      causa === 'combate'
        ? 'Você perdeu a consciência. Acorda horas depois, ferido e com uma lesão. Descansar num abrigo vai tratá-la.'
        : 'O corpo cedeu à privação. Você acorda horas depois, fraco e com uma lesão. Água, comida e descanso são urgentes.',
    );
  }

  private exigirLivre(): Resultado {
    if (this.ocupado) return falha('Resolva a situação atual primeiro.');
    if (!this.personagem.estaVivo()) return falha('Você está inconsciente.');
    return sucesso;
  }

  // ---------- Exploração ----------

  explorar(): Resultado {
    const livre = this.exigirLivre();
    if (!livre.ok) return livre;
    this.passarTempo(2);
    if (!this.personagem.estaVivo()) return sucesso;
    this.estimular('vitalidade', 0.5);
    this.estimular('destreza', 0.5);
    if (this.tentarEncontro(1)) return sucesso;
    this.ganharXp(XP.explorar);
    if (chance(this.rng, 0.3)) {
      const achado = this.local.sortearColeta(this.rng, (t) => this.personagem.conhece(t));
      if (achado) {
        this.receberItem(achado, 1);
        return sucesso;
      }
    }
    this.registrar('info', `Você explora ${this.local.nome.toLowerCase()} com cuidado. Nada chama sua atenção por enquanto.`);
    return sucesso;
  }

  /** Sorteia um encontro no local atual. Retorna true se algo apareceu. */
  private tentarEncontro(fator: number): boolean {
    if (!chance(this.rng, fator)) return false;
    const id = this.local.sortearEncontro(this.rng, (c) => this.populacao(this.local.id, c), this.noite);
    if (!id) return false;
    const c = this.catalogo.criaturas.exigir(id);
    const conhecida = this.personagem.bestiario[id]?.observada;
    const nome = conhecida ? c.nome : 'uma criatura desconhecida';
    if (c.faccao && this.personagem.reputacaoCom(c.faccao) >= REPUTACAO_AMIGAVEL) {
      this.encontro = { criaturaId: id, fase: 'avistado' };
      this.registrar('info', `${c.nome} reconhece você e baixa a guarda.`);
      return true;
    }
    switch (c.comportamento) {
      case 'predador': {
        const percebe = this.personagem.temPassiva('sentidos_agucados') ? 0.6 : 0.3;
        if (chance(this.rng, percebe)) {
          this.encontro = { criaturaId: id, fase: 'percebido' };
          this.registrar('perigo', `Seus sentidos alertam: ${nome} está à espreita, ainda sem atacar.`);
        } else {
          this.registrar('perigo', `Emboscada! ${capitalizar(nome)} salta sobre você.`);
          this.iniciarBatalha(c);
        }
        return true;
      }
      case 'territorial':
        this.encontro = { criaturaId: id, fase: 'aviso' };
        this.registrar('perigo', `${capitalizar(nome)} bloqueia o caminho e dá sinais claros de que este território é dela.`);
        return true;
      default:
        this.encontro = { criaturaId: id, fase: 'avistado' };
        this.registrar('info', `Você avista ${nome} a alguns metros. Ela ainda não reagiu a você.`);
        return true;
    }
  }

  /** Responde a um encontro fora de combate. */
  /** Dá para negociar com a criatura do encontro atual? */
  podeNegociar(): boolean {
    const c = this.criaturaDoEncontro();
    return !!c && !!c.inteligente && !!c.faccao;
  }

  /** Dá para propor contrato à criatura do encontro atual? */
  podeContratar(): boolean {
    const c = this.criaturaDoEncontro();
    return !!c?.contrato && this.personagem.conhece(TECNICA_VINCULOS) && !this.personagem.companheiro;
  }

  responderEncontro(resposta: 'observar' | 'atacar' | 'recuar' | 'negociar' | 'contrato'): Resultado {
    if (!this.encontro) return falha('Não há nenhum encontro agora.');
    const c = this.catalogo.criaturas.exigir(this.encontro.criaturaId);
    const p = this.personagem;
    switch (resposta) {
      case 'observar': {
        const analisa = p.temHabilidade('analise') || p.conhece('identificacao');
        const r = p.registrarObservacao(c.id, analisa);
        if (r.nova || r.novaAnalise) this.ganharXp(XP_OBSERVACAO * (p.temHabilidade('analise') ? 2 : 1) * 2);
        if (p.temHabilidade('analise')) p.praticarHabilidadeEspecial();
        if (p.conhece('identificacao')) p.praticar('identificacao');
        this.registrar('info', analisa ? `Análise: ${c.nome}. ${c.descricao}` : `Você observa: ${c.nome}. ${c.descricao}`);
        this.passarTempo(1);
        if (this.encontro?.fase === 'percebido' && chance(this.rng, 0.5)) {
          this.registrar('perigo', `${c.nome} percebe que foi notado e ataca.`);
          this.encontro = null;
          this.iniciarBatalha(c);
        } else if (this.encontro?.fase === 'avistado' && chance(this.rng, 0.3)) {
          this.registrar('info', `${c.nome} se afasta e some na vegetação.`);
          this.encontro = null;
        }
        return sucesso;
      }
      case 'negociar':
        return this.negociar(c);
      case 'contrato':
        return this.proporContrato(c);
      case 'atacar': {
        this.encontro = null;
        if (c.faccao) p.alterarReputacao(c.faccao, -2);
        if (c.inteligente) this.registrar('info', `${c.nome} demonstra inteligência. Lutar contra ela é uma escolha sua.`);
        this.iniciarBatalha(c);
        return sucesso;
      }
      case 'recuar': {
        const fase = this.encontro.fase;
        this.encontro = null;
        if (fase === 'percebido' && !chance(this.rng, Math.min(0.9, 0.5 + p.statusFinais().destreza * 0.02))) {
          this.registrar('perigo', `Você tenta se afastar, mas ${c.nome} avança.`);
          this.iniciarBatalha(c);
          return sucesso;
        }
        this.guia.evitouConfronto = true;
        this.ganharXp(XP.fugaBemSucedida);
        this.estimular('destreza', 0.5);
        this.registrar('info', 'Você se afasta com cautela. Às vezes evitar vale mais que lutar.');
        return sucesso;
      }
    }
  }

  /**
   * Negociação com emergentes inteligentes: uma oferta (enquanto a confiança é baixa) e uma chance que
   * cresce com a reputação e a inteligência. Sucesso rende uma troca e reputação; falha pode virar briga.
   */
  private negociar(c: DadosCriatura): Resultado {
    const p = this.personagem;
    if (!c.inteligente || !c.faccao) return falha('Não há como negociar com essa criatura.');
    const reputacao = p.reputacaoCom(c.faccao);
    const amigavel = reputacao >= REPUTACAO_AMIGAVEL;
    const oferta = amigavel ? undefined : (c.aceita ?? []).find((id) => p.inventario.possui(id));
    if (!amigavel && !oferta) return falha('Você não tem nada que pareça interessar a eles.');
    if (oferta) p.inventario.remover(oferta);
    this.passarTempo(1);
    if (!p.estaVivo()) return sucesso;
    const bonusAnalise = p.temHabilidade('analise') ? 0.1 : 0;
    const prob = Math.min(0.95, Math.max(0.1, 0.45 + reputacao * 0.1 + p.statusFinais().inteligencia * 0.02 + bonusAnalise));
    const nomeOferta = oferta ? this.catalogo.itens.exigir(oferta).nome.toLowerCase() : '';
    if (chance(this.rng, prob)) {
      this.encontro = null;
      p.alterarReputacao(c.faccao, 1);
      p.contar('negociacoes');
      this.estimular('inteligencia', 1);
      this.registrar('sucesso', oferta ? `${c.nome} aceita ${nomeOferta} e relaxa os ombros.` : `${c.nome} se aproxima sem desconfiança.`);
      const trocas = c.trocas ?? [];
      if (trocas.length > 0) this.receberItem(trocas[Math.floor(this.rng() * trocas.length)], 1);
      this.ganharXp(XP.negociar);
      return sucesso;
    }
    if (chance(this.rng, 0.5)) {
      this.encontro = null;
      this.registrar('perigo', `${c.nome} interpreta mal o gesto e ataca.`);
      this.iniciarBatalha(c);
    } else {
      this.encontro = null;
      this.registrar('info', oferta ? `${c.nome} pega ${nomeOferta} e some entre as pedras, sem confiar em você.` : `${c.nome} recua, ainda desconfiado.`);
    }
    return sucesso;
  }

  /**
   * Contrato: bestas aceitam depois de uma oferta de comida; espíritos, de uma oferta de mana.
   * A chance cresce com o conhecimento da criatura e a maestria em vínculos. Ninguém é forçado.
   */
  private proporContrato(c: DadosCriatura): Resultado {
    const p = this.personagem;
    if (!c.contrato) return falha('Essa criatura não aceita contratos.');
    if (!p.conhece(TECNICA_VINCULOS)) return falha('Você não sabe estabelecer contratos.');
    if (p.companheiro) return falha('Você já tem um companheiro contratado.');
    if (c.contrato === 'besta') {
      const oferta = ['carne_assada', 'carne_crua', 'fruta_azulada', 'raiz_amarga'].find((id) => p.inventario.possui(id));
      if (!oferta) return falha('Bestas precisam de uma oferta de comida.');
      p.inventario.remover(oferta);
    } else if (!p.gastarMana(CUSTO_MANA_CONTRATO_ESPIRITUAL)) {
      return falha(`Espíritos pedem uma oferta de mana (${CUSTO_MANA_CONTRATO_ESPIRITUAL}).`);
    }
    this.passarTempo(1);
    if (!p.estaVivo()) return sucesso;
    const reg = p.bestiario[c.id];
    const conhecimento = reg?.analisada ? 0.15 : reg?.observada ? 0.05 : 0;
    const dificuldade = indicePerigo(c.perigo) * 0.12;
    const prob = Math.min(0.85, Math.max(0.05, 0.3 + conhecimento + p.maestriaDe(TECNICA_VINCULOS) * 0.006 - dificuldade));
    p.praticar(TECNICA_VINCULOS, 1.5);
    this.encontro = null;
    if (chance(this.rng, prob)) {
      p.companheiro = novoCompanheiro(c.id, c.contrato, this.tempo.dia);
      const pops = (this.populacoes[this.local.id] ??= {});
      pops[c.id] = Math.max(0, (pops[c.id] ?? 0) - 1);
      this.registrar('sistema', `Contrato firmado: ${c.nome} aceita seguir com você. Ele mantém vontade e necessidades próprias.`);
      this.ganharXp(XP.contrato);
      return sucesso;
    }
    this.registrar('info', `${c.nome} aceita a oferta, mas não o vínculo. Vai embora sem pressa.`);
    return sucesso;
  }

  alimentarCompanheiro(itemId: string): Resultado {
    const p = this.personagem;
    const comp = p.companheiro;
    if (!comp || comp.tipo !== 'besta') return falha('Você não tem uma besta contratada.');
    const item = p.inventario.obter(itemId);
    if (!item || !['carne_assada', 'carne_crua', 'fruta_azulada', 'raiz_amarga'].includes(itemId)) return falha('Isso não serve de alimento para ele.');
    p.inventario.remover(itemId);
    comp.saciedade = Math.min(100, comp.saciedade + (itemId.startsWith('carne') ? 45 : 25));
    this.registrar('info', `Você alimenta seu companheiro com ${item.nome.toLowerCase()}.`);
    return sucesso;
  }

  nomearCompanheiro(apelido: string): Resultado {
    const comp = this.personagem.companheiro;
    if (!comp) return falha('Você não tem companheiro.');
    const nome = apelido.trim().slice(0, 24);
    comp.apelido = nome || null;
    return sucesso;
  }

  /** Desfaz o contrato de comum acordo: o companheiro volta à natureza. */
  desfazerContrato(): Resultado {
    const p = this.personagem;
    if (!p.companheiro) return falha('Você não tem companheiro.');
    const nome = this.catalogo.criaturas.obter(p.companheiro.criaturaId)?.nome ?? 'O companheiro';
    p.companheiro = null;
    this.registrar('info', `${nome} segue o próprio caminho. O vínculo se desfaz sem rancor.`);
    return sucesso;
  }

  // ---------- Combate ----------

  private iniciarBatalha(dados: DadosCriatura): void {
    this.batalha = new Batalha(this.personagem, [new Criatura(dados)], this.catalogo, this.rng);
  }

  /** Executa uma ação de combate e trata o fim (populações, desmaio). */
  agirEmCombate(acao: AcaoJogador): Resultado & { eventos?: EventoBatalha[] } {
    const b = this.batalha;
    if (!b || b.estado !== 'em_andamento') return falha('Não há combate agora.');
    let eventos: EventoBatalha[];
    try {
      eventos = b.executarTurno(acao);
    } catch (e) {
      return falha(e instanceof Error ? e.message : 'Ação inválida.');
    }
    if (b.estado !== 'em_andamento') this.finalizarBatalha(b);
    return { ok: true, eventos };
  }

  private finalizarBatalha(b: Batalha): void {
    const fim = b.log.find((e) => e.tipo === 'fim');
    switch (b.estado) {
      case 'vitoria': {
        const r = fim && fim.tipo === 'fim' ? fim.recompensa : undefined;
        for (const id of r?.derrotadas ?? []) {
          const pops = (this.populacoes[this.local.id] ??= {});
          pops[id] = Math.max(0, (pops[id] ?? 0) - 1);
          const dados = this.catalogo.criaturas.exigir(id);
          if (indicePerigo(dados.perigo) >= indicePerigo('perigosa')) this.personagem.contar('derrotasPerigosas');
          if (dados.faccao) this.personagem.alterarReputacao(dados.faccao, -1);
        }
        if (r) {
          const partes = r.partes.map((x) => `${x.quantidade}× ${this.catalogo.itens.exigir(x.itemId).nome}`).join(', ');
          this.registrar('sucesso', `Vitória. +${r.xp} XP, +${r.pontos} pontos${partes ? `, partes: ${partes}` : ''}.`);
          if (r.niveisGanhos > 0) this.registrar('sucesso', `Nível ${this.personagem.nivel} alcançado.`);
          if (r.companheiroSubiu) this.registrar('sucesso', `Seu companheiro chegou ao nível ${r.companheiroSubiu}.`);
        }
        this.passarTempo(1);
        this.checarTitulos();
        break;
      }
      case 'fuga':
        this.ganharXp(XP.fugaBemSucedida);
        this.registrar('info', 'Você escapou.');
        this.passarTempo(1);
        break;
      case 'dispersou':
        this.registrar('info', 'A criatura fugiu.');
        this.passarTempo(1);
        break;
      case 'derrota':
        this.desmaiar('combate');
        break;
    }
  }

  /** Fecha a tela de combate já terminado. */
  encerrarCombate(): void {
    if (this.batalha && this.batalha.estado !== 'em_andamento') this.batalha = null;
  }

  // ---------- Sobrevivência ----------

  beber(): Resultado {
    const livre = this.exigirLivre();
    if (!livre.ok) return livre;
    if (!this.local.agua) return falha('Não há água potável aqui.');
    this.personagem.alterarNecessidade('sede', 100);
    this.passarTempo(1);
    if (!this.guia.agua) {
      this.guia.agua = true;
      this.ganharXp(5);
      this.registrar('sucesso', 'Fonte de água encontrada. Primeira recomendação do Guia cumprida.');
    } else this.registrar('info', 'Você bebe até matar a sede.');
    return sucesso;
  }

  coletar(): Resultado {
    const livre = this.exigirLivre();
    if (!livre.ok) return livre;
    const p = this.personagem;
    this.passarTempo(2);
    if (!p.estaVivo()) return sucesso;
    const tentativas = p.conhece('sobrevivencia_basica') ? 2 : 1;
    let achou = false;
    for (let i = 0; i < tentativas; i++) {
      if (!chance(this.rng, 0.6)) continue;
      const item = this.local.sortearColeta(this.rng, (t) => p.conhece(t));
      if (!item) continue;
      achou = true;
      this.receberItem(item, 1);
      // Flora também é vida: entra na regra universal de valor em pontos.
      p.ganharPontos(1);
    }
    if (p.conhece('sobrevivencia_basica')) p.praticar('sobrevivencia_basica');
    if (!achou) this.registrar('info', 'Você procura por um bom tempo, sem encontrar nada aproveitável.');
    this.ganharXp(XP.coletar);
    this.tentarEncontro(0.3);
    return sucesso;
  }

  private receberItem(itemId: string, quantidade: number): void {
    const item = this.catalogo.itens.exigir(itemId);
    if (this.personagem.inventario.adicionar(item, quantidade)) this.registrar('sucesso', `Encontrado: ${item.nome}.`);
    else this.registrar('info', `Você encontra ${item.nome}, mas não tem onde carregar.`);
  }

  comer(itemId: string): Resultado {
    if (this.batalha?.estado === 'em_andamento') return falha('Use itens pelo combate.');
    const r = this.personagem.usarItem(itemId);
    if (!r.ok) return r;
    const e = r.efeito!;
    const nome = this.catalogo.itens.exigir(itemId).nome;
    const partes: string[] = [];
    if (e.saciar) partes.push('a fome diminui');
    if (e.hidratar) partes.push('a sede diminui');
    if (e.vidaCurada) partes.push(`+${e.vidaCurada} de vida`);
    if (e.manaRestaurada) partes.push(`+${e.manaRestaurada} de mana`);
    if (e.dano) partes.push(`você perde ${e.dano} de vida`);
    this.registrar(e.dano ? 'perigo' : 'info', `${nome}: ${partes.join(', ') || 'nada acontece'}.`);
    if (e.saciar && !this.guia.alimento) {
      this.guia.alimento = true;
      this.ganharXp(5);
      this.registrar('sucesso', 'Alimento obtido. Recomendação do Guia cumprida.');
    }
    if (!this.personagem.estaVivo()) this.desmaiar('privação');
    return sucesso;
  }

  podeMontarAbrigo(): boolean {
    return !this.temAbrigoAqui && (this.local.abrigoNatural || this.personagem.conhece('abrigos'));
  }

  montarAbrigo(): Resultado {
    const livre = this.exigirLivre();
    if (!livre.ok) return livre;
    if (this.temAbrigoAqui) return falha('Você já tem um abrigo aqui.');
    if (!this.podeMontarAbrigo()) return falha('Não há abrigo natural aqui. Um livro de construção de abrigos ajudaria.');
    this.passarTempo(3);
    if (!this.personagem.estaVivo()) return sucesso;
    this.abrigos.push(this.local.id);
    if (this.personagem.conhece('abrigos')) this.personagem.praticar('abrigos', 2);
    this.estimular('forca', 1);
    this.ganharXp(XP.abrigo);
    if (!this.guia.abrigo) {
      this.guia.abrigo = true;
      this.registrar('sucesso', 'Abrigo preparado. Recomendação do Guia cumprida.');
    } else this.registrar('sucesso', 'Abrigo preparado.');
    return sucesso;
  }

  /** Dorme 8 horas. No abrigo: descanso completo e lesão tratada. Ao relento: descanso parcial e risco. */
  descansar(): Resultado {
    const livre = this.exigirLivre();
    if (!livre.ok) return livre;
    const p = this.personagem;
    const noAbrigo = this.temAbrigoAqui;
    if (!noAbrigo && chance(this.rng, this.noite ? 0.35 : 0.15)) {
      this.passarTempo(3, true);
      if (!p.estaVivo()) return sucesso;
      this.registrar('perigo', 'Algo se aproxima enquanto você dorme ao relento.');
      if (this.tentarEncontro(1)) return sucesso;
    }
    this.passarTempo(8, true);
    if (!p.estaVivo()) return sucesso;
    const folego = p.temHabilidade('folego_interior') ? 1.25 : 1;
    const max = p.statusFinais();
    if (noAbrigo) {
      p.alterarNecessidade('energia', 100);
      p.curar(Math.ceil(max.vidaMax * 0.5));
      p.restaurarMana(Math.ceil(max.manaMax * this.local.mana * folego));
      if (p.lesionado) {
        p.lesionado = false;
        this.registrar('sucesso', 'A lesão foi tratada pelo descanso.');
      }
      this.registrar('info', 'Você dorme protegido e acorda descansado.');
    } else {
      p.alterarNecessidade('energia', 60 * folego);
      p.curar(Math.ceil(max.vidaMax * 0.2));
      p.restaurarMana(Math.ceil(max.manaMax * 0.5 * this.local.mana * folego));
      this.registrar('info', 'Você dorme mal ao relento, mas recupera parte das forças.');
    }
    return sucesso;
  }

  /** Treino deliberado: 2 horas de esforço focado em um atributo. */
  treinar(atributo: AtributoBase): Resultado {
    const livre = this.exigirLivre();
    if (!livre.ok) return livre;
    const p = this.personagem;
    if (p.necessidades.energia < 15) return falha('Você está exausto demais para treinar.');
    this.passarTempo(2);
    if (!p.estaVivo()) return sucesso;
    p.alterarNecessidade('energia', -12);
    if (p.atributos()[atributo] >= p.limiteAtributo(atributo)) {
      this.registrar('info', `${NOME_ATRIBUTO[atributo]} está no limite natural da sua raça. Só um Despertar o elevaria.`);
      return sucesso;
    }
    this.estimular(atributo, 3);
    this.ganharXp(XP.treino);
    this.registrar('info', `Você treina ${NOME_ATRIBUTO[atributo].toLowerCase()} por duas horas.`);
    return sucesso;
  }

  /** Pratica uma magia conhecida fora de combate: gasta mana e sobe a maestria. */
  praticarMagia(magiaId: string): Resultado {
    const livre = this.exigirLivre();
    if (!livre.ok) return livre;
    const p = this.personagem;
    if (!p.conhece(magiaId)) return falha('Você não conhece essa magia.');
    const magia = this.catalogo.magias.exigir(magiaId);
    const plano = planejarConjuracao(p.conjurador(magiaId), magia);
    if (p.manaAtual < plano.custo) return falha('Mana insuficiente para praticar.');
    p.gastarMana(plano.custo);
    if (plano.danoSobrecarga > 0) p.receberDano(plano.danoSobrecarga);
    const descontrole = chance(this.rng, plano.chanceDescontrole);
    p.praticar(magiaId, descontrole ? 0.5 : 1.5);
    p.registrarUsoElemento(magia, descontrole ? 0.5 : 1);
    this.estimular('inteligencia', 1.5);
    this.passarTempo(1);
    this.ganharXp(XP.treino);
    this.registrar(
      'info',
      descontrole
        ? `${magia.nome} sai do controle e se desfaz. Ainda assim, você aprende com o erro.`
        : `Você pratica ${magia.nome}. Maestria: ${Math.floor(p.maestriaDe(magiaId))}.`,
    );
    return sucesso;
  }

  // ---------- Transformação e evolução racial ----------

  /** Treina manifestar a forma mais simples: 2 horas, mana e maestria da transformação. */
  praticarTransformacao(): Resultado {
    const livre = this.exigirLivre();
    if (!livre.ok) return livre;
    const p = this.personagem;
    const formas = p.formasDisponiveis();
    if (formas.length === 0) return falha('Sua raça não tem formas raciais.');
    const forma = formas[formas.length - 1];
    const custo = CUSTO_FORMA[forma] * 3;
    if (p.manaAtual < custo) return falha('Mana insuficiente para sustentar a forma durante o treino.');
    if (p.necessidades.energia < 15) return falha('Você está exausto demais para treinar.');
    p.gastarMana(custo);
    this.passarTempo(2);
    if (!p.estaVivo()) return sucesso;
    p.alterarNecessidade('energia', -15);
    p.praticar(TECNICA_TRANSFORMACAO, 2);
    this.estimular('vitalidade', 1.5);
    this.ganharXp(XP.treino);
    this.registrar('info', `Você sustenta a ${NOMES_FORMA[forma].toLowerCase()} por um tempo. Maestria da transformação: ${Math.floor(p.maestriaDe(TECNICA_TRANSFORMACAO))}.`);
    return sucesso;
  }

  evoluirRaca(): Resultado {
    const livre = this.exigirLivre();
    if (!livre.ok) return livre;
    const p = this.personagem;
    const r = p.evoluirRaca();
    if (!r.ok) return r;
    this.passarTempo(4, true);
    this.registrar('sistema', `Evolução racial concluída (${p.evolucaoRacial}). O corpo se aproxima do corpo espiritual; seus limites naturais se elevam.`);
    const novas = p.formasDisponiveis();
    if (novas.length > 0) this.registrar('sucesso', `Formas ao seu alcance: ${novas.map((f) => NOMES_FORMA[f]).join(', ')}.`);
    this.ganharXp(XP.evolucao);
    return sucesso;
  }

  // ---------- Ofícios ----------

  receitasConhecidas(): DadosReceita[] {
    return this.catalogo.receitas.todos().filter((r) => this.personagem.conhece(r.tecnica));
  }

  /** Motivo pelo qual a receita não pode ser feita agora, ou null. */
  impedimentoReceita(r: DadosReceita): string | null {
    const p = this.personagem;
    if (!p.conhece(r.tecnica)) return 'Você não conhece esse ofício.';
    if ((r.maestriaMinima ?? 0) > p.maestriaDe(r.tecnica)) return `Requer maestria ${r.maestriaMinima}.`;
    if (r.exigeAbrigo && !this.temAbrigoAqui) return 'Precisa de um abrigo montado aqui (fogo e espaço para trabalhar).';
    for (const ing of r.ingredientes) {
      if (!p.inventario.possui(ing.itemId, ing.quantidade)) return 'Faltam materiais.';
    }
    return null;
  }

  criar(receitaId: string): Resultado {
    const livre = this.exigirLivre();
    if (!livre.ok) return livre;
    const p = this.personagem;
    const r = this.catalogo.receitas.exigir(receitaId);
    const imp = this.impedimentoReceita(r);
    if (imp) return falha(imp);
    for (const ing of r.ingredientes) p.inventario.remover(ing.itemId, ing.quantidade);
    const item = this.catalogo.itens.exigir(r.resultado.itemId);
    const quantidade = r.resultado.quantidade + (chance(this.rng, chanceExtraOficio(p.maestriaDe(r.tecnica))) ? 1 : 0);
    if (!p.inventario.adicionar(item, quantidade)) {
      for (const ing of r.ingredientes) p.inventario.adicionar(this.catalogo.itens.exigir(ing.itemId), ing.quantidade);
      return falha('Não há espaço na mochila para o resultado.');
    }
    this.passarTempo(r.horas);
    p.praticar(r.tecnica, 1.5);
    p.contar('criacoes', quantidade);
    this.estimular('destreza', 0.5);
    this.registrar('sucesso', `Criado: ${quantidade}× ${item.nome}.`);
    this.ganharXp(XP.criar);
    return sucesso;
  }

  // ---------- Arma da Alma, mundo interior e Modo União ----------

  /**
   * Forja Guiada: com Aço de Alma suficiente, o ferreiro entra num estado de piloto automático e o resultado
   * é sempre uma espada neutra, selada. O portador infunde a própria espiritualidade e cria o vínculo.
   */
  forjarArmaDaAlma(): Resultado {
    const livre = this.exigirLivre();
    if (!livre.ok) return livre;
    const p = this.personagem;
    if (p.armaDaAlma) return falha('Você já tem uma Arma da Alma vinculada.');
    if (!p.conhece('forja_primitiva')) return falha('É preciso saber forjar para trabalhar o Aço de Alma.');
    if (!this.temAbrigoAqui) return falha('Precisa de um abrigo montado aqui para a forja.');
    if (!p.inventario.possui(ACO_DE_ALMA, ACO_NECESSARIO)) return falha(`São necessárias ${ACO_NECESSARIO} porções de Aço de Alma.`);
    if (p.manaAtual < Math.ceil(p.statusFinais().manaMax * 0.5)) return falha('Infundir a própria espiritualidade exige ao menos metade da mana.');
    p.inventario.remover(ACO_DE_ALMA, ACO_NECESSARIO);
    p.gastarMana(Math.ceil(p.statusFinais().manaMax * 0.5));
    this.passarTempo(6);
    if (!p.estaVivo()) return sucesso;
    p.armaDaAlma = novaArmaDaAlma(this.tempo.dia);
    p.armaEmpunhada = true;
    p.praticar('forja_primitiva', 3);
    this.registrar('info', 'Ao começar a forja, suas mãos se movem sozinhas, como se o metal guiasse cada golpe. Você só percebe o tempo passar quando termina.');
    this.registrar('sistema', 'Arma da Alma vinculada. Estado: selada. Uma espada neutra, sem adornos; o tamanho responde à sua mana.');
    this.ganharXp(XP.forja);
    return sucesso;
  }

  /** Meditar com a arma: entrar no mundo interior e encontrar o espírito. */
  meditar(): Resultado {
    const livre = this.exigirLivre();
    if (!livre.ok) return livre;
    const p = this.personagem;
    const a = p.armaDaAlma;
    if (!a) return falha('Sem uma Arma da Alma não há com quem se encontrar no mundo interior.');
    if (a.nomePendente) return falha('O espírito espera ser chamado pelo nome.');
    if (p.necessidades.energia < 10) return falha('Você está exausto demais para se concentrar.');
    this.passarTempo(2);
    if (!p.estaVivo()) return sucesso;
    p.alterarNecessidade('energia', -5);
    this.cenaPendente = proximaCena(a, this.rng).id;
    return sucesso;
  }

  responderCena(indice: number): Resultado {
    const p = this.personagem;
    const a = p.armaDaAlma;
    const cena = this.cena;
    if (!a || !cena) return falha('Não há nada acontecendo no mundo interior.');
    const opcao = cena.opcoes[indice];
    if (!opcao) return falha('Opção inválida.');
    // Repetir uma cena ainda importa, mas pesa menos que a primeira vez.
    const repetida = a.cenas.includes(cena.id);
    const fator = repetida ? 0.4 : 1;
    const delta = Object.fromEntries(Object.entries(opcao.efeito).map(([k, v]) => [k, (v ?? 0) > 0 ? (v ?? 0) * fator : (v ?? 0)]));
    ajustarVinculo(a.vinculo, delta);
    if (!repetida) a.cenas.push(cena.id);
    this.cenaPendente = null;
    this.registrar('info', opcao.reacao);
    p.praticarArma(0.5);
    this.ganharXp(XP.cena);
    this.checarMarcosAlma();
    return sucesso;
  }

  private checarMarcosAlma(): void {
    const p = this.personagem;
    const a = p.armaDaAlma;
    if (!a) return;
    if (prontaPrimeiraLiberacao(a) && !a.nomePendente) {
      a.nomePendente = true;
      this.registrar('sistema', 'O espírito se aproxima e, pela primeira vez, você ouve o nome dele. Chame-o para concluir a Primeira Liberação.');
    }
    if (prontaLiberacaoSuperior(a)) {
      a.liberacao = 2;
      this.registrar('sistema', `Liberação Superior. ${a.nome ?? 'O espírito'} pode se materializar ao seu lado, e a forma da arma se torna mais imponente.`);
    }
    if (!a.uniaoDespertada && uniaoPossivel(a)) {
      a.uniaoDespertada = true;
      this.registrar('sistema', 'Algo mudou entre você e o espírito. Em combate, vocês podem lutar como um só: Modo União.');
    }
  }

  /** Primeira Liberação: o jogador chama o espírito pelo nome que ouviu. A forma verdadeira se revela. */
  nomearArma(nome: string): Resultado {
    const p = this.personagem;
    const a = p.armaDaAlma;
    if (!a || !a.nomePendente) return falha('O espírito ainda não revelou o nome.');
    const limpo = nome.trim().replace(/\s+/g, ' ').slice(0, 30);
    if (limpo.length < 2) return falha('Diga o nome que você ouviu.');
    a.nome = limpo;
    a.nomePendente = false;
    a.liberacao = 1;
    a.forma = formaVerdadeira(p.habilidadeEspecial.id, p.afinidades.primaria);
    const hab = HABILIDADE_DA_ARMA[p.habilidadeEspecial.id];
    this.registrar('sistema', `Primeira Liberação: ${limpo}. Forma revelada: ${NOMES_FORMA_ARMA[a.forma]}. Habilidade exclusiva: ${hab.nome}.`);
    this.ganharXp(XP.forja);
    this.checarMarcosAlma();
    return sucesso;
  }

  // ---------- Despertar ----------

  /** Chance da provação: corpo e alma preparados (atributos perto do limite, evolução, maestria). */
  chanceDespertar(): number {
    const p = this.personagem;
    const proximidade = ATRIBUTOS_BASE.reduce((s, a) => s + Math.min(1, p.atributos()[a] / p.limiteAtributo(a)), 0) / ATRIBUTOS_BASE.length;
    return Math.min(0.95, 0.35 + proximidade * 0.35 + p.evolucaoRacial * 0.05 + p.habilidadeEspecial.maestria / 500);
  }

  /**
   * Provação do Despertar (cânone: transformação qualitativa; falha pode lesionar). No jogo, falhar
   * derruba e lesiona, mas não mata. Exige estar inteiro, descansado e alimentado.
   */
  tentarDespertar(): Resultado {
    const livre = this.exigirLivre();
    if (!livre.ok) return livre;
    const p = this.personagem;
    if (!p.despertarPendente) return falha('Ainda não há Despertar a concluir.');
    if (p.lesionado) return falha('Trate a lesão antes de tentar.');
    const s = p.statusFinais();
    if (p.vidaAtual < s.vidaMax || p.manaAtual < s.manaMax) return falha('Vida e mana precisam estar cheias.');
    if (p.necessidades.fome < 50 || p.necessidades.sede < 50 || p.necessidades.energia < 50) return falha('Coma, beba e descanse antes.');
    const chanceSucesso = this.chanceDespertar();
    this.passarTempo(8, true);
    if (chance(this.rng, chanceSucesso)) {
      p.concluirDespertar();
      p.restaurarTudo();
      this.registrar('sistema', `Despertar concluído (${p.despertares}). Sua natureza se torna mais pronunciada; os limites naturais se elevam.`);
      this.checarTitulos();
      return sucesso;
    }
    p.lesionado = true;
    p.receberDano(Math.ceil(s.vidaMax * 0.6));
    if (!p.estaVivo()) p.reanimar(0.1);
    this.registrar('perigo', 'A provação falhou. O corpo não sustentou a mudança; você acorda ferido e lesionado. Prepare-se melhor e tente de novo.');
    return sucesso;
  }

  viajar(destinoId: string): Resultado {
    const livre = this.exigirLivre();
    if (!livre.ok) return livre;
    const origem = this.local;
    const r = this.personagem.viajarPara(this.mundo, destinoId);
    if (!r.ok) return r;
    const horas = Math.max(1, origem.horasViagem - (this.personagem.conhece('orientacao') ? 1 : 0));
    if (this.personagem.conhece('orientacao')) this.personagem.praticar('orientacao');
    this.passarTempo(horas);
    if (!this.personagem.estaVivo()) return sucesso;
    this.estimular('vitalidade', 0.5);
    this.registrar('info', `Você chega a ${this.local.nome}. ${this.local.descricao}`);
    this.tentarEncontro(0.4);
    return sucesso;
  }

  comprarLivro(livroId: string): Resultado {
    const livro = this.catalogo.livros.exigir(livroId);
    const r = this.personagem.comprarLivro(livro);
    if (!r.ok) return r;
    this.guia.loja = true;
    this.ganharXp(XP.livro);
    this.registrar('sistema', `Conhecimento assimilado: ${livro.nome}. A prática é o que traz domínio.`);
    return sucesso;
  }

  // ---------- Persistência ----------

  toJSON(): JornadaSalva {
    return {
      versao: 1,
      personagem: this.personagem.toJSON(),
      tempo: { ...this.tempo },
      populacoes: structuredClone(this.populacoes),
      abrigos: [...this.abrigos],
      guia: { ...this.guia },
      diasSobrevividos: this.diasSobrevividos,
      // Combate em andamento não é salvo: ao carregar, a criatura terá ido embora.
      encontro: this.encontro ? { ...this.encontro } : null,
      log: this.log.map((l) => ({ ...l })),
      cenaPendente: this.cenaPendente,
      salvoEm: new Date().toISOString(),
    };
  }

  static fromJSON(dados: JornadaSalva, mundo: Mundo, catalogo: Catalogo, rng?: Rng): Jornada {
    if (dados.versao !== 1) throw new Error(`Versão de save desconhecida: ${dados.versao}`);
    const personagem = Personagem.fromJSON(dados.personagem, catalogo.itens);
    return new Jornada(personagem, mundo, catalogo, rng, dados);
  }
}

export const NOME_ATRIBUTO: Record<AtributoBase, string> = {
  forca: 'Força',
  destreza: 'Destreza',
  inteligencia: 'Inteligência',
  vitalidade: 'Vitalidade',
};

function capitalizar(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}
