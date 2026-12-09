import type { Modificador } from './atributos';

/**
 * Títulos (Fase 2): reconhecimentos do Sistema por feitos concretos. Cada título dá um bônus pequeno e permanente.
 * São recompensas de jogo, não hierarquias da novel; nomes e números são do jogo.
 */
export type CondicaoTitulo =
  /** Um contador de Personagem.estatisticas chegou ao mínimo. */
  | { tipo: 'estatistica'; chave: string; minimo: number }
  /** Total de criaturas derrotadas (todas as espécies). */
  | { tipo: 'derrotas'; minimo: number }
  /** Espécies analisadas a fundo no bestiário. */
  | { tipo: 'analisadas'; minimo: number }
  | { tipo: 'bencao' }
  | { tipo: 'evolucao'; minimo: number };

export interface DadosTitulo {
  id: string;
  nome: string;
  descricao: string;
  condicao: CondicaoTitulo;
  bonus: Omit<Modificador, 'fonte'>[];
}

export const TITULOS: DadosTitulo[] = [
  {
    id: 'sobrevivente', nome: 'Sobrevivente', descricao: 'Sobreviveu sete dias em Aurorus.',
    condicao: { tipo: 'estatistica', chave: 'diasSobrevividos', minimo: 7 }, bonus: [{ alvo: 'vitalidade', tipo: 'plano', valor: 1 }],
  },
  {
    id: 'cacador', nome: 'Caçador', descricao: 'Derrotou vinte criaturas.',
    condicao: { tipo: 'derrotas', minimo: 20 }, bonus: [{ alvo: 'ataque', tipo: 'plano', valor: 2 }],
  },
  {
    id: 'olhar_atento', nome: 'Olhar Atento', descricao: 'Analisou a fundo oito espécies.',
    condicao: { tipo: 'analisadas', minimo: 8 }, bonus: [{ alvo: 'critico', tipo: 'plano', valor: 0.02 }],
  },
  {
    id: 'maos_habeis', nome: 'Mãos Hábeis', descricao: 'Criou dez itens com ofícios.',
    condicao: { tipo: 'estatistica', chave: 'criacoes', minimo: 10 }, bonus: [{ alvo: 'destreza', tipo: 'plano', valor: 1 }],
  },
  {
    id: 'voz_mansa', nome: 'Voz Mansa', descricao: 'Concluiu três negociações com emergentes inteligentes.',
    condicao: { tipo: 'estatistica', chave: 'negociacoes', minimo: 3 }, bonus: [{ alvo: 'inteligencia', tipo: 'plano', valor: 1 }],
  },
  {
    id: 'canal_de_mana', nome: 'Canal de Mana', descricao: 'Conjurou cem magias.',
    condicao: { tipo: 'estatistica', chave: 'conjuracoes', minimo: 100 }, bonus: [{ alvo: 'controle', tipo: 'plano', valor: 2 }],
  },
  {
    id: 'abencoado', nome: 'Abençoado', descricao: 'Recebeu uma Bênção Elemental.',
    condicao: { tipo: 'bencao' }, bonus: [{ alvo: 'manaMax', tipo: 'percentual', valor: 0.1 }],
  },
  {
    id: 'corpo_em_ascensao', nome: 'Corpo em Ascensão', descricao: 'Concluiu a primeira evolução racial.',
    condicao: { tipo: 'evolucao', minimo: 1 }, bonus: [{ alvo: 'vidaMax', tipo: 'percentual', valor: 0.05 }],
  },
  {
    id: 'desafiante', nome: 'Desafiante', descricao: 'Derrotou uma criatura de perigo perigoso ou maior.',
    condicao: { tipo: 'estatistica', chave: 'derrotasPerigosas', minimo: 1 }, bonus: [{ alvo: 'ataque', tipo: 'percentual', valor: 0.05 }],
  },
];

export function obterTitulo(id: string): DadosTitulo | undefined {
  return TITULOS.find((t) => t.id === id);
}
