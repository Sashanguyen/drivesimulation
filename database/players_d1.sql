-- Player count for the About page (Cloudflare D1, already applied to the live and preview databases).
-- One row per browser that has started a drive: a random id and the time, nothing else.
create table if not exists players (
  id         text primary key,
  created_at integer not null default (unixepoch())
);
create index if not exists players_created_at on players (created_at);
