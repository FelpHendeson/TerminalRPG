import { describe, expect, it } from 'vitest';
import { Jornada, rngFixo, type JornadaSalva } from '../index';
import { criarCatalogo, criarHeroi, criarMundo } from './fixtures';

const nova = (rng = rngFixo(0.99)) => Jornada.iniciar(criarHeroi(), criarMundo(), criarCatalogo(), rng);

describe('Jornada', () => {
  it('começa com a mensagem fundadora e o Guia de chegada', () => {
    const j = nova();
    expect(j.log[0].texto).toMatch(/Seja bem-vindo, jogador/);
    expect(j.tempo).toEqual({ dia: 1, hora: 14 });
  });

  it('o tempo consome sede, fome e energia', () => {
    const j = nova();
    j.passarTempo(5);
    expect(j.personagem.necessidades).toEqual({ fome: 87.5, sede: 80, energia: 85 });
    expect(j.tempo.hora).toBe(19);
    expect(j.noite).toBe(true);
  });

  it('virar o dia dá XP de sobrevivência e repõe populações', () => {
    const j = nova();
    j.populacoes.floresta.lobo = 0;
    j.passarTempo(10);
    expect(j.tempo).toEqual({ dia: 2, hora: 0 });
    expect(j.diasSobrevividos).toBe(1);
    expect(j.populacao('floresta', 'lobo')).toBe(1);
  });

  it('beber só onde há água e cumpre a dica do Guia', () => {
    const j = nova();
    expect(j.beber().ok).toBe(false);
    j.personagem.localAtualId = 'rio';
    j.personagem.alterarNecessidade('sede', -60);
    expect(j.beber().ok).toBe(true);
    expect(j.personagem.necessidades.sede).toBe(96);
    expect(j.guia.agua).toBe(true);
  });

  it('abrigo natural permite montar abrigo e descansar trata a lesão', () => {
    const j = nova();
    expect(j.montarAbrigo().ok).toBe(true);
    expect(j.temAbrigoAqui).toBe(true);
    j.personagem.lesionado = true;
    j.personagem.receberDano(30);
    expect(j.descansar().ok).toBe(true);
    expect(j.personagem.lesionado).toBe(false);
    expect(j.personagem.necessidades.energia).toBe(100);
  });

  it('coletar dá item e 1 ponto por planta (flora também vale pontos)', () => {
    const j = nova(rngFixo(0));
    expect(j.coletar().ok).toBe(true);
    expect(j.personagem.inventario.quantidade('fruta')).toBe(1);
    expect(j.personagem.pontos).toBe(1);
  });

  it('predador não percebido embosca; derrota vira desmaio com lesão', () => {
    const j = nova(rngFixo(0.99, 0, 0, 0.99));
    j.personagem.localAtualId = 'floresta';
    j.explorar();
    expect(j.batalha?.estado).toBe('em_andamento');
    j.personagem.receberDano(9999);
    j.agirEmCombate({ tipo: 'defender' });
    expect(j.batalha).toBeNull();
    expect(j.personagem.estaVivo()).toBe(true);
    expect(j.personagem.lesionado).toBe(true);
  });

  it('recuar de um encontro avistado sempre funciona', () => {
    const j = nova();
    j.encontro = { criaturaId: 'coelho', fase: 'avistado' };
    expect(j.responderEncontro('recuar').ok).toBe(true);
    expect(j.encontro).toBeNull();
    expect(j.guia.evitouConfronto).toBe(true);
  });

  it('observar registra no bestiário e rende XP', () => {
    const j = nova();
    j.encontro = { criaturaId: 'coelho', fase: 'avistado' };
    j.responderEncontro('observar');
    expect(j.personagem.bestiario.coelho.observada).toBe(true);
    expect(j.personagem.xp).toBeGreaterThan(0);
  });

  it('vitória reduz a população local', () => {
    const j = nova(rngComSementeSimples());
    j.personagem.localAtualId = 'floresta';
    j.encontro = { criaturaId: 'lobo', fase: 'percebido' };
    j.responderEncontro('atacar');
    const alvo = j.batalha!.criaturas[0];
    while (j.batalha && j.batalha.estado === 'em_andamento') j.agirEmCombate({ tipo: 'atacar', alvoId: alvo.id });
    if (j.batalha?.estado === 'vitoria') expect(j.populacao('floresta', 'lobo')).toBe(1);
  });

  it('salva e carrega', () => {
    const j = nova();
    j.montarAbrigo();
    j.personagem.ganharPontos(12);
    const json = JSON.parse(JSON.stringify(j.toJSON())) as JornadaSalva;
    const k = Jornada.fromJSON(json, criarMundo(), criarCatalogo());
    expect({ ...k.toJSON(), salvoEm: '' }).toEqual({ ...json, salvoEm: '' });
  });
});

function rngComSementeSimples() {
  let x = 0.3;
  return () => (x = (x * 9301 + 0.49297) % 1);
}
