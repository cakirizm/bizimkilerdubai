-- Uygulama her kaydı "upsert" ile yazar. Var olan kayıtta ekleme kuralı da denetlendiği için yöneticiler başkasının kaydını düzenleyemiyordu.
-- Kayıt zaten varsa karar "duzelt" kuralına bırakılır.
create or replace function public.doc_exists(c text, i text) returns boolean language sql stable security definer set search_path='' as
$$ select c not in ('staff','settings') and exists(select 1 from public.docs where collection=c and id=i) $$;
alter policy ekle on public.docs with check (uid=auth.uid() and (public.own_doc(collection,id,data)
  or (collection='staff' and public.is_admin()) or (collection='settings' and public.is_staff()) or public.doc_exists(collection,id)));
