import { describe, expect, it } from 'vitest';
import { Batalha, calcularAtaque, Criatura, rngComSemente, rngFixo, valorBasePontos } from '../index';
import { coelho, criarCatalogo, criarHeroi, espirito, lobo } from './fixtures';

describe('calcularAtaque', () => {
  it('esquiva zera o dano', () => {
    expect(calcularAtaque(criarHeroi(), new Criatura(lobo), rngFixo(0))).toEqual({ dano: 0, critico: false, esquivou: true });
  });

  it('sem esquiva nem crítico: ataque menos metade da defesa', () => {
    const r = calcularAtaque(criarHeroi(), new Criatura(lobo), rngFixo(0.99, 0.5, 0.99));
    expect(r).toEqual({ dano: 15, critico: false, esquivou: false });
  });

  it('multiplicador de dano (ponto fraco) e crítico extra', () => {
    expect(calcularAtaque(criarHeroi(), new Criatura(lobo), rngFixo(0.99, 0.5, 0.99), { multiplicadorDano: 1.2 }).dano).toBe(18);
    expect(calcularAtaque(criarHeroi(), new Criatura(lobo), rngFixo(0.99, 0.5, 0.5), { bonusCritico: 0.5 }).critico).toBe(true);
  });
});

describe('Batalha', () => {
  it('vitória entrega XP, pontos pelo perigo e só as partes que se sabe aproveitar', () => {
    const heroi = criarHeroi({ racaId: 'elfo' });
    const c = new Criatura(lobo);
    const b = new Batalha(heroi, [c], criarCatalogo(), rngComSemente(42));
    while (b.estado === 'em_andamento') b.executarTurno({ tipo: 'atacar', alvoId: c.id });
    expect(b.estado).toBe('vitoria');
    expect(heroi.pontos).toBe(valorBasePontos('comum'));
    expect(heroi.inventario.quantidade('carne')).toBe(1);
    expect(heroi.inventario.quantidade('pele_lobo')).toBe(0);
    expect(heroi.bestiario.lobo.derrotadas).toBe(1);
  });

  it('atacar e apanhar geram estímulo nos atributos', () => {
    const heroi = criarHeroi();
    const c = new Criatura(lobo);
    const b = new Batalha(heroi, [c], criarCatalogo(), rngFixo(0.99, 0.5, 0.99));
    b.executarTurno({ tipo: 'atacar', alvoId: c.id });
    expect(heroi.estimulos.forca).toBeGreaterThan(0);
  });

  it('derrota quando o personagem cai', () => {
    const heroi = criarHeroi();
    heroi.receberDano(heroi.vidaAtual - 1);
    const forte = new Criatura({ ...lobo, atributos: { forca: 50, vitalidade: 50 } });
    const b = new Batalha(heroi, [forte], criarCatalogo(), rngFixo(0.99, 0.5, 0.99));
    b.executarTurno({ tipo: 'atacar', alvoId: forte.id });
    expect(b.estado).toBe('derrota');
  });

  it('fugir de uma presa sempre funciona e não dá recompensa', () => {
    const heroi = criarHeroi();
    const b = new Batalha(heroi, [new Criatura(coelho)], criarCatalogo(), rngFixo(0.99));
    b.executarTurno({ tipo: 'fugir' });
    expect(b.estado).toBe('fuga');
    expect(heroi.pontos).toBe(0);
  });

  it('defender reduz o dano à metade', () => {
    const c = new Criatura({ ...lobo, atributos: { forca: 20 } });
    const h1 = criarHeroi();
    new Batalha(h1, [c], criarCatalogo(), rngFixo(0.99, 0.5, 0.99)).executarTurno({ tipo: 'defender' });
    const c2 = new Criatura({ ...lobo, atributos: { forca: 20 } });
    const h2 = criarHeroi();
    new Batalha(h2, [c2], criarCatalogo(), rngFixo(0.99, 0.5, 0.99, 0.99, 0.5, 0.99)).executarTurno({ tipo: 'observar', alvoId: c2.id });
    const perdaDefendendo = h1.statusFinais().vidaMax - h1.vidaAtual;
    const perdaNormal = h2.statusFinais().vidaMax - h2.vidaAtual;
    expect(perdaDefendendo).toBe(Math.ceil(perdaNormal / 2));
  });

  it('golpes físicos não ferem seres imateriais; a arma de mana do Armado, sim', () => {
    const heroi = criarHeroi();
    const c = new Criatura(espirito);
    const b = new Batalha(heroi, [c], criarCatalogo(), rngFixo(0.99, 0.5, 0.99));
    const [ataque] = b.executarTurno({ tipo: 'atacar', alvoId: c.id });
    expect(ataque).toMatchObject({ tipo: 'ataque', dano: 0, imaterial: true });
    const c2 = new Criatura(espirito);
    const b2 = new Batalha(criarHeroi(), [c2], criarCatalogo(), rngFixo(0.99, 0.5, 0.99));
    b2.executarTurno({ tipo: 'habilidade' });
    expect(b2.comArmaConjurada).toBe(true);
    if (b2.estado === 'em_andamento') {
      const ev = b2.executarTurno({ tipo: 'atacar', alvoId: c2.id });
      expect(ev[0]).toMatchObject({ tipo: 'ataque' });
      expect((ev[0] as { dano: number }).dano).toBeGreaterThan(0);
    }
  });

  it('conjurar gasta mana com desconto de afinidade e pode causar dano', () => {
    const heroi = criarHeroi({ atributos: { inteligencia: 10 } });
    heroi.aprender('projetil_sombras');
    const c = new Criatura({ ...lobo, atributos: { vitalidade: 20 } });
    const b = new Batalha(heroi, [c], criarCatalogo(), rngFixo(0.99, 0.5, 0.99));
    const manaAntes = heroi.manaAtual;
    const [ev] = b.executarTurno({ tipo: 'conjurar', magiaId: 'projetil_sombras', alvoId: c.id });
    expect(ev).toMatchObject({ tipo: 'magia', custo: 7, descontrole: false });
    expect((ev as { dano: number }).dano).toBeGreaterThan(0);
    expect(heroi.manaAtual).toBeLessThan(manaAntes);
  });

  it('vampiro paga a mana que falta com sangue (Hemomancia)', () => {
    const v = criarHeroi({ racaId: 'vampiro', atributos: { inteligencia: 10, vitalidade: 5 }, manaAtual: 0 });
    v.aprender('projetil_mana');
    const c = new Criatura({ ...lobo, atributos: { vitalidade: 20 } });
    const b = new Batalha(v, [c], criarCatalogo(), rngFixo(0.99, 0.5, 0.99));
    const [ev] = b.executarTurno({ tipo: 'conjurar', magiaId: 'projetil_mana', alvoId: c.id });
    expect(ev).toMatchObject({ tipo: 'magia', vidaPaga: 12 });
    expect(() => new Batalha(criarHeroi({ manaAtual: 0 }), [new Criatura(lobo)], criarCatalogo()).executarTurno({ tipo: 'conjurar', magiaId: 'projetil_mana', alvoId: 'x' })).toThrow();
  });

  it('não aceita ação depois do fim', () => {
    const b = new Batalha(criarHeroi(), [new Criatura(coelho)], criarCatalogo(), rngFixo(0));
    b.executarTurno({ tipo: 'fugir' });
    expect(() => b.executarTurno({ tipo: 'fugir' })).toThrow();
  });
});
