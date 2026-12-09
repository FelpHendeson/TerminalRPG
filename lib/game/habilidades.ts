/**
 * Habilidades (cânone, fonte 01): nível = o que a habilidade faz; maestria = quão bem é empregada.
 * Cada transmigrador recebe uma Habilidade Especial central, nascida da própria individualidade.
 * Habilidade Especial não é exclusiva no mundo: pessoas diferentes podem ter capacidades parecidas.
 * Técnicas (magias, esgrima, sobrevivência...) vêm de livros ou treino e também têm maestria.
 */

export type EfeitoHabilidadeEspecial = 'analise' | 'armado' | 'folego_interior' | 'corpo_adaptavel';

export interface DadosHabilidadeEspecial {
  id: EfeitoHabilidadeEspecial;
  nome: string;
  descricao: string;
  /** O que faz no jogo, em uma frase para a interface. */
  efeitoNoJogo: string;
  /** true se é usada como ação em combate. */
  ativa: boolean;
  custoMana?: number;
}

export const HABILIDADES_ESPECIAIS: DadosHabilidadeEspecial[] = [
  {
    id: 'analise',
    nome: 'Análise',
    descricao:
      'Integra percepção, memórias e assistência do Sistema para interpretar o que você observa. Não é onisciente: trabalha com os dados que tem.',
    efeitoNoJogo:
      'Observar revela atributos e ponto fraco da criatura (+15% de dano contra ela) e rende o dobro de experiência por observação.',
    ativa: false,
  },
  {
    id: 'armado',
    nome: 'Armado',
    descricao: 'Conjura equipamentos de mana pura. O que é conjurado desaparece quando a sustentação acaba.',
    efeitoNoJogo: 'Em combate, conjura uma arma de mana que soma ataque até o fim da luta.',
    ativa: true,
    custoMana: 8,
  },
  {
    id: 'folego_interior',
    nome: 'Fôlego Interior',
    descricao: 'Sua mana circula com uma calma que parece natural. Você se recompõe onde outros desabam.',
    efeitoNoJogo: 'Dobra a recuperação de mana por turno e o descanso rende mais energia.',
    ativa: false,
  },
  {
    id: 'corpo_adaptavel',
    nome: 'Corpo Adaptável',
    descricao: 'O corpo reconstruído aprende depressa com cada esforço e ferimento.',
    efeitoNoJogo: 'Estímulos de treino valem 50% a mais e os limites de atributo da raça sobem 10%.',
    ativa: false,
  },
];

export function obterHabilidadeEspecial(id: string): DadosHabilidadeEspecial {
  const h = HABILIDADES_ESPECIAIS.find((x) => x.id === id);
  if (!h) throw new Error(`Habilidade Especial desconhecida: ${id}`);
  return h;
}

export const MAESTRIA_MAXIMA = 100;

/** Quanto a maestria sobe num uso: rende mais no começo e desacelera perto do domínio. */
export function ganhoMaestria(atual: number, multiplicador = 1): number {
  const base = Math.max(0.25, 2 * (1 - atual / MAESTRIA_MAXIMA));
  return Math.min(MAESTRIA_MAXIMA - atual, base * multiplicador);
}

export interface BonusMaestria {
  custo: number;
  potencia: number;
  falha: number;
}

/** Efeito da maestria: até -30% de custo, +50% de potência e -20 pontos percentuais de falha em 100. */
export function bonusMaestria(maestria: number): BonusMaestria {
  const m = Math.max(0, Math.min(MAESTRIA_MAXIMA, maestria));
  return { custo: 1 - m * 0.003, potencia: 1 + m * 0.005, falha: -m * 0.002 };
}

export type CategoriaTecnica = 'magia' | 'sobrevivencia' | 'combate' | 'oficio' | 'racial';

/** Técnica aprendida (por livro ou outro meio). Magias têm também um DadosMagia com o mesmo id. */
export interface DadosTecnica {
  id: string;
  nome: string;
  categoria: CategoriaTecnica;
  descricao: string;
}
