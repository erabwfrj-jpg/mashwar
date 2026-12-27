-- قاعدة واحدة للعميل والسائق والإدارة. نفّذها مرة واحدة في Supabase > SQL Editor
create type trip_status as enum('new','pending_driver','accepted','driver_on_way','driver_arrived','started','completed','cancelled');
create table profiles(id uuid primary key references auth.users on delete cascade,phone text,name text default '',role text not null default 'customer' check(role in('customer','driver','admin')));
create table services(id text primary key,name text not null,sort int default 0,active bool default true);
create table vehicle_types(id text primary key,name text not null,sort int default 0,active bool default true);
create table pricing(service text references services,vehicle_type text references vehicle_types,base numeric not null,per_km numeric not null,primary key(service,vehicle_type));
create table commissions(service text primary key references services,percent numeric not null check(percent between 0 and 100));
create table drivers(id uuid primary key references profiles,car text,plate text,vehicle_type text references vehicle_types,lat float8,lng float8,approved bool default false);
create table trips(id uuid primary key default gen_random_uuid(),customer_id uuid not null references profiles,driver_id uuid references drivers,service text not null references services,vehicle_type text not null references vehicle_types,
 from_lat float8 not null,from_lng float8 not null,to_lat float8 not null,to_lng float8 not null,km numeric,price numeric,status trip_status not null default 'new',scheduled_at timestamptz,notes text,created_at timestamptz default now());
create table trip_finance(trip_id uuid primary key references trips,commission numeric);
create table tickets(id bigint generated always as identity primary key,user_id uuid not null references profiles,kind text,message text not null,created_at timestamptz default now());

create function is_admin() returns bool language sql security definer set search_path=public stable as $$select exists(select 1 from profiles where id=auth.uid() and role='admin')$$;
create function new_user() returns trigger language plpgsql security definer set search_path=public as $$begin insert into profiles(id,phone) values(new.id,new.phone);return new;end$$;
create trigger on_user after insert on auth.users for each row execute function new_user();
-- السعر والحالة يحددهما الخادم لا الهاتف
create function prepare_trip() returns trigger language plpgsql security definer set search_path=public as $$begin
 new.km:=12742*asin(sqrt(power(sin(radians(new.to_lat-new.from_lat)/2),2)+cos(radians(new.from_lat))*cos(radians(new.to_lat))*power(sin(radians(new.to_lng-new.from_lng)/2),2)))*1.3;
 new.price:=(select round((base+per_km*new.km)/100)*100 from pricing where service=new.service and vehicle_type=new.vehicle_type);
 new.driver_id:=null;new.created_at:=now();
 new.status:=case when new.scheduled_at is null then 'pending_driver'::trip_status else 'new' end;return new;end$$;
create trigger before_trip before insert on trips for each row execute function prepare_trip();
create function add_finance() returns trigger language plpgsql security definer set search_path=public as $$begin
 insert into trip_finance select new.id,new.price*percent/100 from commissions where service=new.service;return new;end$$;
create trigger after_trip after insert on trips for each row execute function add_finance();
create function cancel_trip(p_trip uuid) returns void language sql security definer set search_path=public as $$update trips set status='cancelled' where id=p_trip and customer_id=auth.uid() and status not in('started','completed','cancelled')$$;
create function trip_driver(p_trip uuid) returns table(name text,phone text,car text,plate text) language sql security definer set search_path=public as $$
 select p.name,p.phone,d.car,d.plate from trips t join drivers d on d.id=t.driver_id join profiles p on p.id=d.id where t.id=p_trip and t.customer_id=auth.uid() and t.status not in('completed','cancelled')$$;

do $$declare t text;begin foreach t in array array['profiles','services','vehicle_types','pricing','commissions','drivers','trips','trip_finance','tickets'] loop
 execute format('alter table %I enable row level security',t);
 execute format('create policy admin_all on %I for all using(is_admin()) with check(is_admin())',t);end loop;end$$;
create policy read_s on services for select using(true);
create policy read_v on vehicle_types for select using(true);
create policy read_p on pricing for select using(true);
create policy own_profile on profiles for select using(id=auth.uid());
create policy edit_profile on profiles for update using(id=auth.uid());
revoke update on profiles from authenticated;grant update(name) on profiles to authenticated;
create policy own_driver on drivers for select using(id=auth.uid());
create policy trip_read on trips for select using(auth.uid() in(customer_id,driver_id));
create policy trip_add on trips for insert with check(customer_id=auth.uid());
create policy ticket_add on tickets for insert with check(user_id=auth.uid());

insert into services values('city','مشوار داخل المدينة',1),('intercity','بين المحافظات',2),('parcel','توصيل طرد',3),('private','سيارة خاصة',4),('scheduled','حجز مسبق',5);
insert into vehicle_types values('eco','اقتصادي',1),('comfort','مريح',2),('family','عائلي',3),('lux','فاخر',4);
-- أدخل الأسعار والعمولات الحقيقية في جدولي pricing و commissions من Table Editor
