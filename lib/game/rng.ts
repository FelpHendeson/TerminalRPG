/**
 * Gerador de números aleatórios injetável. Retorna um número em [0, 1).
 * Toda lógica que depende de sorte recebe um Rng, para que os testes sejam previsíveis.
 */
export type Rng = () => number;

export const rngPadrao: Rng = Math.random;

/** Rng determinístico (mulberry32): mesma semente, mesma sequência. */
export function rngComSemente(semente: number): Rng {
  let estado = semente >>> 0;
  return () => {
    estado = (estado + 0x6d2b79f5) >>> 0;
    let t = estado;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Rng que devolve sempre os valores dados, em ciclo. Útil em testes. */
export function rngFixo(...valores: number[]): Rng {
  let i = 0;
  return () => valores[i++ % valores.length];
}

/** Inteiro entre min e max, inclusivos. */
export function inteiroEntre(rng: Rng, min: number, max: number): number {
  return min + Math.floor(rng() * (max - min + 1));
}

/** true com a probabilidade dada (0 a 1). */
export function chance(rng: Rng, probabilidade: number): boolean {
  return rng() < probabilidade;
}

/** Sorteia um item de uma lista de acordo com o peso de cada um. */
export function sortearPonderado<T>(rng: Rng, opcoes: readonly { valor: T; peso: number }[]): T | undefined {
  const total = opcoes.reduce((soma, o) => soma + Math.max(0, o.peso), 0);
  if (total <= 0) return undefined;
  let alvo = rng() * total;
  for (const opcao of opcoes) {
    alvo -= Math.max(0, opcao.peso);
    if (alvo < 0) return opcao.valor;
  }
  return opcoes[opcoes.length - 1].valor;
}
