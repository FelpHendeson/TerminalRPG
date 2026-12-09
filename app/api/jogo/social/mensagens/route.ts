import type { NextRequest } from 'next/server';
import { LIMITE_MENSAGEM } from '../../../../../lib/game/social';
import { ehUuid, falhaBanco, invalido, lerJson, naoAutenticado, ok, sessao } from '../../../../../lib/jogo-social';

/** Conversa com um amigo: as 50 mensagens mais recentes, marcando as recebidas como lidas. */
export async function GET(request: NextRequest) {
  const { supabase, user } = await sessao();
  if (!user) return naoAutenticado();
  const outro = request.nextUrl.searchParams.get('com');
  if (!ehUuid(outro)) return invalido();
  const me = user.id;
  const r = await supabase
    .from('messages')
    .select('id, sender, body, created_at')
    .or(`and(sender.eq.${me},recipient.eq.${outro}),and(sender.eq.${outro},recipient.eq.${me})`)
    .order('created_at', { ascending: false })
    .limit(50);
  if (r.error) return falhaBanco(r.error)!;
  await supabase.from('messages').update({ read_at: new Date().toISOString() }).eq('sender', outro).eq('recipient', me).is('read_at', null);
  return ok({ lista: (r.data ?? []).reverse() });
}

export async function POST(request: Request) {
  const { supabase, user } = await sessao();
  if (!user) return naoAutenticado();
  const corpo = await lerJson(request);
  const para = corpo?.para;
  const texto = typeof corpo?.texto === 'string' ? corpo.texto.trim() : '';
  if (!ehUuid(para) || para === user.id) return invalido();
  if (texto.length < 1 || texto.length > LIMITE_MENSAGEM) return invalido(`mensagem de 1 a ${LIMITE_MENSAGEM} caracteres`);
  const r = await supabase.from('messages').insert({ recipient: para, body: texto });
  return falhaBanco(r.error, 'só é possível escrever para amigos') ?? ok();
}
