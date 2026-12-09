import type { NextRequest } from 'next/server';
import { CAMPOS_PERFIL, falhaBanco, invalido, naoAutenticado, ok, sessao } from '../../../../../lib/jogo-social';

/** Busca transmigradores pelo nome (prefixo, sem diferenciar maiúsculas). */
export async function GET(request: NextRequest) {
  const { supabase, user } = await sessao();
  if (!user) return naoAutenticado();
  const nome = (request.nextUrl.searchParams.get('nome') ?? '').trim().slice(0, 40);
  if (nome.length < 2) return invalido('digite ao menos 2 letras');
  const padrao = nome.replace(/[\\%_]/g, (c) => `\\${c}`);
  const r = await supabase.from('player_profiles').select(CAMPOS_PERFIL).ilike('nome', `${padrao}%`).neq('user_id', user.id).limit(10);
  if (r.error) return falhaBanco(r.error)!;
  return ok({ lista: r.data });
}
