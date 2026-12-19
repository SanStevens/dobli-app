create schema if not exists dobli_private;
revoke all on schema dobli_private from public, anon;
grant usage on schema dobli_private to authenticated;
create function dobli_private.email_confirmed() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from auth.users u
    where u.id = (select auth.uid()) and u.email_confirmed_at is not null
      and u.email is not null and u.deleted_at is null
      and (u.banned_until is null or u.banned_until <= now())
  );
$$;
revoke all on function dobli_private.email_confirmed() from public, anon;
grant execute on function dobli_private.email_confirmed() to authenticated;
create policy require_confirmed_email on public.dobli_backups
as restrictive for all to authenticated
using ((select dobli_private.email_confirmed()))
with check ((select dobli_private.email_confirmed()));
