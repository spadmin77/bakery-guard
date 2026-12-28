create role bg_anon;
create role bg_authenticated;
grant bg_authenticated, bg_anon to current_user;
create schema auth;
create table auth.users (
 id uuid primary key default gen_random_uuid(),
 email text unique not null,
 salt text not null,
 password_hash text not null
);
create function auth.uid() returns uuid language sql stable as $$
 select nullif(current_setting('bakery.user_id',true),'')::uuid
$$;
grant usage on schema auth to bg_authenticated;
