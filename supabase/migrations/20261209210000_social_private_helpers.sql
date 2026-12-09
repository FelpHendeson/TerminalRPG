-- Social: as funções auxiliares das políticas (SECURITY DEFINER) estavam no schema public e, por isso,
-- podiam ser chamadas via RPC pela API. sao_amigos(a, b) deixava qualquer jogador descobrir se outros dois
-- eram amigos. Elas passam para o schema "private", que a API não expõe; as políticas continuam iguais.

create schema if not exists private;
revoke all on schema private from public, anon;
grant usage on schema private to authenticated;

create or replace function private.sao_amigos(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.friendships f
    where f.status = 'accepted'
      and ((f.requester = a and f.addressee = b) or (f.requester = b and f.addressee = a))
  );
$$;

create or replace function private.meu_grupo() returns uuid
language sql stable security definer set search_path = '' as $$
  select party_id from public.party_members where user_id = auth.uid();
$$;

create or replace function private.grupo_tem_vaga(p uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select (select count(*) from public.party_members where party_id = p) < 4;
$$;

revoke execute on function private.sao_amigos(uuid, uuid) from public, anon;
revoke execute on function private.meu_grupo() from public, anon;
revoke execute on function private.grupo_tem_vaga(uuid) from public, anon;
grant execute on function private.sao_amigos(uuid, uuid) to authenticated;
grant execute on function private.meu_grupo() to authenticated;
grant execute on function private.grupo_tem_vaga(uuid) to authenticated;

-- Políticas que usavam as funções públicas: recriadas apontando para private.
drop policy "Message friends" on public.messages;
create policy "Message friends" on public.messages
  for insert to authenticated with check ((select auth.uid()) = sender and private.sao_amigos(sender, recipient));

drop policy "Create own party" on public.parties;
create policy "Create own party" on public.parties
  for insert to authenticated with check ((select auth.uid()) = leader and private.meu_grupo() is null);

drop policy "See own party members" on public.party_members;
create policy "See own party members" on public.party_members
  for select to authenticated using (party_id = private.meu_grupo() or user_id = (select auth.uid()));

drop policy "Join party as leader or by invite" on public.party_members;
create policy "Join party as leader or by invite" on public.party_members
  for insert to authenticated with check (
    user_id = (select auth.uid())
    and private.grupo_tem_vaga(party_id)
    and (
      exists (select 1 from public.parties p where p.id = party_id and p.leader = (select auth.uid()))
      or exists (select 1 from public.party_invites i where i.party_id = party_members.party_id and i.user_id = (select auth.uid()))
    )
  );

drop policy "See own and party invites" on public.party_invites;
create policy "See own and party invites" on public.party_invites
  for select to authenticated using (user_id = (select auth.uid()) or party_id = private.meu_grupo());

drop policy "Invite friends to own party" on public.party_invites;
create policy "Invite friends to own party" on public.party_invites
  for insert to authenticated with check (
    invited_by = (select auth.uid())
    and party_id = private.meu_grupo()
    and private.sao_amigos((select auth.uid()), user_id)
  );

drop function public.sao_amigos(uuid, uuid);
drop function public.meu_grupo();
drop function public.grupo_tem_vaga(uuid);
