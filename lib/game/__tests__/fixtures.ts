import { Catalogo, Mundo, Personagem, type DadosInimigo, type DadosItem, type DadosLocal } from '../index';

export const itens: DadosItem[] = [
  { id: 'espada_ferro', tipo: 'equipamento', nome: 'Espada de ferro', slot: 'arma', valor: 50,
    bonus: [{ alvo: 'ataque', tipo: 'plano', valor: 10 }] },
  { id: 'espada_lendaria', tipo: 'equipamento', nome: 'Espada lendária', slot: 'arma', nivelMinimo: 10,
    bonus: [{ alvo: 'forca', tipo: 'plano', valor: 20 }] },
  { id: 'elmo_vida', tipo: 'equipamento', nome: 'Elmo da vida', slot: 'cabeca',
    bonus: [{ alvo: 'vidaMax', tipo: 'percentual', valor: 0.5 }] },
  { id: 'pocao_vida', tipo: 'consumivel', nome: 'Poção de vida', maxPilha: 5, efeitos: [{ tipo: 'curarVida', valor: 30 }] },
  { id: 'pele_lobo', tipo: 'material', nome: 'Pele de lobo' },
];

export const lobo: DadosInimigo = {
  id: 'lobo', nome: 'Lobo', nivel: 1, tipo: 'fera', atributos: { forca: 2, vitalidade: 0 },
  xp: 120, ouro: { min: 3, max: 3 }, loot: [{ itemId: 'pele_lobo', chance: 1, min: 2, max: 2 }],
};

export const locais: DadosLocal[] = [
  { id: 'vila', nome: 'Vila', tipo: 'cidade', conexoes: ['floresta'] },
  { id: 'floresta', nome: 'Floresta', tipo: 'campo', conexoes: ['vila', 'caverna'], chanceEncontro: 1,
    encontros: [{ inimigoId: 'lobo', peso: 1 }] },
  { id: 'caverna', nome: 'Caverna', tipo: 'masmorra', conexoes: ['floresta'] },
];

export const criarCatalogo = () => new Catalogo({ itens, inimigos: [lobo] });
export const criarMundo = () => new Mundo(locais);
export const criarHeroi = () =>
  new Personagem({ id: 'heroi', nome: 'Herói', localAtualId: 'vila', atributos: { forca: 5, destreza: 5, inteligencia: 2, vitalidade: 5 } });
