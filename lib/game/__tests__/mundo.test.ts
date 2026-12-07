import { describe, expect, it } from 'vitest';
import { Catalogo, Inimigo, Mundo, rngFixo } from '../index';
import { criarMundo, lobo } from './fixtures';

describe('Local e Mundo', () => {
  it('cidade é segura e não tem encontros', () => {
    const vila = criarMundo().obter('vila')!;
    expect(vila.seguro).toBe(true);
    expect(vila.sortearEncontro(rngFixo(0))).toBeNull();
  });

  it('sorteia encontro conforme a chance', () => {
    const floresta = criarMundo().obter('floresta')!;
    expect(floresta.sortearEncontro(rngFixo(0))).toBe('lobo');
  });

  it('rejeita conexão para local inexistente', () => {
    expect(() => new Mundo([{ id: 'a', nome: 'A', tipo: 'campo', conexoes: ['b'] }])).toThrow(/inexistente/);
  });

  it('catálogo rejeita loot com item inexistente', () => {
    expect(() => new Catalogo({ inimigos: [lobo] })).toThrow(/pele_lobo/);
  });
});

describe('Inimigo', () => {
  it('cada instância tem id próprio e guarda o modelo', () => {
    const a = new Inimigo(lobo);
    const b = new Inimigo(lobo);
    expect(a.id).not.toBe(b.id);
    expect(a.modeloId).toBe('lobo');
  });

  it('covarde tenta fugir com pouca vida', () => {
    const covarde = new Inimigo({ ...lobo, comportamento: 'covarde' });
    covarde.receberDano(covarde.vidaAtual - 1);
    expect(covarde.escolherAcao(rngFixo(0))).toEqual({ tipo: 'fugir' });
    expect(new Inimigo(lobo).escolherAcao(rngFixo(0))).toEqual({ tipo: 'atacar' });
  });

  it('gera recompensa com loot', () => {
    expect(new Inimigo(lobo).gerarRecompensa(rngFixo(0))).toEqual({
      xp: 120, ouro: 3, itens: [{ itemId: 'pele_lobo', quantidade: 2 }],
    });
  });
});
