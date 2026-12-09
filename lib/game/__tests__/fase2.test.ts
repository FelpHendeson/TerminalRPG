import { describe, expect, it } from 'vitest';
import { criarCatalogoAurorus, criarMundoAurorus, LOCAL_INICIAL } from '../conteudo/aurorus';
import {
  Batalha, Criatura, Jornada, LIMIAR_ATENCAO_BENCAO, Personagem, planejarConjuracao, rngFixo, TECNICA_TRANSFORMACAO,
  type DadosPersonagem,
} from '../index';

const cat = criarCatalogoAurorus();
const mundo = criarMundoAurorus();

const criar = (extra: Partial<DadosPersonagem> = {}) =>
  new Personagem({
    id: 'p', nome: 'Teste', racaId: 'lobisomem', localAtualId: LOCAL_INICIAL,
    afinidades: { primaria: 'sombras' }, habilidadeEspecial: { id: 'analise', nivel: 1, maestria: 0 },
    atributos: { forca: 8, destreza: 8, inteligencia: 8, vitalidade: 8 },
    ...extra,
  });

describe('Fase 2: transformação e evolução racial', () => {
  it('raças com corpo espiritual começam com a forma parcial e a técnica de transformação', () => {
    const p = criar();
    expect(p.formasDisponiveis()).toEqual(['parcial']);
    expect(p.conhece(TECNICA_TRANSFORMACAO)).toBe(true);
    expect(criar({ racaId: 'humano' }).formasDisponiveis()).toEqual([]);
  });

  it('transformar em combate soma bônus e cobra mana por turno; sem mana, volta ao normal', () => {
    const p = criar();
    const b = new Batalha(p, [new Criatura(cat.criaturas.exigir('cervo_veios'))], cat, rngFixo(0.99));
    const ataqueAntes = p.statusFinais().ataque;
    b.executarTurno({ tipo: 'transformar', forma: 'parcial' });
    expect(b.forma).toBe('parcial');
    expect(p.statusFinais().ataque).toBeGreaterThan(ataqueAntes);
    expect(() => b.executarTurno({ tipo: 'transformar', forma: 'hibrida' })).toThrow();
    // Zera a mana: no fim do turno a forma não se sustenta.
    p.gastarMana(p.manaAtual);
    const ev = b.executarTurno({ tipo: 'defender' });
    expect(ev.some((e) => e.tipo === 'transformacao' && e.forcada)).toBe(true);
    expect(b.forma).toBeNull();
  });

  it('evolução exige nível e maestria, eleva limites e libera a forma híbrida', () => {
    const p = criar();
    expect(p.impedimentoEvolucao()).toMatch(/nível/);
    p.nivel = 8;
    expect(p.impedimentoEvolucao()).toMatch(/maestria/);
    p.tecnicas[TECNICA_TRANSFORMACAO] = 15;
    const limite = p.limiteAtributo('forca');
    expect(p.evoluirRaca().ok).toBe(true);
    expect(p.limiteAtributo('forca')).toBeGreaterThan(limite);
    expect(p.formasDisponiveis()).toContain('hibrida');
  });
});

describe('Fase 2: magia das abas 2 e 3 e Bênção Elemental', () => {
  it('barreira absorve dano e rajada acerta várias vezes', () => {
    const p = criar({ tecnicas: { barreira_mana: 0, rajada_sombras: 0 } });
    const b = new Batalha(p, [new Criatura(cat.criaturas.exigir('urso_casca'))], cat, rngFixo(0.5));
    b.executarTurno({ tipo: 'conjurar', magiaId: 'barreira_mana', alvoId: b.criaturas[0].id });
    expect(b.log.some((e) => e.tipo === 'barreiraAbsorveu' || (e.tipo === 'magia' && (e.barreira ?? 0) > 0))).toBe(true);
    p.restaurarTudo();
    const ev = b.executarTurno({ tipo: 'conjurar', magiaId: 'rajada_sombras', alvoId: b.criaturas[0].id });
    const magia = ev.find((e) => e.tipo === 'magia');
    expect(magia && magia.tipo === 'magia' && magia.golpes).toBe(3);
  });

  it('usar o elemento primário acumula atenção oculta; a Bênção dá dominação natural', () => {
    const p = criar({ tecnicas: { projetil_sombras: 0 } });
    const magia = cat.magias.exigir('projetil_sombras');
    p.registrarUsoElemento(magia);
    expect(p.atencaoPrimordial.sombras).toBeGreaterThan(0);
    const antes = planejarConjuracao(p.conjurador(magia.id), magia);
    p.receberBencao('sombras');
    const depois = planejarConjuracao(p.conjurador(magia.id), magia);
    expect(depois.chanceDescontrole).toBe(0);
    expect(depois.custo).toBeLessThan(antes.custo);
  });

  it('a Bênção pode ser concedida ao amanhecer quando a atenção passa do limiar', () => {
    const p = criar();
    p.atencaoPrimordial.sombras = LIMIAR_ATENCAO_BENCAO + 500;
    const j = Jornada.iniciar(p, mundo, cat, rngFixo(0));
    j.passarTempo(12, true);
    expect(p.bencao).toBe('sombras');
    expect(p.titulos).toContain('abencoado');
    expect(j.log.some((m) => /Bênção Elemental recebida/.test(m.texto))).toBe(true);
  });
});

describe('Fase 2: ofícios, títulos e negociação', () => {
  it('criar exige técnica, abrigo e materiais; consome ingredientes', () => {
    const p = criar({ racaId: 'humano' });
    const j = Jornada.iniciar(p, mundo, cat, rngFixo(0.99));
    expect(j.criar('r_carne_assada').ok).toBe(false);
    p.aprender('culinaria');
    p.inventario.adicionar(cat.itens.exigir('carne_crua'), 2);
    expect(j.criar('r_carne_assada')).toEqual({ ok: false, motivo: expect.stringMatching(/abrigo/) });
    j.abrigos.push(LOCAL_INICIAL);
    expect(j.criar('r_carne_assada').ok).toBe(true);
    expect(p.inventario.quantidade('carne_crua')).toBe(1);
    expect(p.inventario.quantidade('carne_assada')).toBe(1);
    expect(p.estatisticas.criacoes).toBe(1);
  });

  it('títulos são concedidos por feitos e dão bônus', () => {
    const p = criar();
    const vit = p.statusFinais().vitalidade;
    p.contar('diasSobrevividos', 7);
    expect(p.verificarTitulos().map((t) => t.id)).toContain('sobrevivente');
    expect(p.statusFinais().vitalidade).toBe(vit + 1);
    expect(p.verificarTitulos()).toHaveLength(0);
  });

  it('negociar com goblins pede oferta, rende troca e reputação; amigos não atacam', () => {
    const p = criar({ racaId: 'humano' });
    const j = Jornada.iniciar(p, mundo, cat, rngFixo(0));
    j.encontro = { criaturaId: 'goblin_batedor', fase: 'aviso' };
    expect(j.podeNegociar()).toBe(true);
    expect(j.responderEncontro('negociar').ok).toBe(false);
    p.inventario.adicionar(cat.itens.exigir('carne_crua'), 1);
    expect(j.responderEncontro('negociar').ok).toBe(true);
    expect(p.reputacaoCom('goblins_encosta')).toBe(1);
    expect(p.inventario.quantidade('carne_crua')).toBe(0);
    expect(j.encontro).toBeNull();
    p.alterarReputacao('goblins_encosta', 5);
    p.localAtualId = 'encosta_pedregosa';
    (j as unknown as { tentarEncontro(f: number): boolean }).tentarEncontro(1);
    expect(j.encontro?.fase).toBe('avistado');
  });

  it('save preserva os campos da Fase 2', () => {
    const p = criar();
    p.receberBencao('sombras');
    p.evolucaoRacial = 1;
    p.titulos.push('cacador');
    p.alterarReputacao('goblins_encosta', 2);
    const j = Jornada.iniciar(p, mundo, cat);
    const volta = Jornada.fromJSON(JSON.parse(JSON.stringify(j.toJSON())), mundo, cat);
    expect(volta.personagem.bencao).toBe('sombras');
    expect(volta.personagem.evolucaoRacial).toBe(1);
    expect(volta.personagem.titulos).toEqual(['cacador']);
    expect(volta.personagem.reputacaoCom('goblins_encosta')).toBe(2);
  });
});
