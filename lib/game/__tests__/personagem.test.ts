import { describe, expect, it } from 'vitest';
import { Personagem } from '../personagem';
import { criarCatalogo, criarHeroi, criarMundo } from './fixtures';

describe('Personagem', () => {
  it('transmigrador nasce com os atributos da raça, 0 pontos e vida cheia com bônus raciais', () => {
    const p = Personagem.criarTransmigrador({
      id: 'x', nome: 'X', racaId: 'anjo', afinidades: { primaria: 'luz' }, habilidadeEspecialId: 'analise', localAtualId: 'clareira',
    });
    expect(p.atributos()).toEqual({ forca: 3, destreza: 3, inteligencia: 4, vitalidade: 4 });
    expect(p.pontos).toBe(0);
    expect(p.vidaAtual).toBe(p.statusFinais().vidaMax);
    expect(p.statusFinais().vidaMax).toBe(Math.floor((50 + 40 + 5) * 1.1));
  });

  it('atributos sobem por estímulo, não por distribuição', () => {
    const p = criarHeroi();
    expect(p.registrarEstimulo('forca', Personagem.estimuloParaSubir(5) - 1)).toBe(0);
    expect(p.registrarEstimulo('forca', 1)).toBe(1);
    expect(p.atributos().forca).toBe(6);
  });

  it('estímulo para no limite natural da raça', () => {
    const p = criarHeroi({ atributos: { forca: 30 } });
    expect(p.limiteAtributo('forca')).toBe(30);
    expect(p.registrarEstimulo('forca', 1000)).toBe(0);
    expect(p.atributos().forca).toBe(30);
  });

  it('Corpo Adaptável eleva o limite e acelera o estímulo', () => {
    const p = criarHeroi({ habilidadeEspecial: { id: 'corpo_adaptavel', nivel: 1, maestria: 0 } });
    expect(p.limiteAtributo('forca')).toBe(33);
    expect(p.registrarEstimulo('forca', Math.ceil(Personagem.estimuloParaSubir(5) / 1.5))).toBe(1);
  });

  it('sobe vários níveis de uma vez e restaura a vida', () => {
    const p = criarHeroi({ racaId: 'elfo' });
    p.receberDano(50);
    const xp = Personagem.xpParaProximoNivel(1) + Personagem.xpParaProximoNivel(2) + 10;
    expect(p.ganharXp(xp)).toBe(2);
    expect(p.nivel).toBe(3);
    expect(p.xp).toBe(10);
    expect(p.vidaAtual).toBe(p.statusFinais().vidaMax);
  });

  it('trava no nível 100 até concluir o Despertar', () => {
    const p = criarHeroi({ racaId: 'elfo', nivel: 100 });
    expect(p.despertarPendente).toBe(true);
    expect(p.ganharXp(10_000_000)).toBe(0);
    expect(p.nivel).toBe(100);
    expect(p.xp).toBe(Personagem.xpParaProximoNivel(100));
    expect(p.concluirDespertar().ok).toBe(true);
    expect(p.nivel).toBe(101);
    expect(p.limiteAtributo('forca')).toBe(30);
  });

  it('compra livro com pontos, exige fundamentos e não compra duas vezes', () => {
    const cat = criarCatalogo();
    const p = criarHeroi();
    const sombras = cat.livros.exigir('livro_sombras');
    p.ganharPontos(50);
    expect(p.comprarLivro(sombras)).toEqual({ ok: false, motivo: 'Faltam fundamentos pertinentes.' });
    expect(p.comprarLivro(cat.livros.exigir('livro_mana')).ok).toBe(true);
    expect(p.maestriaDe('projetil_mana')).toBe(0);
    expect(p.comprarLivro(sombras).ok).toBe(true);
    expect(p.pontos).toBe(20);
    expect(p.comprarLivro(sombras).ok).toBe(false);
  });

  it('maestria sobe com a prática e desacelera', () => {
    const p = criarHeroi({ racaId: 'elfo' });
    p.aprender('projetil_mana');
    const primeiro = p.praticar('projetil_mana');
    expect(primeiro).toBe(2);
    p.tecnicas.projetil_mana = 90;
    expect(p.praticar('projetil_mana')).toBeCloseTo(0.25);
  });

  it('privação causa fraqueza física', () => {
    const p = criarHeroi();
    const forca = p.statusFinais().forca;
    p.alterarNecessidade('sede', -200);
    expect(p.emPrivacao).toBe(true);
    expect(p.statusFinais().forca).toBeLessThan(forca);
  });

  it('comer sacia e hidrata', () => {
    const cat = criarCatalogo();
    const p = criarHeroi();
    p.alterarNecessidade('fome', -50);
    p.alterarNecessidade('sede', -50);
    p.inventario.adicionar(cat.itens.exigir('fruta'));
    expect(p.usarItem('fruta').ok).toBe(true);
    expect(p.necessidades).toMatchObject({ fome: 70, sede: 60 });
  });

  it('equipa, troca e desequipa usando o inventário', () => {
    const cat = criarCatalogo();
    const p = criarHeroi();
    const ataqueBase = p.statusFinais().ataque;
    p.inventario.adicionar(cat.itens.exigir('espada_ferro'));
    expect(p.equipar('espada_ferro').ok).toBe(true);
    expect(p.statusFinais().ataque).toBe(ataqueBase + 10);
    expect(p.desequipar('arma').ok).toBe(true);
    expect(p.statusFinais().ataque).toBe(ataqueBase);
  });

  it('respeita nível mínimo e tipo de item', () => {
    const cat = criarCatalogo();
    const p = criarHeroi();
    p.inventario.adicionar(cat.itens.exigir('espada_lendaria'));
    p.inventario.adicionar(cat.itens.exigir('pocao_vida'));
    expect(p.equipar('espada_lendaria')).toEqual({ ok: false, motivo: 'Requer nível 10.' });
    expect(p.equipar('pocao_vida').ok).toBe(false);
  });

  it('viaja só por conexões existentes', () => {
    const mundo = criarMundo();
    const p = criarHeroi();
    expect(p.viajarPara(mundo, 'rio').ok).toBe(false);
    expect(p.viajarPara(mundo, 'floresta').ok).toBe(true);
    expect(p.viajarPara(mundo, 'rio').ok).toBe(true);
  });

  it('salva e carrega preservando tudo', () => {
    const cat = criarCatalogo();
    const p = criarHeroi({ racaId: 'dragao' });
    p.ganharXp(150);
    p.ganharPontos(40);
    p.aprender('caca');
    p.registrarEstimulo('forca', 4);
    p.registrarObservacao('lobo', true);
    p.alterarNecessidade('fome', -30);
    p.lesionado = true;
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
