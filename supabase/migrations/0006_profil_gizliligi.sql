-- Herkese açık bir şey yazmayan üyenin profili sunucudan da okunamaz. Önce 0005_gizlilik.sql çalışmış olmalı.
-- Kim görür: kendisi, yöneticiler; yayında yazısı olan herkese açık; grubunun yöneticisi, katıldığı buluşmayı açan,
-- aynı grupta yazdıklarını okuyabilenler ve özel mesajlaştığı kişi.
create or replace function public.gorunur(p uuid) returns boolean language plpgsql stable security definer set search_path='' as $$
declare me uuid:=auth.uid();
begin
  if p is null then return false; end if;
  if exists(select 1 from public.docs where uid=p and not data ? 'hidden' and (collection in ('reviews','posts','replies','shares','events')
      or (collection in ('ads','groups') and not data ? 'st') or (collection='msgs' and left(data->>'room',2) in ('e:','a:','s:')))) then return true; end if;
  if exists(select 1 from public.docs where collection='groups' and not data ? 'st' and data->'mods' ? p::text) then return true; end if;
  if me is null then return false; end if;
  return public.is_staff()
    or exists(select 1 from public.docs where collection='msgs' and data->>'room'='d:'||least(me::text collate "C",p::text collate "C")||'~'||greatest(me::text collate "C",p::text collate "C"))
    or exists(select 1 from public.docs g join public.docs ev on ev.collection='events' and ev.id=g.data->>'event' and ev.uid=me where g.uid=p and g.collection='going')
    or exists(select 1 from public.docs where uid=p and collection='joins' and public.is_mod(data->>'group'))
    or exists(select 1 from (select distinct data->>'room' r from public.docs where uid=p and collection='msgs' and data->>'room' like 'g:%') x where public.in_room(x.r));
end $$;

alter policy oku on public.docs using (case
  when collection='msgs' and data->>'room' like 'd:%' then public.in_room(data->>'room')
  when uid=auth.uid() then true
  when collection='members' then public.gorunur(uid)
  when collection='blocks' then false
  when collection='reports' then public.is_staff()
  when collection='msgs' then public.in_room(data->>'room') or public.is_staff()
  when collection='claims' then public.is_staff()
  when collection in ('venues','groups','ads','photos','deals') and data ? 'st' then public.is_staff()
  else true end);
