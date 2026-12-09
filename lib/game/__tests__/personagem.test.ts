import { describe, expect, it } from 'vitest';
import { Personagem, PONTOS_POR_NIVEL } from '../personagem';
import { criarCatalogo, criarHeroi, criarMundo } from './fixtures';

describe('Personagem', () => {
  it('começa com vida e mana cheias', () => {
    const p = criarHeroi();
    expect(p.vidaAtual).toBe(p.statusFinais().vidaMax);
    expect(p.manaAtual).toBe(p.statusFinais().manaMax);
  });

  it('sobe vários níveis de uma vez, ganha pontos e restaura a vida', () => {
    const p = criarHeroi();
    p.receberDano(50);
    const xp = Personagem.xpParaProximoNivel(1) + Personagem.xpParaProximoNivel(2) + 10;
    expect(p.ganharXp(xp)).toBe(2);
    expect(p.nivel).toBe(3);
    expect(p.xp).toBe(10);
    expect(p.pontosLivres).toBe(2 * PONTOS_POR_NIVEL);
    expect(p.vidaAtual).toBe(p.statusFinais().vidaMax);
  });

  it('distribui pontos e recusa sem pontos', () => {
    const p = criarHeroi();
    expect(p.distribuirPonto('forca').ok).toBe(false);
    p.pontosLivres = 2;
    const vidaAntes = p.vidaAtual;
    expect(p.distribuirPonto('vitalidade', 2).ok).toBe(true);
    expect(p.atributos().vitalidade).toBe(7);
    expect(p.vidaAtual).toBe(vidaAntes + 20);
    expect(p.pontosLivres).toBe(0);
  });

  it('equipa, troca e desequipa usando o inventário', () => {
    const cat = criarCatalogo();
    const p = criarHeroi();
    const ataqueBase = p.statusFinais().ataque;
    p.inventario.adicionar(cat.itens.exigir('espada_ferro'));
    expect(p.equipar('espada_ferro').ok).toBe(true);
    expect(p.statusFinais().ataque).toBe(ataqueBase + 10);
    expect(p.inventario.possui('espada_ferro')).toBe(false);

    expect(p.desequipar('arma').ok).toBe(true);
    expect(p.statusFinais().ataque).toBe(ataqueBase);
    expect(p.inventario.possui('espada_ferro')).toBe(true);
  });

  it('respeita nível mínimo e tipo de item', () => {
    const cat = criarCatalogo();
    const p = criarHeroi();
    p.inventario.adicionar(cat.itens.exigir('espada_lendaria'));
    p.inventario.adicionar(cat.itens.exigir('pocao_vida'));
    expect(p.equipar('espada_lendaria')).toEqual({ ok: false, motivo: 'Requer nível 10.' });
    expect(p.equipar('pocao_vida').ok).toBe(false);
  });

  it('ajusta a vida atual ao tirar um item que aumentava a vida máxima', () => {
    const cat = criarCatalogo();
    const p = criarHeroi();
    p.inventario.adicionar(cat.itens.exigir('elmo_vida'));
    p.equipar('elmo_vida');
    p.restaurarTudo();
    p.desequipar('cabeca');
    expect(p.vidaAtual).toBe(p.statusFinais().vidaMax);
  });

  it('usa consumível e o remove do inventário', () => {
    const cat = criarCatalogo();
    const p = criarHeroi();
    p.inventario.adicionar(cat.itens.exigir('pocao_vida'), 2);
    p.receberDano(50);
    const r = p.usarItem('pocao_vida');
    expect(r.ok && r.efeito?.vidaCurada).toBe(30);
    expect(p.inventario.quantidade('pocao_vida')).toBe(1);
  });

  it('viaja só por conexões existentes', () => {
    const mundo = criarMundo();
    const p = criarHeroi();
    expect(p.viajarPara(mundo, 'caverna').ok).toBe(false);
    expect(p.viajarPara(mundo, 'floresta').ok).toBe(true);
    expect(p.viajarPara(mundo, 'caverna').ok).toBe(true);
    expect(p.localAtualId).toBe('caverna');
  });

  it('salva e carrega preservando tudo', () => {
    const cat = criarCatalogo();
    const p = criarHeroi();
    p.ganharXp(150);
    p.adicionarOuro(40);
    p.inventario.adicionar(cat.itens.exigir('pocao_vida'), 3);
    p.inventario.adicionar(cat.itens.exigir('elmo_vida'));
    p.equipar('elmo_vida');
    p.receberDano(10);

    const json = JSON.parse(JSON.stringify(p.toJSON()));
    const carregado = Personagem.fromJSON(json, cat.itens);
    expect(carregado.toJSON()).toEqual(p.toJSON());
    expect(carregado.statusFinais()).toEqual(p.statusFinais());
  });
});
