import { describe, expect, it } from 'vitest';
import { Catalogo, Criatura, Mundo, rngFixo } from '../index';
import { criarMundo, lobo } from './fixtures';

describe('Local e Mundo', () => {
  it('sem chance de encontro, nada aparece', () => {
    const clareira = criarMundo().obter('clareira')!;
    expect(clareira.sortearEncontro(rngFixo(0), () => 1)).toBeNull();
  });

  it('sorteia encontro conforme a população atual', () => {
    const floresta = criarMundo().obter('floresta')!;
    expect(floresta.sortearEncontro(rngFixo(0), () => 2)).toBe('lobo');
    expect(floresta.sortearEncontro(rngFixo(0), () => 0)).toBeNull();
  });

  it('rejeita conexão para local inexistente', () => {
    expect(() => new Mundo([{ id: 'a', nome: 'A', bioma: 'campo', conexoes: ['b'] }])).toThrow(/inexistente/);
  });

  it('catálogo rejeita parte com item inexistente', () => {
    expect(() => new Catalogo({ criaturas: [lobo] })).toThrow(/carne/);
  });
});

describe('Criatura', () => {
  it('cada instância tem id próprio e guarda o modelo', () => {
    const a = new Criatura(lobo);
    const b = new Criatura(lobo);
    expect(a.id).not.toBe(b.id);
    expect(a.modeloId).toBe('lobo');
  });

  it('presa foge quando ferida; predador segue atacando', () => {
    const presa = new Criatura({ ...lobo, comportamento: 'presa' });
    presa.receberDano(presa.vidaAtual - 1);
    expect(presa.escolherAcao(rngFixo(0))).toEqual({ tipo: 'fugir' });
    expect(new Criatura(lobo).escolherAcao(rngFixo(0))).toEqual({ tipo: 'atacar' });
  });

  it('vida própria da espécie substitui a fórmula padrão', () => {
    const c = new Criatura({ ...lobo, vida: 14 });
    expect(c.statusFinais().vidaMax).toBe(14);
    expect(c.vidaAtual).toBe(14);
  });

  it('só extrai partes que exigem técnica de quem a conhece', () => {
    const c = new Criatura(lobo);
    expect(c.extrairPartes(rngFixo(0), () => false)).toEqual([{ itemId: 'carne', quantidade: 1 }]);
    expect(c.extrairPartes(rngFixo(0), () => true)).toHaveLength(2);
  });
});
