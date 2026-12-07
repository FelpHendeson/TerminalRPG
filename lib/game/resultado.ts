/** Resultado de uma ação que pode falhar por regra de jogo (não é erro de programação). */
export type Resultado = { ok: true } | { ok: false; motivo: string };

export const sucesso: Resultado = { ok: true };

export function falha(motivo: string): Resultado {
  return { ok: false, motivo };
}
