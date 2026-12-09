begin;

create function public.trip_b_valid_bill_items(items jsonb)
returns boolean
language plpgsql
immutable
strict
set search_path = ''
as $$
declare
  item jsonb;
  service text;
  seen text[] := array[]::text[];
begin
  if jsonb_typeof(items) <> 'array' then
    return false;
  end if;
  if jsonb_array_length(items) not between 1 and 5 then
    return false;
  end if;

  for item in select value from jsonb_array_elements(items)
  loop
    service := item ->> 'service';
    if service is null
      or service not in ('rooms', 'surfing', 'kayaking', 'yoga', 'rentals')
      or service = any(seen)
      or jsonb_typeof(item -> 'quantity') is distinct from 'number'
      or jsonb_typeof(item -> 'duration') is distinct from 'number'
      or jsonb_typeof(item -> 'rate_paise') is distinct from 'number'
      or (item ->> 'quantity') !~ '^[0-9]{1,3}$'
      or (item ->> 'duration') !~ '^[0-9]{1,3}$'
      or (item ->> 'rate_paise') !~ '^[0-9]{1,8}$'
    then
      return false;
    end if;
    if (item ->> 'quantity')::integer not between 1 and 999
      or (item ->> 'duration')::integer not between 1 and 365
      or (item ->> 'rate_paise')::integer not between 0 and 99999900
      or (service not in ('rooms', 'rentals') and (item ->> 'duration')::integer <> 1)
    then
      return false;
    end if;
    seen := array_append(seen, service);
  end loop;

  return true;
end;
$$;

create table public.trip_b_bills (
  user_id uuid not null references auth.users(id) on delete restrict,
  id uuid not null,
  reference text not null check (reference ~ '^TB-[A-F0-9]{12}$'),
  issued_at timestamptz not null default now(),
  customer_name text not null check (char_length(btrim(customer_name)) between 1 and 100),
  customer_phone text not null check (
    char_length(customer_phone) <= 24
    and customer_phone ~ '^\+?[0-9 ()-]+$'
    and char_length(regexp_replace(customer_phone, '[^0-9]', '', 'g')) between 10 and 15
  ),
  customer_email text check (customer_email is null or char_length(customer_email) between 1 and 120),
  status text not null default 'unpaid' check (status in ('paid', 'unpaid')),
  items jsonb not null check (public.trip_b_valid_bill_items(items)),
  primary key (user_id, id),
  unique (user_id, reference)
);

create index trip_b_bills_history_idx on public.trip_b_bills (user_id, issued_at desc, id);
alter table public.trip_b_bills enable row level security;

revoke all on table public.trip_b_bills from public, anon, authenticated;
grant select, insert on table public.trip_b_bills to authenticated;
grant update (status) on table public.trip_b_bills to authenticated;

create policy "Read own bills" on public.trip_b_bills
  for select to authenticated using ((select auth.uid()) = user_id);

create policy "Create own bills" on public.trip_b_bills
  for insert to authenticated with check ((select auth.uid()) = user_id);

create policy "Update own payment status" on public.trip_b_bills
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

commit;
