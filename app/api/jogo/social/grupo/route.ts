import { ehUuid, falhaBanco, invalido, lerJson, naoAutenticado, ok, sessao } from '../../../../../lib/jogo-social';

/** Grupos de até 4: criar, convidar amigos, aceitar ou recusar convite, sair (o líder que sai desfaz o grupo). */
export async function POST(request: Request) {
  const { supabase, user } = await sessao();
  if (!user) return naoAutenticado();
  const corpo = await lerJson(request);
  const me = user.id;

  switch (corpo?.acao) {
    case 'criar': {
      const nome = typeof corpo.nome === 'string' ? corpo.nome.trim().slice(0, 40) : '';
      if (!nome) return invalido('dê um nome ao grupo');
      const g = await supabase.from('parties').insert({ leader: me, name: nome }).select('id').single();
      if (g.error) return falhaBanco(g.error, 'você já está em um grupo')!;
      const m = await supabase.from('party_members').insert({ user_id: me, party_id: g.data.id });
      if (m.error) {
        await supabase.from('parties').delete().eq('id', g.data.id);
        return falhaBanco(m.error, 'você já está em um grupo')!;
      }
      return ok();
    }
    case 'convidar': {
      if (!ehUuid(corpo.userId)) return invalido();
      const m = await supabase.from('party_members').select('party_id').eq('user_id', me).maybeSingle();
      if (m.error) return falhaBanco(m.error)!;
      if (!m.data) return invalido('você não está em um grupo');
      const r = await supabase.from('party_invites').insert({ party_id: m.data.party_id, user_id: corpo.userId });
      return falhaBanco(r.error, 'só é possível convidar amigos') ?? ok();
    }
    case 'aceitar': {
      if (!ehUuid(corpo.grupoId)) return invalido();
      const r = await supabase.from('party_members').insert({ user_id: me, party_id: corpo.grupoId });
      if (r.error) return falhaBanco(r.error, 'o grupo está cheio ou você já está em outro')!;
      await supabase.from('party_invites').delete().eq('party_id', corpo.grupoId).eq('user_id', me);
      return ok();
    }
    case 'recusar': {
      if (!ehUuid(corpo.grupoId)) return invalido();
      const r = await supabase.from('party_invites').delete().eq('party_id', corpo.grupoId).eq('user_id', me);
      return falhaBanco(r.error) ?? ok();
    }
    case 'sair': {
      const m = await supabase.from('party_members').select('party_id').eq('user_id', me).maybeSingle();
      if (m.error) return falhaBanco(m.error)!;
      if (!m.data) return ok();
      const g = await supabase.from('parties').select('leader').eq('id', m.data.party_id).maybeSingle();
      const r = g.data?.leader === me
        ? await supabase.from('parties').delete().eq('id', m.data.party_id)
        : await supabase.from('party_members').delete().eq('user_id', me);
      return falhaBanco(r.error) ?? ok();
    }
    default:
      return invalido('ação inválida');
  }
}
