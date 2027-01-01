-- Bizimkiler Dubai: tek tablo, satır bazlı yetki. Onay kuralları burada zorlanır, uygulamadan atlatılamaz.
create table public.docs(
  collection text not null check (collection in ('venues','reviews','photos','members','posts','replies','thanks','groups','joins','events','going','reports','ads','msgs','staff','settings','deals','votes','claims')),
  id text not null check (length(id) <= 200),
  data jsonb not null check (jsonb_typeof(data)='object' and length(data::text) < 8000),
  uid uuid default auth.uid(),
  updated_at timestamptz not null default now(),
  primary key (collection,id));
create index on public.docs(uid);
create index on public.docs(collection,updated_at desc);
create index on public.docs((data->>'room'),updated_at desc) where collection='msgs';
create table public.admins(uid uuid primary key);                 -- uygulama sahibi
create table public.place_ids(k text primary key, q text not null, place_id text not null);  -- Google yer kimliği, saklanması serbest
alter table public.docs enable row level security;
alter table public.admins enable row level security;
alter table public.place_ids enable row level security;

create function public.is_admin() returns boolean language sql stable security definer set search_path='' as
$$ select exists(select 1 from public.admins where uid=auth.uid()) $$;
create function public.is_staff() returns boolean language sql stable security definer set search_path='' as
$$ select public.is_admin() or exists(select 1 from public.docs where collection='staff' and id=auth.uid()::text) $$;
-- Grup yöneticisi: kurucu, atadıkları ve uygulama yöneticileri
create function public.is_mod(g text) returns boolean language sql stable security definer set search_path='' as
$$ select public.is_staff() or exists(select 1 from public.docs where collection='groups' and id=g and (uid=auth.uid() or data->'mods' ? auth.uid()::text)) $$;
create function public.in_room(r text) returns boolean language sql stable security definer set search_path='' as
$$ select case when r like 'g:%' then public.is_mod(substr(r,3)) or exists(select 1 from public.docs where collection='joins' and id=substr(r,3)||'~'||auth.uid()::text and not data ? 'st')
  else r like 'e:%' or r like 'a:%' end $$;

-- İşletme sahibi: yöneticinin onayladığı kişi
create function public.is_owner(v text) returns boolean language sql stable security definer set search_path='' as
$$ select exists(select 1 from public.docs where collection='venues' and id=v and not data ? 'st' and data->'owners' ? auth.uid()::text) $$;

create function public.own_doc(c text, i text, d jsonb) returns boolean language sql stable set search_path='' as
$$ select auth.uid() is not null and case
  when c='members' then i=auth.uid()::text
  when c in ('staff','settings') then false
  else d->>'uid'=auth.uid()::text
    and (c not in ('reviews','thanks','joins','going','reports','votes','claims') or right(i,37)='~'||auth.uid()::text)
    and (c<>'votes' or i=(d->>'list')||'~'||auth.uid()::text)
    and (c<>'deals' or public.is_staff() or public.is_owner(d->>'venue'))
    and (c<>'joins' or i=(d->>'group')||'~'||auth.uid()::text)
    and (c not in ('photos','msgs') or not d ? 'asset' or split_part(d->>'asset','/',1)=auth.uid()::text)
    and (c<>'msgs' or public.in_room(d->>'room')) end $$;

create policy oku on public.docs for select using (case
  when uid=auth.uid() then true
  when collection='reports' then public.is_staff()
  when collection='msgs' then public.in_room(data->>'room') or public.is_staff()
  when collection='claims' then public.is_staff()
  when collection in ('venues','groups','ads','photos','deals') and data ? 'st' then public.is_staff()
  else true end);
create policy ekle on public.docs for insert to authenticated with check (uid=auth.uid() and (public.own_doc(collection,id,data)
  or (collection='staff' and public.is_admin()) or (collection='settings' and public.is_staff())));
create policy duzelt on public.docs for update to authenticated
  using (uid=auth.uid() and collection<>'staff' or (collection in ('venues','groups','ads','photos','settings','deals','claims') and public.is_staff()) or (collection='venues' and public.is_owner(id)) or (collection='joins' and public.is_mod(data->>'group')))
  with check (uid=auth.uid() and public.own_doc(collection,id,data) or (collection in ('venues','groups','ads','photos','settings','deals','claims') and public.is_staff()) or (collection='venues' and public.is_owner(id)) or (collection='joins' and public.is_mod(data->>'group')));
create policy sil on public.docs for delete to authenticated using (
  (uid=auth.uid() and collection<>'staff') or (collection='staff' and public.is_admin()) or (collection not in ('staff','settings','members') and public.is_staff())
  or (collection='joins' and public.is_mod(data->>'group'))
  or (collection='msgs' and data->>'room' like 'g:%' and public.is_mod(substr(data->>'room',3))));

create function public.docs_guard() returns trigger language plpgsql security definer set search_path='' as $$
declare c text:=new.collection; direct boolean; keep jsonb;
begin
  new.updated_at=now();
  if tg_op='UPDATE' then if auth.uid() is not null then new.uid=old.uid; end if; new.collection=old.collection; new.id=old.id; end if;
  if pg_trigger_depth()>1 or auth.uid() is null or public.is_staff() then return new; end if;
  if tg_op='INSERT' and (select count(*) from public.docs where uid=auth.uid() and updated_at>now()-interval '1 minute')>=30 then raise exception 'Çok hızlı, biraz bekle'; end if;
  -- st: onay durumu, note: yönetici notu, hidden: bildirimle gizlendi. Bunları üyeler değiştiremez.
  keep=case when tg_op='UPDATE' then (select coalesce(jsonb_object_agg(key,value),'{}') from jsonb_each(old.data) where key in ('st','note','hidden','src','owners','done')) else '{}' end;
  if c='joins' then
    if tg_op='UPDATE' then
      if public.is_mod(old.data->>'group') then new.data=(old.data-'st')||case when new.data ? 'st' then '{"st":"wait"}'::jsonb else '{}' end; else new.data=old.data; end if;
    else new.data=(new.data-'st')||case when exists(select 1 from public.docs where collection='groups' and id=new.data->>'group' and data->>'closed'='true') and not public.is_mod(new.data->>'group') then '{"st":"wait"}'::jsonb else '{}' end;
    end if; return new;
  end if;
  new.data=(new.data-'{st,note,hidden,src,owners,done}'::text[])||keep;
  -- Sahip kendi sayfasını onaysız günceller, adını ve kategorisini değiştiremez
  if c='venues' and tg_op='UPDATE' and public.is_owner(old.id) then
    new.data=new.data||jsonb_build_object('name',old.data->'name','cat',old.data->'cat')||case when old.data ? 'uid' then jsonb_build_object('uid',old.data->'uid') else '{}' end||case when old.data ? 'team' then jsonb_build_object('team',old.data->'team') else '{}' end; return new; end if;
  if c='photos' and public.is_owner(new.data->>'venue') then return new; end if;
  if c in ('venues','photos','deals','claims') or (c in ('groups','ads') and tg_op='INSERT')
    or (c='groups' and (new.data->>'name',new.data->>'desc') is distinct from (old.data->>'name',old.data->>'desc'))
    or (c='ads' and (new.data-'{sold,at,price}'::text[]) is distinct from (old.data-'{sold,at,price}'::text[])) then
    select coalesce((data->>'adsDirect')::boolean,false) into direct from public.docs where collection='settings' and id='app';
    if c='ads' and coalesce(direct,false) then new.data=new.data-'st'; else new.data=(new.data-'note')||'{"st":"wait"}'; end if;
  end if;
  return new;
end $$;
create trigger guard before insert or update on public.docs for each row execute function public.docs_guard();

-- Üç farklı kişi bildirirse içerik incelenene kadar gizlenir
create function public.docs_after() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if new.collection='reports' and (select count(distinct uid) from public.docs where collection='reports' and data->>'ref'=new.data->>'ref' and data->>'col'=new.data->>'col')>=3 then
    update public.docs set data=data||'{"hidden":true}' where collection=new.data->>'col' and id=new.data->>'ref' and collection not in ('reports','members','staff','settings');
  end if; return null;
end $$;
create trigger reported after insert on public.docs for each row when (new.collection='reports') execute function public.docs_after();

create function public.delete_account() returns void language plpgsql security definer set search_path='' as $$
declare me uuid:=auth.uid();
begin
  if me is null then raise exception 'giriş yok'; end if;
  perform set_config('request.jwt.claims','',true);               -- kalan gruplar onaya geri düşmesin
  update public.docs set uid=null, data=data-'uid' where uid=me and collection='groups' and not data ? 'st';
  delete from public.docs where uid=me or (collection='staff' and id=me::text);
  delete from public.admins where uid=me;
  delete from auth.users where id=me;
end $$;
revoke execute on function public.delete_account() from public, anon;
grant execute on function public.delete_account() to authenticated;
revoke execute on function public.docs_guard(), public.docs_after() from public, anon, authenticated;
grant select on public.docs to anon, authenticated;
grant insert, update, delete on public.docs to authenticated;
grant all on public.docs, public.place_ids to service_role;

alter publication supabase_realtime add table public.docs;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('photos','photos',true,3145728,'{image/jpeg}');
create policy foto_ekle on storage.objects for insert to authenticated with check (bucket_id='photos' and (storage.foldername(name))[1]=auth.uid()::text);
create policy foto_gor on storage.objects for select to authenticated using (bucket_id='photos' and ((storage.foldername(name))[1]=auth.uid()::text or public.is_staff()));
create policy foto_sil on storage.objects for delete to authenticated using (bucket_id='photos' and ((storage.foldername(name))[1]=auth.uid()::text or public.is_staff()));
