import { describe, expect, it } from 'vitest';
import { Batalha, calcularAtaque, Inimigo, rngComSemente, rngFixo } from '../index';
import { criarCatalogo, criarHeroi, lobo } from './fixtures';

describe('calcularAtaque', () => {
  it('esquiva zera o dano', () => {
    expect(calcularAtaque(criarHeroi(), new Inimigo(lobo), rngFixo(0))).toEqual({ dano: 0, critico: false, esquivou: true });
  });

  it('sem esquiva nem crítico: ataque menos metade da defesa', () => {
    // rng 0.99: não esquiva, variação ~1.1, não critica. Herói ataque 15, lobo defesa 1.
    const r = calcularAtaque(criarHeroi(), new Inimigo(lobo), rngFixo(0.99, 0.5, 0.99));
    expect(r).toEqual({ dano: 15, critico: false, esquivou: false });
  });

  it('crítico multiplica o dano', () => {
    const r = calcularAtaque(criarHeroi(), new Inimigo(lobo), rngFixo(0.99, 0.5, 0));
    expect(r.critico).toBe(true);
    expect(r.dano).toBe(22);
  });
});

describe('Batalha', () => {
  it('luta até a vitória e entrega XP, ouro e loot', () => {
    const heroi = criarHeroi();
    const inimigo = new Inimigo(lobo);
    const batalha = new Batalha(heroi, [inimigo], criarCatalogo(), rngComSemente(42));
    while (batalha.estado === 'em_andamento') batalha.executarTurno({ tipo: 'atacar', alvoId: inimigo.id });

    expect(batalha.estado).toBe('vitoria');
    const fim = batalha.log.at(-1);
    expect(fim?.tipo).toBe('fim');
    expect(heroi.nivel).toBe(2);
    expect(heroi.ouro).toBe(3);
    expect(heroi.inventario.quantidade('pele_lobo')).toBe(2);
  });

  it('derrota quando o personagem morre', () => {
    const heroi = criarHeroi();
    heroi.receberDano(heroi.vidaAtual - 1);
    const forte = new Inimigo({ ...lobo, atributos: { forca: 50, vitalidade: 50 } });
    const batalha = new Batalha(heroi, [forte], criarCatalogo(), rngFixo(0.99, 0.5, 0.99));
    batalha.executarTurno({ tipo: 'atacar', alvoId: forte.id });
    expect(batalha.estado).toBe('derrota');
    expect(batalha.log.some((e) => e.tipo === 'derrotado' && e.entidadeId === heroi.id)).toBe(true);
  });

  it('fuga bem-sucedida encerra sem recompensa', () => {
    const heroi = criarHeroi();
    const batalha = new Batalha(heroi, [new Inimigo(lobo)], criarCatalogo(), rngFixo(0));
    const eventos = batalha.executarTurno({ tipo: 'fugir' });
    expect(batalha.estado).toBe('fuga');
    expect(eventos).toContainEqual({ tipo: 'fim', estado: 'fuga' });
    expect(heroi.ouro).toBe(0);
  });

  it('usar item gasta o turno e o inimigo ainda age', () => {
    const cat = criarCatalogo();
    const heroi = criarHeroi();
    heroi.inventario.adicionar(cat.itens.exigir('pocao_vida'));
    heroi.receberDano(40);
    const batalha = new Batalha(heroi, [new Inimigo(lobo)], cat, rngFixo(0.99, 0.5, 0.99));
    const eventos = batalha.executarTurno({ tipo: 'usarItem', itemId: 'pocao_vida' });
    expect(eventos.map((e) => e.tipo)).toEqual(['itemUsado', 'ataque']);
  });

  it('não aceita ação depois do fim', () => {
    const batalha = new Batalha(criarHeroi(), [new Inimigo(lobo)], criarCatalogo(), rngFixo(0));
    batalha.executarTurno({ tipo: 'fugir' });
    expect(() => batalha.executarTurno({ tipo: 'fugir' })).toThrow();
  });
});
