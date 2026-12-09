import { describe, expect, it } from 'vitest';
import { criarCatalogoAurorus, criarMundoAurorus, LOCAL_INICIAL } from '../conteudo/aurorus';
import {
  Batalha, CENAS_INTERIORES, Criatura, Jornada, Personagem, rngComSemente, rngFixo, uniaoPossivel, type DadosPersonagem,
} from '../index';

const cat = criarCatalogoAurorus();
const mundo = criarMundoAurorus();

const criar = (extra: Partial<DadosPersonagem> = {}) =>
  new Personagem({
    id: 'p', nome: 'Teste', racaId: 'humano', localAtualId: LOCAL_INICIAL,
    afinidades: { primaria: 'fogo' }, habilidadeEspecial: { id: 'armado', nivel: 1, maestria: 0 },
    atributos: { forca: 8, destreza: 8, inteligencia: 10, vitalidade: 8 },
    ...extra,
  });

function comArma(rng = rngFixo(0)) {
  const p = criar({ tecnicas: { forja_primitiva: 0 } });
  p.inventario.adicionar(cat.itens.exigir('aco_de_alma'), 3);
  const j = Jornada.iniciar(p, mundo, cat, rng);
  j.abrigos.push(LOCAL_INICIAL);
  expect(j.forjarArmaDaAlma().ok).toBe(true);
  return { p, j };
}

describe('Fase 4: Arma da Alma', () => {
  it('Forja Guiada exige Aço de Alma, forja e abrigo; resulta numa espada selada que ocupa a mão da arma', () => {
    const p = criar({ tecnicas: { forja_primitiva: 0 } });
    const j = Jornada.iniciar(p, mundo, cat);
    expect(j.forjarArmaDaAlma().ok).toBe(false);
    const { p: p2 } = comArma();
    expect(p2.armaDaAlma?.liberacao).toBe(0);
    expect(p2.armaDaAlma?.forma).toBeNull();
    expect(p2.inventario.quantidade('aco_de_alma')).toBe(0);
    const ataque = p2.statusFinais().ataque;
    p2.alternarArmaDaAlma();
    expect(p2.statusFinais().ataque).toBeLessThan(ataque);
  });

  it('selada não libera; o mundo interior aproxima o espírito até ele revelar o nome', () => {
    const { p, j } = comArma(rngComSemente(3));
    const b = new Batalha(p, [new Criatura(cat.criaturas.exigir('cervo_veios'))], cat, rngFixo(0.99));
    expect(() => b.executarTurno({ tipo: 'liberar' })).toThrow(/selada/);
    for (let i = 0; i < 40 && !p.armaDaAlma!.nomePendente; i++) {
      p.alterarNecessidade('energia', 100);
      expect(j.meditar().ok).toBe(true);
      expect(j.ocupado).toBe(true);
      expect(j.responderCena(0).ok).toBe(true);
    }
    expect(p.armaDaAlma!.nomePendente).toBe(true);
    expect(j.nomearArma('Brasa').ok).toBe(true);
    expect(p.armaDaAlma).toMatchObject({ nome: 'Brasa', liberacao: 1, forma: 'martelo' });
  });

  it('liberar em combate soma ataque e custa mana por turno', () => {
    const { p } = comArma();
    p.armaDaAlma!.liberacao = 1;
    const b = new Batalha(p, [new Criatura(cat.criaturas.exigir('urso_casca'))], cat, rngFixo(0.99));
    const antes = p.statusFinais().ataque;
    const mana = p.manaAtual;
    b.executarTurno({ tipo: 'liberar' });
    expect(b.liberada).toBe(true);
    expect(p.statusFinais().ataque).toBeGreaterThan(antes);
    expect(p.manaAtual).toBeLessThan(mana + p.statusFinais().recuperacaoMana);
  });

  it('coerção custa confiança; a União só desperta com vínculo genuíno', () => {
    const { p, j } = comArma();
    const a = p.armaDaAlma!;
    j.cenaPendente = 'divergencia';
    j.responderCena(2);
    expect(a.vinculo.confianca).toBe(0);
    expect(uniaoPossivel(a)).toBe(false);
    a.vinculo = { reconhecimento: 50, compreensao: 50, confianca: 59, integracao: 50 };
    j.cenaPendente = 'valor';
    j.responderCena(0);
    expect(a.uniaoDespertada).toBe(true);
    const b = new Batalha(p, [new Criatura(cat.criaturas.exigir('urso_casca'))], cat, rngFixo(0.99));
    b.executarTurno({ tipo: 'uniao' });
    expect(b.emUniao).toBe(true);
  });

  it('as cenas não expõem números ao jogador e todas têm escolhas', () => {
    for (const c of CENAS_INTERIORES) {
      expect(c.opcoes.length).toBeGreaterThanOrEqual(2);
      expect(c.texto).not.toMatch(/\d/);
    }
  });
});

describe('Fase 4: contratos e Despertar', () => {
  it('contrato de besta pede comida e cria um companheiro que luta', () => {
    const p = criar({ tecnicas: { vinculos: 50 } });
    const j = Jornada.iniciar(p, mundo, cat, rngFixo(0));
    j.encontro = { criaturaId: 'lebre_chifruda', fase: 'avistado' };
    expect(j.podeContratar()).toBe(true);
    expect(j.responderEncontro('contrato').ok).toBe(false);
    p.inventario.adicionar(cat.itens.exigir('fruta_azulada'), 1);
    expect(j.responderEncontro('contrato').ok).toBe(true);
    expect(p.companheiro?.criaturaId).toBe('lebre_chifruda');
    const b = new Batalha(p, [new Criatura(cat.criaturas.exigir('roedor_cauda_longa'))], cat, rngFixo(0.5));
    const ev = b.executarTurno({ tipo: 'defender' });
    expect(ev.some((e) => e.tipo === 'companheiro')).toBe(true);
  });

  it('besta faminta não luta; alimentar resolve', () => {
    const p = criar();
    p.companheiro = { criaturaId: 'lobo_nativo', tipo: 'besta', apelido: null, nivel: 1, xp: 0, saciedade: 0, contratadoNoDia: 1 };
    const j = Jornada.iniciar(p, mundo, cat);
    expect(new Batalha(p, [new Criatura(cat.criaturas.exigir('roedor_cauda_longa'))], cat).temCompanheiro).toBe(false);
    p.inventario.adicionar(cat.itens.exigir('carne_crua'), 1);
    expect(j.alimentarCompanheiro('carne_crua').ok).toBe(true);
    expect(new Batalha(p, [new Criatura(cat.criaturas.exigir('roedor_cauda_longa'))], cat).temCompanheiro).toBe(true);
  });

  it('a provação do Despertar exige preparo; sucesso conclui, falha lesiona sem matar', () => {
    const p = criar();
    p.nivel = 100;
    p.restaurarTudo();
    expect(p.despertarPendente).toBe(true);
    const j = Jornada.iniciar(p, mundo, cat, rngFixo(0));
    p.alterarNecessidade('fome', -60);
    expect(j.tentarDespertar().ok).toBe(false);
    p.alterarNecessidade('fome', 100);
    expect(j.tentarDespertar().ok).toBe(true);
    expect(p.despertares).toBe(1);

    const q = criar();
    q.nivel = 100;
    q.restaurarTudo();
    const k = Jornada.iniciar(q, mundo, cat, rngFixo(0.999));
    expect(k.tentarDespertar().ok).toBe(true);
    expect(q.despertares).toBe(0);
    expect(q.lesionado).toBe(true);
    expect(q.estaVivo()).toBe(true);
  });

  it('save preserva arma, companheiro e cena pendente', () => {
    const { p, j } = comArma();
    p.companheiro = { criaturaId: 'fogo_fatuo', tipo: 'espiritual', apelido: 'Luz', nivel: 2, xp: 1, saciedade: 80, contratadoNoDia: 1 };
    j.meditar();
    const volta = Jornada.fromJSON(JSON.parse(JSON.stringify(j.toJSON())), mundo, cat);
    expect(volta.personagem.armaDaAlma?.forjadaNoDia).toBe(p.armaDaAlma?.forjadaNoDia);
    expect(volta.personagem.companheiro?.apelido).toBe('Luz');
    expect(volta.cenaPendente).toBe(j.cenaPendente);
  });
});
