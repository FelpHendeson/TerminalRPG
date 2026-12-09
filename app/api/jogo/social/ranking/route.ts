import type { NextRequest } from 'next/server';
import { CRITERIOS_RANKING, type CriterioRanking } from '../../../../../lib/game/social';
import { CAMPOS_PERFIL, falhaBanco, invalido, naoAutenticado, ok, sessao } from '../../../../../lib/jogo-social';

export async function GET(request: NextRequest) {
  const { supabase, user } = await sessao();
  if (!user) return naoAutenticado();
  const criterio = request.nextUrl.searchParams.get('criterio') ?? 'nivel';
  if (!CRITERIOS_RANKING.includes(criterio as CriterioRanking)) return invalido('critério inválido');
  const r = await supabase
    .from('player_profiles')
    .select(CAMPOS_PERFIL)
    .order(criterio, { ascending: false })
    .order('updated_at', { ascending: true })
    .limit(25);
  if (r.error) return falhaBanco(r.error)!;
  return ok({ criterio, lista: r.data });
}
