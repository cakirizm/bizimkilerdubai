-- Google puanını (gr, gc, gt) sadece yöneticiler yazabilir
create or replace function public.docs_guard() returns trigger language plpgsql security definer set search_path='' as $$
declare c text:=new.collection; direct boolean; keep jsonb;
begin
  new.updated_at=now();
  if tg_op='UPDATE' then if auth.uid() is not null then new.uid=old.uid; end if; new.collection=old.collection; new.id=old.id; end if;
  if pg_trigger_depth()>1 or auth.uid() is null or public.is_staff() then return new; end if;
  if tg_op='INSERT' and (select count(*) from public.docs where uid=auth.uid() and updated_at>now()-interval '1 minute')>=30 then raise exception 'Çok hızlı, biraz bekle'; end if;
  -- st: onay durumu, note: yönetici notu, hidden: bildirimle gizlendi. Bunları üyeler değiştiremez.
  keep=case when tg_op='UPDATE' then (select coalesce(jsonb_object_agg(key,value),'{}') from jsonb_each(old.data) where key in ('st','note','hidden','src','owners','done','gr','gc','gt')) else '{}' end;
  if c='joins' then
    if tg_op='UPDATE' then
      if public.is_mod(old.data->>'group') then new.data=(old.data-'st')||case when new.data ? 'st' then '{"st":"wait"}'::jsonb else '{}' end; else new.data=old.data; end if;
    else new.data=(new.data-'st')||case when exists(select 1 from public.docs where collection='groups' and id=new.data->>'group' and data->>'closed'='true') and not public.is_mod(new.data->>'group') then '{"st":"wait"}'::jsonb else '{}' end;
    end if; return new;
  end if;
  new.data=(new.data-'{st,note,hidden,src,owners,done,gr,gc,gt}'::text[])||keep;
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
