import 'server-only';
import { NextResponse } from 'next/server';
import { createClient } from './supabase/server';

/** Utilidades das rotas sociais do jogo. Tudo passa pela sessão do usuário: o RLS decide o que é permitido. */
export async function sessao() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return { supabase, user };
}

export const naoAutenticado = () => NextResponse.json({ erro: 'não autenticado' }, { status: 401 });
export const indisponivel = () => NextResponse.json({ erro: 'indisponível' }, { status: 503 });
export const invalido = (erro = 'requisição inválida') => NextResponse.json({ erro }, { status: 400 });
export const proibido = (erro: string) => NextResponse.json({ erro }, { status: 403 });
export const ok = (dados: object = { ok: true }) => NextResponse.json(dados, { headers: { 'Cache-Control': 'private, no-store' } });

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const ehUuid = (v: unknown): v is string => typeof v === 'string' && UUID.test(v);

export async function lerJson(request: Request): Promise<Record<string, unknown> | null> {
  try {
    const texto = await request.text();
    if (texto.length > 4000) return null;
    const v = JSON.parse(texto);
    return v && typeof v === 'object' ? (v as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export const CAMPOS_PERFIL = 'user_id, nome, raca, nivel, despertares, dias, derrotas, analisadas, titulos, local';

/** Tabela ausente (migração não aplicada) vira 503; o resto é recusa do RLS ou dado inválido. */
export function falhaBanco(error: { code?: string } | null, recusa = 'ação não permitida') {
  if (!error) return null;
  if (['42P01', 'PGRST205', 'PGRST202', '42883'].includes(error.code ?? '')) return indisponivel();
  return proibido(recusa);
}
