create role anon;
create role authenticated;
create schema auth;
create table auth.users(id uuid primary key default gen_random_uuid(),email text unique,email_confirmed_at timestamptz);
create function auth.uid() returns uuid language sql stable as $$
select nullif(current_setting('bakery.user_id',true),'')::uuid
$$;
grant usage on schema auth to authenticated;
create publication supabase_realtime;
alter table auth.users add column raw_user_meta_data jsonb, add column encrypted_password text;
create table auth.sessions(id uuid primary key,user_id uuid references auth.users,created_at timestamptz default clock_timestamp());
create function auth.jwt() returns jsonb language sql stable as $$
select jsonb_build_object('session_id',nullif(current_setting('bakery.session_id',true),''))
$$;
