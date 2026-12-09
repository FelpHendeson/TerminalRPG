import { NextResponse, type NextRequest } from 'next/server';
import { perfilDoSave } from '../../../../lib/game/social';
import type { JornadaSalva } from '../../../../lib/game/jornada';
import { createClient } from '../../../../lib/supabase/server';

/**
 * Save do jogo na nuvem (tabela public.game_saves, com RLS por usuário).
 * Se a tabela ainda não existir, responde 503 e o cliente segue só com o save do navegador.
 */
const LIMITE_BYTES = 200_000;

async function usuario() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return { supabase, user };
}

export async function GET() {
  const { supabase, user } = await usuario();
  if (!user) return NextResponse.json({ erro: 'não autenticado' }, { status: 401 });
  const { data, error } = await supabase.from('game_saves').select('data').eq('user_id', user.id).maybeSingle();
  if (error) return NextResponse.json({ erro: 'indisponível' }, { status: 503 });
  return NextResponse.json({ save: data?.data ?? null }, { headers: { 'Cache-Control': 'private, no-store' } });
}

export async function PUT(request: NextRequest) {
  const { supabase, user } = await usuario();
  if (!user) return NextResponse.json({ erro: 'não autenticado' }, { status: 401 });
  const texto = await request.text();
  if (texto.length > LIMITE_BYTES) return NextResponse.json({ erro: 'save grande demais' }, { status: 413 });
  let dados: unknown;
  try {
    dados = JSON.parse(texto);
  } catch {
    return NextResponse.json({ erro: 'json inválido' }, { status: 400 });
  }
  if (!dados || typeof dados !== 'object' || (dados as { versao?: unknown }).versao !== 1) {
    return NextResponse.json({ erro: 'formato inválido' }, { status: 400 });
  }
  const { error } = await supabase.from('game_saves').upsert({ user_id: user.id, data: dados, updated_at: new Date().toISOString() });
  if (error) return NextResponse.json({ erro: 'indisponível' }, { status: 503 });
  // Perfil público (rankings e social) derivado do save no servidor. Falha aqui não impede o save.
  try {
    const perfil = perfilDoSave(dados as JornadaSalva);
    await supabase.from('player_profiles').upsert({ user_id: user.id, ...perfil, updated_at: new Date().toISOString() });
  } catch { /* perfil fica para o próximo save */ }
  return NextResponse.json({ ok: true });
}

export async function DELETE() {
  const { supabase, user } = await usuario();
  if (!user) return NextResponse.json({ erro: 'não autenticado' }, { status: 401 });
  const { error } = await supabase.from('game_saves').delete().eq('user_id', user.id);
  await supabase.from('player_profiles').delete().eq('user_id', user.id);
  if (error) return NextResponse.json({ erro: 'indisponível' }, { status: 503 });
  return NextResponse.json({ ok: true });
}
