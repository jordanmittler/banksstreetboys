create table if not exists public.bookings (
 id uuid primary key, created_at timestamptz not null default now(), first_name text not null,last_name text not null,email text not null,phone text,experience text,message text not null,source text,
 status text not null default 'New Inquiry' check(status in ('New Inquiry','Contacted','In Discussion','Proposal Sent','Awaiting Deposit','Confirmed','Completed','Declined','Cancelled','Archived')),
 notes text not null default '', quoted_price numeric(12,2), estimated_expenses numeric(12,2), deposit numeric(12,2), payment_status text, singers text,
 admin_email_status text not null default 'pending',client_email_status text not null default 'pending');
create table if not exists public.booking_limits (key text not null,bucket timestamptz not null, count integer not null,primary key(key,bucket));
alter table public.bookings enable row level security;
alter table public.booking_limits enable row level security;
revoke all on public.bookings,public.booking_limits from anon,authenticated;
create or replace function public.save_booking(p_id uuid,p_data jsonb,p_key text) returns text language plpgsql security invoker set search_path=public as $$
declare n integer; existing public.bookings%rowtype;
begin
 perform pg_advisory_xact_lock(hashtextextended(p_id::text,0));
 select * into existing from public.bookings where id=p_id;
 if found then if existing.email=p_data->>'email' and existing.message=p_data->>'message' then return 'existing'; else return 'conflict'; end if; end if;
 insert into public.booking_limits(key,bucket,count) values(p_key,date_trunc('hour',now()),1) on conflict(key,bucket) do update set count=booking_limits.count+1 returning count into n;
 if n>5 then return 'limited'; end if;
 insert into public.bookings(id,first_name,last_name,email,phone,experience,message,source) values(p_id,p_data->>'first_name',p_data->>'last_name',p_data->>'email',p_data->>'phone',p_data->>'experience',p_data->>'message',p_data->>'source');return 'created';
end; $$;
revoke execute on function public.save_booking(uuid,jsonb,text) from public,anon,authenticated;
grant execute on function public.save_booking(uuid,jsonb,text) to service_role;
grant all on public.bookings,public.booking_limits to service_role;
-- Admin accounts: add users manually in Supabase Auth, then insert their UUID here.
create table if not exists public.admins (user_id uuid primary key references auth.users(id) on delete cascade);
alter table public.admins enable row level security;
revoke all on public.admins from anon,authenticated;
grant select on public.admins to authenticated;
create policy "Read own admin role" on public.admins for select to authenticated using (user_id=auth.uid());
grant select on public.bookings to authenticated;
grant update(status,notes,quoted_price,estimated_expenses,deposit,payment_status,singers) on public.bookings to authenticated;
create policy "Admin read" on public.bookings for select to authenticated using (exists(select 1 from public.admins where user_id=auth.uid()));
create policy "Admin update" on public.bookings for update to authenticated using (exists(select 1 from public.admins where user_id=auth.uid())) with check (exists(select 1 from public.admins where user_id=auth.uid()));
