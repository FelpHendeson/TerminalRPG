-- Keep verification separate from Supabase auto-confirmed signup timestamps.
create table public.email_verifications (
  user_id uuid not null references auth.users(id) on delete cascade,
  email text not null,
  verified_at timestamptz not null default now(),
  primary key (user_id, email)
);
alter table public.email_verifications enable row level security;
revoke all on public.email_verifications from anon, authenticated;
grant select on public.email_verifications to authenticated;
grant insert (user_id, email) on public.email_verifications to authenticated;
create policy "Read own verified email" on public.email_verifications
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Record mailbox proof from email authentication" on public.email_verifications
  for insert to authenticated with check (
    (select auth.uid()) = user_id
    and email = (select auth.jwt()->>'email')
    and (
      coalesce((select auth.jwt()->'amr'), '[]'::jsonb) @> '[{"method":"otp"}]'::jsonb
      or coalesce((select auth.jwt()->'amr'), '[]'::jsonb) @> '[{"method":"magiclink"}]'::jsonb
      or coalesce((select auth.jwt()->'amr'), '[]'::jsonb) @> '[{"method":"recovery"}]'::jsonb
    )
  );
-- Run once BEFORE disabling mandatory confirmation. These accounts completed
-- the previous email-confirmation flow; future auto-confirmed signups are excluded.
insert into public.email_verifications (user_id, email, verified_at)
select id, email, email_confirmed_at from auth.users
where email is not null and email_confirmed_at is not null;
