create role anon;
create role authenticated;
create schema auth;
create table auth.users(id uuid primary key default gen_random_uuid(),email text unique,email_confirmed_at timestamptz);
create function auth.uid() returns uuid language sql stable as $$
select nullif(current_setting('bakery.user_id',true),'')::uuid
$$;
grant usage on schema auth to authenticated;
create publication supabase_realtime;
