-- Paylaşımlar, beğeniler, fotoğraflı yorumlar, profil fotoğrafı ve özel mesajlar
alter table public.docs drop constraint if exists docs_collection_check;
alter table public.docs add constraint docs_collection_check check (collection in ('venues','reviews','photos','members','posts','replies','thanks','groups','joins','events','going','reports','ads','msgs','staff','settings','deals','votes','claims','shares','likes'));

-- d:A~B odası: sadece A ve B. s: paylaşım yorumları herkese açık.
create or replace function public.in_room(r text) returns boolean language sql stable security definer set search_path='' as
$$ select case when r like 'g:%' then public.is_mod(substr(r,3)) or exists(select 1 from public.docs where collection='joins' and id=substr(r,3)||'~'||auth.uid()::text and not data ? 'st')
  when r like 'd:%' then auth.uid() is not null and auth.uid()::text = any(string_to_array(substr(r,3),'~')) and array_length(string_to_array(substr(r,3),'~'),1)=2
  else r like 'e:%' or r like 'a:%' or r like 's:%' end $$;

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
    and (c<>'msgs' or public.in_room(d->>'room')) end $$;

-- Özel mesajları yöneticiler de okuyamaz
alter policy oku on public.docs using (case
  when collection='msgs' and data->>'room' like 'd:%' then public.in_room(data->>'room')
  when uid=auth.uid() then true
  when collection='reports' then public.is_staff()
  when collection='msgs' then public.in_room(data->>'room') or public.is_staff()
  when collection='claims' then public.is_staff()
  when collection in ('venues','groups','ads','photos','deals') and data ? 'st' then public.is_staff()
  else true end);
