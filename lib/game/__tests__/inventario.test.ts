import { describe, expect, it } from 'vitest';
import { Inventario } from '../inventario';
import { criarCatalogo } from './fixtures';

const cat = criarCatalogo();
const pocao = cat.itens.exigir('pocao_vida'); // maxPilha 5
const espada = cat.itens.exigir('espada_ferro'); // não empilha

describe('Inventario', () => {
  it('empilha até o limite e abre novos espaços', () => {
    const inv = new Inventario(3);
    expect(inv.adicionar(pocao, 7)).toBe(true);
    expect(inv.espacosUsados).toBe(2);
    expect(inv.quantidade('pocao_vida')).toBe(7);
  });

  it('recusa por inteiro o que não cabe', () => {
    const inv = new Inventario(2);
    inv.adicionar(espada);
    expect(inv.adicionar(pocao, 6)).toBe(false);
    expect(inv.quantidade('pocao_vida')).toBe(0);
    expect(inv.adicionar(pocao, 5)).toBe(true);
  });

  it('remove e libera espaços vazios', () => {
    const inv = new Inventario(3);
    inv.adicionar(pocao, 7);
    expect(inv.remover('pocao_vida', 3)).toBe(true);
    expect(inv.espacosUsados).toBe(1);
    expect(inv.quantidade('pocao_vida')).toBe(4);
    expect(inv.remover('pocao_vida', 10)).toBe(false);
  });

  it('serializa só ids e quantidades', () => {
    const inv = new Inventario(5);
    inv.adicionar(pocao, 2);
    inv.adicionar(espada);
    const json = inv.toJSON();
    expect(json.espacos).toEqual([
      { itemId: 'pocao_vida', quantidade: 2 },
      { itemId: 'espada_ferro', quantidade: 1 },
    ]);
    expect(Inventario.fromJSON(json, cat.itens).toJSON()).toEqual(json);
  });
});
