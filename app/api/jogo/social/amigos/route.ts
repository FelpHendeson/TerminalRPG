import { ehUuid, falhaBanco, invalido, lerJson, naoAutenticado, ok, sessao } from '../../../../../lib/jogo-social';

/** Pedir, aceitar, recusar ou desfazer amizade. */
export async function POST(request: Request) {
  const { supabase, user } = await sessao();
  if (!user) return naoAutenticado();
  const corpo = await lerJson(request);
  const acao = corpo?.acao;
  const outro = corpo?.userId;
  if (!ehUuid(outro) || outro === user.id) return invalido();
  const me = user.id;
  const par = `and(requester.eq.${me},addressee.eq.${outro}),and(requester.eq.${outro},addressee.eq.${me})`;

  switch (acao) {
    case 'pedir': {
      const existente = await supabase.from('friendships').select('requester, status').or(par).maybeSingle();
      if (existente.error) return falhaBanco(existente.error)!;
      if (existente.data) {
        // Pedido cruzado: se o outro já pediu, pedir de volta é aceitar.
        if (existente.data.status === 'pending' && existente.data.requester === outro) {
          const r = await supabase.from('friendships').update({ status: 'accepted' }).eq('requester', outro).eq('addressee', me);
          return falhaBanco(r.error) ?? ok();
        }
        return ok();
      }
      const r = await supabase.from('friendships').insert({ requester: me, addressee: outro });
      return falhaBanco(r.error, 'não foi possível enviar o pedido') ?? ok();
    }
    case 'aceitar': {
      const r = await supabase.from('friendships').update({ status: 'accepted' }).eq('requester', outro).eq('addressee', me);
      return falhaBanco(r.error) ?? ok();
    }
    case 'remover': {
      const r = await supabase.from('friendships').delete().or(par);
      return falhaBanco(r.error) ?? ok();
    }
    default:
      return invalido('ação inválida');
  }
}
