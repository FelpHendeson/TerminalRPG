/**
 * Loja do Sistema (cânone, fonte 01): livros comprados com pontos têm assimilação assistida.
 * O livro ensina a técnica com maestria 0; o domínio vem da prática. Não substitui força, mana ou julgamento.
 */
export const CATEGORIAS_LIVRO = ['sobrevivencia', 'magia', 'combate', 'oficios'] as const;
export type CategoriaLivro = (typeof CATEGORIAS_LIVRO)[number];

export const NOMES_CATEGORIA_LIVRO: Record<CategoriaLivro, string> = {
  sobrevivencia: 'Sobrevivência',
  magia: 'Magia',
  combate: 'Combate',
  oficios: 'Ofícios',
};

export interface DadosLivro {
  id: string;
  nome: string;
  categoria: CategoriaLivro;
  /** Aba de magia (1 a 10), só para livros de magia. */
  aba?: number;
  preco: number;
  descricao: string;
  /** Técnicas (ou magias) que o livro ensina. */
  tecnicas: string[];
  /** Técnicas que precisam ser conhecidas antes (fundamentos pertinentes). */
  requisitos?: string[];
  /** Nível mínimo para assimilar (abas mais altas exigem um corpo e uma alma mais preparados). */
  nivelMinimo?: number;
}
