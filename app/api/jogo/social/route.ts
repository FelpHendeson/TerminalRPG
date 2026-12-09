import { CAMPOS_PERFIL, falhaBanco, naoAutenticado, ok, sessao } from '../../../../lib/jogo-social';

interface Perfil { user_id: string; [k: string]: unknown }

/** Visão social do jogador: perfil, amigos, pedidos, mensagens não lidas e grupo. */
export async function GET() {
  const { supabase, user } = await sessao();
  if (!user) return naoAutenticado();
  const me = user.id;

  const perfil = await supabase.from('player_profiles').select(CAMPOS_PERFIL).eq('user_id', me).maybeSingle();
  const erro = falhaBanco(perfil.error);
  if (erro) return erro;

  const amizades = await supabase.from('friendships').select('requester, addressee, status');
  if (amizades.error) return falhaBanco(amizades.error)!;
  const naoLidas = await supabase.from('messages').select('sender').eq('recipient', me).is('read_at', null).limit(500);
  if (naoLidas.error) return falhaBanco(naoLidas.error)!;

  const membro = await supabase.from('party_members').select('party_id').eq('user_id', me).maybeSingle();
  if (membro.error) return falhaBanco(membro.error)!;
  let grupo: { id: string; nome: string; lider: string; membros: string[]; convidados: string[] } | null = null;
  if (membro.data) {
    const pid = membro.data.party_id as string;
    const [p, m, c] = await Promise.all([
      supabase.from('parties').select('id, name, leader').eq('id', pid).maybeSingle(),
      supabase.from('party_members').select('user_id').eq('party_id', pid),
      supabase.from('party_invites').select('user_id').eq('party_id', pid),
    ]);
    if (p.data) {
      grupo = {
        id: pid,
        nome: p.data.name as string,
        lider: p.data.leader as string,
        membros: (m.data ?? []).map((x) => x.user_id as string),
        convidados: (c.data ?? []).map((x) => x.user_id as string),
      };
    }
  }
  const convites = await supabase.from('party_invites').select('party_id, invited_by').eq('user_id', me);
  const idsGrupos = (convites.data ?? []).map((c) => c.party_id as string);
  const gruposConvite = idsGrupos.length
    ? (await supabase.from('parties').select('id, name').in('id', idsGrupos)).data ?? []
    : [];

  const ids = new Set<string>();
  for (const a of amizades.data ?? []) ids.add(a.requester === me ? (a.addressee as string) : (a.requester as string));
  for (const id of grupo?.membros ?? []) ids.add(id);
  for (const c of convites.data ?? []) ids.add(c.invited_by as string);
  ids.delete(me);
  const perfis: Perfil[] = ids.size
    ? (((await supabase.from('player_profiles').select(CAMPOS_PERFIL).in('user_id', [...ids])).data ?? []) as unknown as Perfil[])
    : [];

  const contagem: Record<string, number> = {};
  for (const m of naoLidas.data ?? []) contagem[m.sender as string] = (contagem[m.sender as string] ?? 0) + 1;

  const lista = (amizades.data ?? []).map((a) => ({
    userId: a.requester === me ? (a.addressee as string) : (a.requester as string),
    status: a.status as 'pending' | 'accepted',
    enviado: a.requester === me,
  }));

  return ok({
    me,
    perfil: perfil.data,
    perfis,
    amizades: lista,
    naoLidas: contagem,
    grupo,
    convites: (convites.data ?? []).map((c) => ({
      grupoId: c.party_id as string,
      nome: (gruposConvite.find((g) => g.id === c.party_id)?.name as string) ?? 'Grupo',
      por: c.invited_by as string,
    })),
  });
}
