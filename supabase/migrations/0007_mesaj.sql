-- Okundu bilgisi, mesaj bildirimi ve bildirim adresleri. Önce 0006 çalışmış olmalı. Var olan veriye dokunmaz.

-- okundu: kişi odayı nereye kadar okudu. Kayıt adı oda~kişi, at: okunan son mesajın saati.
alter table public.docs drop constraint if exists docs_collection_check;
alter table public.docs add constraint docs_collection_check check (collection in ('venues','reviews','photos','members','posts','replies','thanks','groups','joins','events','going','reports','ads','msgs','staff','settings','deals','votes','claims','shares','likes','blocks','okundu'));

create or replace function public.own_doc(c text, i text, d jsonb) returns boolean language sql stable set search_path='' as
$$ select auth.uid() is not null and case
  when c='members' then i=auth.uid()::text and (coalesce(d->>'asset','')='' or split_part(d->>'asset','/',1)=auth.uid()::text)
  when c in ('staff','settings') then false
  else d->>'uid'=auth.uid()::text
    and (c not in ('reviews','thanks','joins','going','reports','votes','claims','likes') or right(i,37)='~'||auth.uid()::text)
    and (c<>'votes' or i=(d->>'list')||'~'||auth.uid()::text)
    and (c<>'likes' or i=(d->>'share')||'~'||auth.uid()::text)
    and (c<>'deals' or public.is_staff() or public.is_owner(d->>'venue'))
    and (c<>'joins' or i=(d->>'group')||'~'||auth.uid()::text)
    and (c not in ('photos','msgs') or not d ? 'asset' or split_part(d->>'asset','/',1)=auth.uid()::text)
    and (c not in ('shares','reviews') or not d ? 'photos' or (jsonb_typeof(d->'photos')='array' and not exists(
      select 1 from jsonb_array_elements_text(case when jsonb_typeof(d->'photos')='array' then d->'photos' else '[]'::jsonb end) p where split_part(p,'/',1)<>auth.uid()::text)))
    and (c<>'blocks' or d->>'who'<>auth.uid()::text)
    and (c<>'okundu' or (i=(d->>'room')||'~'||auth.uid()::text and jsonb_typeof(d->'at')='number' and left(d->>'room',2) in ('d:','g:') and public.in_room(d->>'room')))
    and (c<>'msgs' or (public.in_room(d->>'room') and (d->>'room' not like 'd:%' or public.dm_ok(d->>'room')))) end $$;

-- Özel mesajda okundu bilgisini karşı taraf görür. Grupta sadece kişinin kendisi.
alter policy oku on public.docs using (case
  when collection='msgs' and data->>'room' like 'd:%' then public.in_room(data->>'room')
  when uid=auth.uid() then true
  when collection='okundu' then data->>'room' like 'd:%' and public.in_room(data->>'room')
  when collection='members' then public.gorunur(uid)
  when collection='blocks' then false
  when collection='reports' then public.is_staff()
  when collection='msgs' then public.in_room(data->>'room') or public.is_staff()
  when collection='claims' then public.is_staff()
  when collection in ('venues','groups','ads','photos','deals') and data ? 'st' then public.is_staff()
  else true end);

-- Telefonların bildirim adresi. Kimse doğrudan okuyamaz, sadece aşağıdaki fonksiyonlar yazar.
create table public.telefonlar(token text primary key check (token ~ '^[0-9a-fA-F]{32,200}$'), uid uuid not null references auth.users on delete cascade, at timestamptz not null default now());
create index on public.telefonlar(uid);
create table public.giden(id text primary key, at timestamptz not null default now());   -- aynı mesaj iki kez bildirilmesin
alter table public.telefonlar enable row level security;
alter table public.giden enable row level security;
revoke all on public.telefonlar, public.giden from public, anon, authenticated;
grant all on public.telefonlar, public.giden to service_role;

create function public.telefon_ekle(t text) returns void language plpgsql security definer set search_path='' as $$
begin
  if auth.uid() is null then raise exception 'giriş yok'; end if;
  insert into public.telefonlar(token,uid) values(t,auth.uid()) on conflict(token) do update set uid=excluded.uid, at=now();
  delete from public.telefonlar where uid=auth.uid() and token not in (select token from public.telefonlar where uid=auth.uid() order by at desc limit 5);
end $$;
create function public.telefon_sil(t text) returns void language sql security definer set search_path='' as
$$ delete from public.telefonlar where token=t and uid=auth.uid() $$;
revoke execute on function public.telefon_ekle(text), public.telefon_sil(text) from public, anon;
grant execute on function public.telefon_ekle(text), public.telefon_sil(text) to authenticated;

-- Bu kayıt kime bildirilecek? Özel mesaj karşı tarafa, grup mesajı üyelere, yorum ve forum cevabı sahibine.
create function public.bildirim_hedef(c text, i text) returns table(uid uuid) language plpgsql stable security definer set search_path='' as $$
declare m public.docs; r text; k text;
begin
  select * into m from public.docs where collection=c and id=i and c in ('msgs','replies');
  if m.id is null or m.uid is null or m.data ? 'hidden' then return; end if;
  r=m.data->>'room'; k=substr(r,3);
  return query select distinct h.u from (
    select x::uuid u from unnest(string_to_array(k,'~')) x where r like 'd:%' and x ~ '^[0-9a-f-]{36}$'
    union select j.uid from public.docs j where r like 'g:%' and j.collection='joins' and j.data->>'group'=k and not j.data ? 'st'
    union select o.uid from public.docs o where left(r,2) in ('e:','a:','s:') and o.id=k and o.collection=case left(r,2) when 'e:' then 'events' when 'a:' then 'ads' else 'shares' end
    union select p.uid from public.docs p where c='replies' and p.collection='posts' and p.id=m.data->>'post') h
  where h.u is not null and h.u<>m.uid
    and not exists(select 1 from public.docs b where b.collection='blocks' and ((b.uid=h.u and b.data->>'who'=m.uid::text) or (b.uid=m.uid and b.data->>'who'=h.u::text)));
end $$;

-- Gönderici fonksiyon (supabase/functions/bildirim) çağırır. Kayıt yeni değilse veya daha önce bildirildiyse boş döner.
create function public.bildirim_al(c text, i text) returns table(token text, rozet int, baslik text, metin text, oda text, a text, v text) language plpgsql security definer set search_path='' as $$
declare m public.docs; r text; ad text; yer text; n int;
begin
  select * into m from public.docs d where d.collection=c and d.id=i and c in ('msgs','replies') and d.updated_at>now()-interval '5 minutes';
  if m.id is null then return; end if;
  insert into public.giden(id) values(c||'/'||i) on conflict do nothing; get diagnostics n=row_count;
  if n=0 then return; end if;
  delete from public.giden where at<now()-interval '1 day';
  r=coalesce(m.data->>'room','p:'||(m.data->>'post'));
  ad=coalesce((select data->>'nick' from public.docs where collection='members' and id=m.uid::text),'Üye');
  yer=(select coalesce(data->>'name',data->>'title') from public.docs where id=substr(r,3) and collection=case left(r,2) when 'g:' then 'groups' when 'e:' then 'events' when 'a:' then 'ads' when 'p:' then 'posts' end);
  return query select t.token,
    (select count(*)::int from public.docs x where x.collection='msgs' and x.data->>'room' like 'd:%' and x.uid is distinct from t.uid and position(t.uid::text in x.data->>'room')>0
      and (x.data->>'at')::numeric>coalesce((select (o.data->>'at')::numeric from public.docs o where o.collection='okundu' and o.id=(x.data->>'room')||'~'||t.uid::text),0)),
    left(case when yer is null then ad else ad||' · '||yer end,80),
    left(coalesce(nullif(m.data->>'text',''),'Fotoğraf gönderdi'),160), r,
    case left(r,2) when 'd:' then 'dm' when 'g:' then 'chat' when 'e:' then 'event' when 'a:' then 'ad' when 's:' then 'akis' else 'post' end,
    case when r like 'd:%' then m.uid::text else substr(r,3) end
  from public.telefonlar t join public.bildirim_hedef(c,i) h on h.uid=t.uid;
end $$;
revoke execute on function public.bildirim_hedef(text,text), public.bildirim_al(text,text) from public, anon, authenticated;
grant execute on function public.bildirim_al(text,text) to service_role;

-- Yeni mesajda gönderici fonksiyona haber ver. Haber veremezse mesaj yine de kaydedilir.
create extension if not exists pg_net;
create function public.bildir() returns trigger language plpgsql security definer set search_path='' as $$
begin
  if exists(select 1 from public.telefonlar t join public.bildirim_hedef(new.collection,new.id) h on h.uid=t.uid) then
    perform net.http_post(url:='https://rfhtespevcatkcsauaop.supabase.co/functions/v1/bildirim', body:=jsonb_build_object('c',new.collection,'i',new.id));
  end if; return null;
exception when others then return null;
end $$;
revoke execute on function public.bildir() from public, anon, authenticated;
create trigger bildir after insert on public.docs for each row when (new.collection in ('msgs','replies')) execute function public.bildir();
