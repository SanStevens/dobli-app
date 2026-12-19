-- Personal documents are optimistic, revision-checked snapshots. A remote
-- deletion never reuses the previous revision, even if the id is recreated.
create table public.dobli_sync (
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  item_key text not null check (item_key = 'profile' or item_key ~ '^[a-f0-9]{32}$'),
  revision uuid not null default gen_random_uuid(),
  updated_at timestamptz not null default now(),
  label text not null check (char_length(label) between 1 and 160),
  payload jsonb not null check (jsonb_typeof(payload) = 'object' and octet_length(payload::text) <= 8388608),
  primary key(owner_id,item_key)
);
alter table public.dobli_sync enable row level security;
revoke all on public.dobli_sync from public,anon,authenticated;
grant select,delete on public.dobli_sync to authenticated;
grant insert(item_key,label,payload),update(label,payload) on public.dobli_sync to authenticated;
create policy sync_own on public.dobli_sync for all to authenticated
using ((select auth.uid())=owner_id and (select dobli_private.email_confirmed()))
with check ((select auth.uid())=owner_id and (select dobli_private.email_confirmed()));
create function dobli_private.next_sync_revision() returns trigger
language plpgsql set search_path='' as $$
begin
  new.updated_at:=clock_timestamp();
  new.revision:=gen_random_uuid();
  return new;
end $$;
revoke all on function dobli_private.next_sync_revision() from public,anon,authenticated;
create trigger change_sync_revision before update on public.dobli_sync
for each row execute function dobli_private.next_sync_revision();

-- Only the project owner can assign a catalog editor via server-side SQL.
create table dobli_private.catalog_editors (
  uid uuid primary key references auth.users(id) on delete cascade
);
alter table dobli_private.catalog_editors enable row level security;
revoke all on dobli_private.catalog_editors from public,anon,authenticated;
create function public.dobli_can_publish() returns boolean language sql stable security definer set search_path='' as $$
  select dobli_private.email_confirmed() and exists (
    select 1 from dobli_private.catalog_editors e where e.uid=(select auth.uid())
  )
$$;
revoke all on function public.dobli_can_publish() from public,anon;
grant execute on function public.dobli_can_publish() to authenticated;

-- Append-only declarative editions. Neither HTML nor scripts can be uploaded.
create table public.dobli_catalog (
  edition bigint generated always as identity primary key,
  kind text not null check (kind in ('cv','site')),
  slot integer not null,
  version integer not null,
  base_id integer not null check (base_id >= 0 and base_id < case when kind='cv' then 110 else 26 end),
  name text not null check (char_length(btrim(name)) between 2 and 48 and name !~ '[<>&"[:cntrl:]]'),
  color text not null check (color in ('green','peach','ink','ocean','wine')),
  font text not null check (font in ('inter','lora')),
  density text not null check (density in ('normal','compact','airy')),
  motion boolean not null default true,
  published_at timestamptz not null default now(),
  unique(kind,slot,version)
);
alter table public.dobli_catalog enable row level security;
revoke all on public.dobli_catalog from public,anon,authenticated;
grant select on public.dobli_catalog to anon,authenticated;
create policy read_editions on public.dobli_catalog for select to anon,authenticated using(true);
create function public.dobli_publish_model(
  p_kind text,p_slot integer,p_previous integer,p_base integer,p_name text,p_color text,
  p_font text,p_density text,p_motion boolean
) returns public.dobli_catalog language plpgsql security definer set search_path='' as $$
declare
  v_slot integer;
  v_version integer;
  v_row public.dobli_catalog;
begin
  if not public.dobli_can_publish() then raise exception 'not authorized' using errcode='42501'; end if;
  perform pg_catalog.pg_advisory_xact_lock(260219);
  if p_slot is null then
    select coalesce(max(slot)+1,case when p_kind='cv' then 110 else 26 end) into v_slot
      from public.dobli_catalog where kind=p_kind;
    v_version:=0;
  else
    v_slot:=p_slot;
    select max(version) into v_version from public.dobli_catalog where kind=p_kind and slot=v_slot;
    if v_version is null then raise exception 'unknown edition'; end if;
  end if;
  if v_version is distinct from p_previous then raise exception 'edition conflict'; end if;
  insert into public.dobli_catalog(kind,slot,version,base_id,name,color,font,density,motion)
  values(p_kind,v_slot,v_version+1,p_base,btrim(p_name),p_color,p_font,p_density,p_motion)
  returning * into v_row;
  return v_row;
end $$;
revoke all on function public.dobli_publish_model(text,integer,integer,integer,text,text,text,text,boolean) from public,anon;
grant execute on function public.dobli_publish_model(text,integer,integer,integer,text,text,text,text,boolean) to authenticated;
