-- Save do jogo AURORUS: um registro por usuário, visível e editável só pelo dono.
create table public.game_saves (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);
alter table public.game_saves enable row level security;
revoke all on public.game_saves from anon, authenticated;
grant select, insert, update, delete on public.game_saves to authenticated;
create policy "Read own save" on public.game_saves
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Create own save" on public.game_saves
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Update own save" on public.game_saves
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "Delete own save" on public.game_saves
  for delete to authenticated using ((select auth.uid()) = user_id);
