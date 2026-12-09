import { Catalogo, Mundo, Personagem, type DadosCriatura, type DadosItem, type DadosLocal, type DadosPersonagem } from '../index';

export const itens: DadosItem[] = [
  { id: 'espada_ferro', tipo: 'equipamento', nome: 'Espada de ferro', slot: 'arma', valor: 50,
    bonus: [{ alvo: 'ataque', tipo: 'plano', valor: 10 }] },
  { id: 'espada_lendaria', tipo: 'equipamento', nome: 'Espada lendária', slot: 'arma', nivelMinimo: 10,
    bonus: [{ alvo: 'forca', tipo: 'plano', valor: 20 }] },
  { id: 'elmo_vida', tipo: 'equipamento', nome: 'Elmo da vida', slot: 'cabeca',
    bonus: [{ alvo: 'vidaMax', tipo: 'percentual', valor: 0.5 }] },
  { id: 'pocao_vida', tipo: 'consumivel', nome: 'Poção de vida', maxPilha: 5, efeitos: [{ tipo: 'curarVida', valor: 30 }] },
  { id: 'fruta', tipo: 'consumivel', nome: 'Fruta', efeitos: [{ tipo: 'saciar', valor: 20 }, { tipo: 'hidratar', valor: 10 }] },
  { id: 'pele_lobo', tipo: 'material', nome: 'Pele de lobo' },
  { id: 'carne', tipo: 'consumivel', nome: 'Carne', efeitos: [{ tipo: 'saciar', valor: 40 }] },
];

export const lobo: DadosCriatura = {
  id: 'lobo', nome: 'Lobo', descricao: 'Um lobo.', origem: 'nativa_material', perigo: 'comum', comportamento: 'predador',
  nivel: 1, atributos: { forca: 2, vitalidade: 0 }, xp: 60,
  partes: [{ itemId: 'carne', min: 1, max: 1 }, { itemId: 'pele_lobo', min: 2, max: 2, exigeTecnica: 'caca' }],
};

export const coelho: DadosCriatura = {
  id: 'coelho', nome: 'Coelho', descricao: 'Arisco.', origem: 'nativa_material', perigo: 'insignificante', comportamento: 'presa',
  nivel: 1, atributos: { forca: 1, destreza: 2 }, xp: 5,
};

export const espirito: DadosCriatura = {
  id: 'espirito', nome: 'Espírito', descricao: 'Luz.', origem: 'nativa_espiritual', perigo: 'comum', comportamento: 'passiva',
  nivel: 1, atributos: {}, xp: 10, imaterial: true,
};

export const locais: DadosLocal[] = [
  { id: 'clareira', nome: 'Clareira', bioma: 'clareira', conexoes: ['floresta'], chanceEncontro: 0, abrigoNatural: true,
    coleta: [{ itemId: 'fruta', peso: 1 }] },
  { id: 'floresta', nome: 'Floresta', bioma: 'floresta', conexoes: ['clareira', 'rio'], chanceEncontro: 1, agua: false,
    populacoes: [{ criaturaId: 'lobo', peso: 1, maximo: 2, recuperacaoPorDia: 1 }] },
  { id: 'rio', nome: 'Rio', bioma: 'rio', conexoes: ['floresta'], agua: true, chanceEncontro: 0 },
];

export const criarCatalogo = () =>
  new Catalogo({
    itens,
    criaturas: [lobo, coelho, espirito],
    tecnicas: [
      { id: 'caca', nome: 'Caça', categoria: 'sobrevivencia', descricao: '' },
      { id: 'projetil_mana', nome: 'Projétil de Mana', categoria: 'magia', descricao: '' },
      { id: 'projetil_sombras', nome: 'Projétil de Sombras', categoria: 'magia', descricao: '' },
    ],
    magias: [
      { id: 'projetil_mana', nome: 'Projétil de Mana', aba: 1, elemento: 'neutro', custo: 6, potencia: 9, descricao: '' },
      { id: 'projetil_sombras', nome: 'Projétil de Sombras', aba: 1, elemento: 'sombras', custo: 8, potencia: 13, descricao: '' },
    ],
    livros: [
      { id: 'livro_mana', nome: 'Fundamentos', categoria: 'magia', aba: 1, preco: 10, descricao: '', tecnicas: ['projetil_mana'] },
      { id: 'livro_sombras', nome: 'Sombras', categoria: 'magia', aba: 1, preco: 20, descricao: '', tecnicas: ['projetil_sombras'], requisitos: ['projetil_mana'] },
    ],
  });
export const criarMundo = () => new Mundo(locais);

export const criarHeroi = (extra: Partial<DadosPersonagem> = {}) =>
  new Personagem({
    id: 'heroi', nome: 'Herói', racaId: 'humano', localAtualId: 'clareira',
    afinidades: { primaria: 'sombras', incompativel: 'luz' },
    habilidadeEspecial: { id: 'armado', nivel: 1, maestria: 0 },
    atributos: { forca: 5, destreza: 5, inteligencia: 2, vitalidade: 5 },
    ...extra,
  });
