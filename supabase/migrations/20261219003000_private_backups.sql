create table public.dobli_backups (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  title text not null check (char_length(title) between 1 and 160),
  payload jsonb not null check (jsonb_typeof(payload)='object' and octet_length(payload::text)<=8388608)
);
create index dobli_backups_owner_time on public.dobli_backups(owner_id, created_at desc);
alter table public.dobli_backups enable row level security;
revoke all on public.dobli_backups from public, anon, authenticated;
grant select, delete on public.dobli_backups to authenticated;
grant insert (title,payload) on public.dobli_backups to authenticated;
create policy read_own on public.dobli_backups for select to authenticated using ((select auth.uid()) = owner_id);
create policy write_own on public.dobli_backups for insert to authenticated with check ((select auth.uid()) = owner_id);
create policy delete_own on public.dobli_backups for delete to authenticated using ((select auth.uid()) = owner_id);
