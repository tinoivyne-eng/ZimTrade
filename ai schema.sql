alter table public.adverts
  add column ai_status text not null default 'unchecked'
    check (ai_status in ('unchecked', 'ok', 'review', 'blocked')),
  add column ai_reason text;

-- Sellers must not be able to change AI verdicts or un-hide blocked adverts
create or replace function public.protect_ai_columns()
returns trigger as $$
begin
  -- The server (service role) and admins can change anything
  if auth.role() = 'service_role' or public.is_admin() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.ai_status := 'unchecked';
    new.ai_reason := null;
    return new;
  end if;

  -- Seller editing their own advert
  new.ai_reason := old.ai_reason;
  if new.title is distinct from old.title
     or new.description is distinct from old.description then
    new.ai_status := 'unchecked';   -- edited text gets checked again
    new.ai_reason := null;
  else
    new.ai_status := old.ai_status;
  end if;

  -- A blocked advert stays hidden until it passes a re-check or an admin approves it
  if old.ai_status = 'blocked' then
    new.status := old.status;
  end if;

  return new;
end;
$$ language plpgsql security definer set search_path = public;

create trigger adverts_protect_ai
  before insert or update on public.adverts
  for each row execute function public.protect_ai_columns();