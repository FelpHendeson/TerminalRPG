import { describe, expect, it } from 'vitest';
import { calcularStatus, criarAtributos, LIMITE_CRITICO } from '../atributos';

describe('calcularStatus', () => {
  it('deriva status a partir dos atributos e do nível', () => {
    const s = calcularStatus(criarAtributos({ forca: 5, destreza: 5, inteligencia: 2, vitalidade: 5 }), 1);
    expect(s.vidaMax).toBe(105);
    expect(s.manaMax).toBe(32);
    expect(s.ataque).toBe(15);
    expect(s.defesa).toBe(7);
    expect(s.critico).toBeCloseTo(0.1);
    expect(s.esquiva).toBeCloseTo(0.045);
  });

  it('aplica modificador plano em atributo base antes de derivar', () => {
    const s = calcularStatus(criarAtributos({ forca: 5 }), 1, [{ alvo: 'forca', tipo: 'plano', valor: 5 }]);
    expect(s.forca).toBe(10);
    expect(s.ataque).toBe(25);
  });

  it('aplica percentual depois do plano no status derivado', () => {
    const s = calcularStatus(criarAtributos(), 1, [
      { alvo: 'ataque', tipo: 'plano', valor: 5 },
      { alvo: 'ataque', tipo: 'percentual', valor: 1 },
    ]);
    expect(s.ataque).toBe(20); // (5 + 5) * 2
  });

  it('limita crítico ao teto', () => {
    expect(calcularStatus(criarAtributos({ destreza: 500 }), 1).critico).toBe(LIMITE_CRITICO);
  });
});
