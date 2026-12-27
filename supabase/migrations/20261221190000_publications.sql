-- Publication pilot. No pre-existing profile, backup or draft becomes public.
begin;
create table dobli_private.publication_pilots (
  uid uuid primary key references auth.users(id) on delete cascade
);
alter table dobli_private.publication_pilots enable row level security;
revoke all on dobli_private.publication_pilots from public,anon,authenticated;
create table dobli_private.publications (
  pass_hash text,
  owner_id uuid references auth.users(id) on delete set null,
  document_key text check (document_key ~ '^[0-9a-f]{32}$'),
  kind text not null check (kind in ('cv','perfil')),
  slug text not null check (slug ~ '^[a-z0-9][a-z0-9-]{1,46}[a-z0-9]$' and slug not like '%--%'
    and slug not in ('admin','api','login','auth','www','dobli','kavri','suporte','ajuda','seu-nome')),
  revision uuid not null default gen_random_uuid(),
  changed_at timestamptz not null default now(),
  expires_at timestamptz,
  valid_days integer not null check (valid_days in (0,7,30,90)),
  content text check (octet_length(content) between 1 and 8000000 and
    ((kind='cv' and content like 'JVBERi0%' and content ~ '^[A-Za-z0-9+/]+=*$')
      or (kind='perfil' and lower(left(content,15))='<!doctype html>'))),
  primary key (kind,slug),
  unique (owner_id,document_key,kind),
  check ((owner_id is not null and document_key is not null) or
         (owner_id is null and document_key is null and content is null))
);
-- Retain the address as a tombstone so an old QR cannot point to another person.
create function dobli_private.retire_publication() returns trigger
language plpgsql set search_path='' as $$
begin
  if new.owner_id is null then
    new.document_key:=null;
    new.pass_hash:=null;
    new.content:=null;
    new.expires_at:=null;
  end if;
  new.revision:=gen_random_uuid();
  new.changed_at:=clock_timestamp();
  return new;
end $$;
revoke all on function dobli_private.retire_publication() from public, anon, authenticated;
create trigger protect_address before update on dobli_private.publications
  for each row execute function dobli_private.retire_publication();
alter table dobli_private.publications enable row level security;
revoke all on dobli_private.publications from public, anon, authenticated;
-- The API has no direct grants on these tables. All owner operations
-- validate the caller, including requests made outside the editor.
create table dobli_private.link_attempts (
  kind text not null, slug text not null, started timestamptz not null,
  failures int not null, primary key(kind,slug),
  foreign key(kind,slug) references dobli_private.publications(kind,slug) on delete cascade
);
alter table dobli_private.link_attempts enable row level security;
revoke all on dobli_private.link_attempts from public,anon,authenticated;

create function public.dobli_publication_pilot() returns boolean
language sql stable security definer set search_path='' as $$
 select dobli_private.email_confirmed() and exists(
  select 1 from dobli_private.publication_pilots where uid=auth.uid()
 );
$$;

create function public.dobli_my_publications()
returns table(document_key text,kind text,slug text,revision uuid,changed_at timestamptz,expires_at timestamptz,valid_days integer,protected boolean,status text)
language sql stable security definer set search_path='' as $$
select document_key,kind,slug,revision,changed_at,expires_at,valid_days,pass_hash is not null,
  case when content is null then 'removed' when expires_at<=now() then 'expired' else 'live' end
from dobli_private.publications where owner_id=auth.uid() and dobli_private.email_confirmed()
order by changed_at desc;
$$;

create function public.dobli_publish(p_document text,p_kind text,p_slug text,p_revision uuid,p_days integer,p_content text,p_access text,p_password text)
returns uuid language plpgsql security definer set search_path='' as $$
declare v uuid; deadline timestamptz; secret text; caller uuid:=auth.uid();
begin
  if caller is null or not public.dobli_publication_pilot() then raise exception 'pilot_only' using errcode='42501'; end if;
  if p_days is null or p_days not in (0,7,30,90) or p_content is null or p_document is null
      or p_access is null or p_access not in ('open','keep','set')
      or (p_access<>'set' and p_password is not null) then raise exception 'invalid'; end if;
  if p_days>0 then deadline:=now()+make_interval(days=>p_days); end if;
  perform 1 from dobli_private.publication_pilots where uid=caller for update;
  if not found then raise exception 'pilot_only'; end if;
  if p_revision is not null then
    select pass_hash into secret from dobli_private.publications where owner_id=caller and document_key=p_document
      and kind=p_kind and slug=p_slug and revision=p_revision for update;
    if not found then raise exception 'changed'; end if;
  elsif (select count(*) from dobli_private.publications where owner_id=caller)>=24 then
    raise exception 'address_limit';
  end if;
  if (select count(*) from dobli_private.publications where owner_id=caller and content is not null
      and (kind,slug)<>(p_kind,p_slug))>=8 then raise exception 'file_limit'; end if;
  if p_access='set' then
    if p_password is null or char_length(btrim(p_password))<12 or octet_length(p_password)>72 then
      raise exception 'password_length';
    end if;
    secret:=extensions.crypt(p_password,extensions.gen_salt('bf',11));
  elsif p_access='keep' then
    if secret is null then raise exception 'password_required'; end if;
  else secret:=null; end if;
  if p_revision is null then
    insert into dobli_private.publications(owner_id,document_key,kind,slug,expires_at,valid_days,content,pass_hash)
      values (caller,p_document,p_kind,p_slug,deadline,p_days,p_content,secret) returning revision into v;
  else
    update dobli_private.publications set expires_at=deadline,valid_days=p_days,content=p_content,pass_hash=secret
      where owner_id=caller and document_key=p_document and kind=p_kind and slug=p_slug and revision=p_revision
      returning revision into v;
    if not found then raise exception 'changed'; end if;
    if p_access<>'keep' then delete from dobli_private.link_attempts where kind=p_kind and slug=p_slug; end if;
  end if;
  return v;
end $$;

create function public.dobli_withdraw(p_kind text,p_slug text,p_revision uuid)
returns uuid language plpgsql security definer set search_path='' as $$
declare v uuid;
begin
  if not dobli_private.email_confirmed() then raise exception 'unauthorized'; end if;
  update dobli_private.publications set content=null,expires_at=null,pass_hash=null
    where owner_id=auth.uid() and kind=p_kind and slug=p_slug and revision=p_revision and content is not null
    returning revision into v;
  if not found then raise exception 'changed'; end if;
  delete from dobli_private.link_attempts where kind=p_kind and slug=p_slug;
  return v;
end $$;

-- Password and throttling apply even to direct Data API calls. Failed attempts
-- must commit, so never raise an exception for a wrong password.
create function public.dobli_read_publication(p_kind text,p_slug text,p_password text default null)
returns text language plpgsql volatile security definer set search_path='' as $$
declare secret text; rev uuid; attempts int; t timestamptz;
begin
  if coalesce(nullif(current_setting('request.method',true),''),'POST')<>'POST' then return null; end if;
  select p.pass_hash,p.revision into secret,rev from dobli_private.publications p
    join auth.users u on u.id=p.owner_id
    join dobli_private.publication_pilots pp on pp.uid=u.id
    where p.kind=p_kind and p.slug=p_slug and p.content is not null
      and (p.expires_at is null or p.expires_at>clock_timestamp())
      and u.deleted_at is null and u.email_confirmed_at is not null
      and (u.banned_until is null or u.banned_until<=now());
  if not found then return null; end if;
  if secret is not null then
    if p_password is null then return 'locked'; end if;
    if octet_length(p_password)>72 then return 'denied'; end if;
    perform 1 from dobli_private.publications where kind=p_kind and slug=p_slug and revision=rev for update;
    if not found then return null; end if;
    select started,failures into t,attempts from dobli_private.link_attempts where kind=p_kind and slug=p_slug;
    if t is null or t<=clock_timestamp()-interval '10 minutes' then
      t:=clock_timestamp(); attempts:=0;
    end if;
    if attempts>=5 then return 'limited'; end if;
    if extensions.crypt(p_password,secret) is distinct from secret then
      insert into dobli_private.link_attempts values(p_kind,p_slug,t,attempts+1)
        on conflict(kind,slug) do update set started=excluded.started, failures=excluded.failures;
      return case when attempts>=4 then 'limited' else 'denied' end;
    end if;
    delete from dobli_private.link_attempts where kind=p_kind and slug=p_slug;
  end if;
  return (select content from dobli_private.publications where kind=p_kind and slug=p_slug and revision=rev
    and (expires_at is null or expires_at>clock_timestamp()));
end $$;
revoke all on function public.dobli_publication_pilot(),public.dobli_my_publications(), public.dobli_publish(text,text,text,uuid,integer,text,text,text),
  public.dobli_withdraw(text,text,uuid), public.dobli_read_publication(text,text,text) from public, anon, authenticated;
grant execute on function public.dobli_publication_pilot(),public.dobli_my_publications(), public.dobli_publish(text,text,text,uuid,integer,text,text,text),
  public.dobli_withdraw(text,text,uuid) to authenticated;
grant execute on function public.dobli_read_publication(text,text,text) to anon, authenticated;
commit;
