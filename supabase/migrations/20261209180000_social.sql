-- AURORUS Fase 3 (social): perfis públicos para rankings, amizades, mensagens entre amigos e grupos.
-- Tudo protegido por RLS; o servidor deriva o perfil a partir do save.

-- ---------- Perfis públicos ----------
create table public.player_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  nome text not null check (char_length(nome) between 1 and 40),
  raca text not null check (char_length(raca) <= 40),
  nivel integer not null default 1 check (nivel between 1 and 1000),
  despertares integer not null default 0 check (despertares >= 0),
  dias integer not null default 0 check (dias >= 0),
  derrotas integer not null default 0 check (derrotas >= 0),
  analisadas integer not null default 0 check (analisadas >= 0),
  titulos integer not null default 0 check (titulos >= 0),
  local text check (char_length(local) <= 60),
  updated_at timestamptz not null default now()
);
alter table public.player_profiles enable row level security;
revoke all on public.player_profiles from anon, authenticated;
grant select, insert, update, delete on public.player_profiles to authenticated;
create policy "Profiles are visible to players" on public.player_profiles
  for select to authenticated using (true);
create policy "Create own profile" on public.player_profiles
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Update own profile" on public.player_profiles
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Delete own profile" on public.player_profiles
  for delete to authenticated using ((select auth.uid()) = user_id);
create index player_profiles_nivel on public.player_profiles (nivel desc, updated_at);
create index player_profiles_dias on public.player_profiles (dias desc, updated_at);
create index player_profiles_analisadas on public.player_profiles (analisadas desc, updated_at);
create index player_profiles_derrotas on public.player_profiles (derrotas desc, updated_at);
create index player_profiles_nome on public.player_profiles (lower(nome) text_pattern_ops);

-- ---------- Amizades ----------
create table public.friendships (
  requester uuid not null references auth.users(id) on delete cascade,
  addressee uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  primary key (requester, addressee),
  check (requester <> addressee)
);
create unique index friendships_par on public.friendships (least(requester, addressee), greatest(requester, addressee));
create index friendships_addressee on public.friendships (addressee);
alter table public.friendships enable row level security;
revoke all on public.friendships from anon, authenticated;
grant select, insert, delete on public.friendships to authenticated;
grant update (status) on public.friendships to authenticated;
create policy "See own friendships" on public.friendships
  for select to authenticated using ((select auth.uid()) in (requester, addressee));
create policy "Send friend request" on public.friendships
  for insert to authenticated with check ((select auth.uid()) = requester and status = 'pending');
create policy "Accept friend request" on public.friendships
  for update to authenticated using ((select auth.uid()) = addressee) with check ((select auth.uid()) = addressee and status = 'accepted');
create policy "Remove friendship" on public.friendships
  for delete to authenticated using ((select auth.uid()) in (requester, addressee));

create function public.sao_amigos(a uuid, b uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.friendships f
    where f.status = 'accepted'
      and ((f.requester = a and f.addressee = b) or (f.requester = b and f.addressee = a))
  );
$$;
revoke execute on function public.sao_amigos(uuid, uuid) from public, anon;
grant execute on function public.sao_amigos(uuid, uuid) to authenticated;

-- ---------- Mensagens entre amigos ----------
create table public.messages (
  id bigint generated always as identity primary key,
  sender uuid not null default auth.uid() references auth.users(id) on delete cascade,
  recipient uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index messages_recipient on public.messages (recipient, created_at desc);
create index messages_sender on public.messages (sender, created_at desc);
alter table public.messages enable row level security;
revoke all on public.messages from anon, authenticated;
grant select on public.messages to authenticated;
grant insert (recipient, body) on public.messages to authenticated;
grant update (read_at) on public.messages to authenticated;
create policy "Read own messages" on public.messages
  for select to authenticated using ((select auth.uid()) in (sender, recipient));
create policy "Message friends" on public.messages
  for insert to authenticated with check ((select auth.uid()) = sender and public.sao_amigos(sender, recipient));
create policy "Mark received as read" on public.messages
  for update to authenticated using ((select auth.uid()) = recipient) with check ((select auth.uid()) = recipient);

-- ---------- Grupos (até 4 transmigradores) ----------
create table public.parties (
  id uuid primary key default gen_random_uuid(),
  leader uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 40),
  created_at timestamptz not null default now()
);
create table public.party_members (
  user_id uuid primary key references auth.users(id) on delete cascade,
  party_id uuid not null references public.parties(id) on delete cascade,
  joined_at timestamptz not null default now()
);
create index party_members_party on public.party_members (party_id);
create table public.party_invites (
  party_id uuid not null references public.parties(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  invited_by uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (party_id, user_id)
);
create index party_invites_user on public.party_invites (user_id);

create function public.meu_grupo() returns uuid
language sql stable security definer set search_path = '' as $$
  select party_id from public.party_members where user_id = auth.uid();
$$;
create function public.grupo_tem_vaga(p uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select (select count(*) from public.party_members where party_id = p) < 4;
$$;
revoke execute on function public.meu_grupo() from public, anon;
revoke execute on function public.grupo_tem_vaga(uuid) from public, anon;
grant execute on function public.meu_grupo() to authenticated;
grant execute on function public.grupo_tem_vaga(uuid) to authenticated;

alter table public.parties enable row level security;
alter table public.party_members enable row level security;
alter table public.party_invites enable row level security;
revoke all on public.parties from anon, authenticated;
revoke all on public.party_members from anon, authenticated;
revoke all on public.party_invites from anon, authenticated;
grant select, delete on public.parties to authenticated;
grant insert (leader, name) on public.parties to authenticated;
grant select, delete on public.party_members to authenticated;
grant insert (user_id, party_id) on public.party_members to authenticated;
grant select, delete on public.party_invites to authenticated;
grant insert (party_id, user_id) on public.party_invites to authenticated;

create policy "Parties are visible to players" on public.parties
  for select to authenticated using (true);
create policy "Create own party" on public.parties
  for insert to authenticated with check ((select auth.uid()) = leader and public.meu_grupo() is null);
create policy "Leader disbands party" on public.parties
  for delete to authenticated using ((select auth.uid()) = leader);

create policy "See own party members" on public.party_members
  for select to authenticated using (party_id = public.meu_grupo() or user_id = (select auth.uid()));
create policy "Join party as leader or by invite" on public.party_members
  for insert to authenticated with check (
    user_id = (select auth.uid())
    and public.grupo_tem_vaga(party_id)
    and (
      exists (select 1 from public.parties p where p.id = party_id and p.leader = (select auth.uid()))
      or exists (select 1 from public.party_invites i where i.party_id = party_members.party_id and i.user_id = (select auth.uid()))
    )
  );
create policy "Leave party" on public.party_members
  for delete to authenticated using (user_id = (select auth.uid()));

create policy "See own and party invites" on public.party_invites
  for select to authenticated using (user_id = (select auth.uid()) or party_id = public.meu_grupo());
create policy "Invite friends to own party" on public.party_invites
  for insert to authenticated with check (
    invited_by = (select auth.uid())
    and party_id = public.meu_grupo()
    and public.sao_amigos((select auth.uid()), user_id)
  );
create policy "Drop invite" on public.party_invites
  for delete to authenticated using (user_id = (select auth.uid()) or invited_by = (select auth.uid()));
