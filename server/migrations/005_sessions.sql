create table bakery_private.sessions(
 digest text primary key, member uuid references profiles(id) on delete cascade,
 expires timestamptz not null
);
create index session_expiry on bakery_private.sessions(expires);
create table bakery_private.throttle(
 bucket text primary key, until_at timestamptz not null, hits integer not null
);
create table bakery_private.changes(
 singleton boolean primary key check(singleton), revision bigint not null
);
insert into bakery_private.changes values(true,0);
