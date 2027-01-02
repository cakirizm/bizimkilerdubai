-- Kişi engelleme hesaba bağlandı (blocks) ve özel mesaj kapalı gelir. Kuralı uygulama değil veritabanı korur.
alter table public.docs drop constraint if exists docs_collection_check;
alter table public.docs add constraint docs_collection_check check (collection in ('venues','reviews','photos','members','posts','replies','thanks','groups','joins','events','going','reports','ads','msgs','staff','settings','deals','votes','claims','shares','likes','blocks'));
create index if not exists docs_engel on public.docs((data->>'who')) where collection='blocks';

-- d:A~B odasına yazılabilir mi? İki taraftan biri engellediyse hayır. Yoksa karşı taraf mesajı açmışsa,
-- yayında ilanı veya işletmesi varsa ya da bu odaya daha önce yazmışsa evet.
create or replace function public.dm_ok(r text) returns boolean language plpgsql stable security definer set search_path='' as $$
declare me uuid:=auth.uid(); a text[]:=string_to_array(substr(r,3),'~'); p uuid;
begin
  if me is null or array_length(a,1) is distinct from 2 or not me::text=any(a) then return false; end if;
  p=(case when a[1]=me::text then a[2] else a[1] end)::uuid;
  if exists(select 1 from public.docs where collection='blocks' and ((uid=me and data->>'who'=p::text) or (uid=p and data->>'who'=me::text))) then return false; end if;
  return exists(select 1 from public.docs where collection='members' and id=p::text and data->>'dm'='true')
    or exists(select 1 from public.docs where collection='ads' and uid=p and not data ? 'st' and coalesce(data->>'sold','')<>'true')
    or exists(select 1 from public.docs where collection='venues' and not data ? 'st' and data->'owners' ? p::text)
    or exists(select 1 from public.docs where collection='msgs' and data->>'room'=r and uid=p);
exception when invalid_text_representation then return false;
end $$;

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
    and (c<>'msgs' or (public.in_room(d->>'room') and (d->>'room' not like 'd:%' or public.dm_ok(d->>'room')))) end $$;

-- Kimin kimi engellediğini sadece engelleyen görür, yöneticiler de göremez
alter policy oku on public.docs usin  g (case
  when collection='msgs' and data->>'room' like 'd:%' then public.in_room(data->>'room')
  when uid=auth.uid() then true
  when collection='blocks' then false
  when collection='reports' then public.is_staff()
  when collection='msgs' then public.in_room(data->>'room') or public.is_staff()
  when collection='claims' then public.is_staff()
  when collection in ('venues','groups','ads','photos','deals') and data ? 'st' then public.is_staff()
  else true end);
