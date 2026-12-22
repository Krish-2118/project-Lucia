-- The easter egg hunt: players, sessions, riddles, finds and the leaderboard.
-- Run once: Supabase dashboard -> SQL Editor -> paste this whole file -> Run. Then run riddles.private.sql (see riddles.example.sql).
--
-- Security model
--   * Tables live in the schema "hunt", which the Data API does not expose, with RLS on and no policies: no API key can read or write them.
--   * The only way in is the public.hunt_* functions, which only service_role (the server's secret key) may execute.
--   * A function that acts for a player takes the SHA-256 of their session token and looks the player up itself.
--   * Answers are compared in here and never returned.

begin;

create schema hunt;
revoke all on schema hunt from public, anon, authenticated, service_role;

create table hunt.players (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 30), -- shown on the public leaderboard: first name and last initial
  created_at timestamptz not null default now()
);

create table hunt.sessions (
  token_hash text primary key check (token_hash ~ '^[0-9a-f]{64}$'), -- only the hash: a leaked table cannot sign anyone in
  player_id uuid not null references hunt.players (id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null
);
create index on hunt.sessions (player_id);
create index on hunt.sessions (expires_at);

create table hunt.riddles (
  id integer generated always as identity primary key,
  egg text not null check (egg in ('train', 'coconut', 'rickshaw')),
  question jsonb not null check (question ->> 'kind' in ('text', 'fill', 'line')), -- sent to the player
  answers jsonb not null,                                                          -- never leaves the database
  solved jsonb,                                                                    -- sent once solved: {"heading", "body"}
  active boolean not null default true,
  check (case question ->> 'kind' when 'line' then jsonb_typeof(answers) = 'number' else jsonb_typeof(answers) = 'array' end)
);

-- Which riddle a player was given for an egg (it never changes, so nobody can re-roll for an easy one), and their guesses this minute.
create table hunt.dealt (
  player_id uuid not null references hunt.players (id) on delete cascade,
  egg text not null,
  riddle_id integer not null references hunt.riddles (id) on delete cascade,
  guesses integer not null default 0,
  window_start timestamptz not null default now(),
  primary key (player_id, egg)
);

-- One row = one point. The primary key is what makes an egg count once.
create table hunt.finds (
  player_id uuid not null references hunt.players (id) on delete cascade,
  egg text not null check (egg in ('train', 'coconut', 'rickshaw', 'sunrise', 'helicopter', 'wanted', 'boat', 'gps')),
  found_at timestamptz not null default now(),
  primary key (player_id, egg)
);

alter table hunt.players enable row level security;
alter table hunt.sessions enable row level security;
alter table hunt.riddles enable row level security;
alter table hunt.dealt enable row level security;
alter table hunt.finds enable row level security;

-- Everyone with all 8, first to finish first.
create view hunt.standings as
  select player_id, max(found_at) as finished_at, row_number() over (order by max(found_at), player_id) as place
  from hunt.finds group by player_id having count(*) = 8;

create function hunt.player_of(p_token_hash text) returns uuid
language sql stable set search_path = '' as $$
  select player_id from hunt.sessions where token_hash = p_token_hash and expires_at > now();
$$;

create function hunt.me(p_player uuid) returns jsonb
language sql stable set search_path = '' as $$
  select jsonb_build_object(
    'name', p.name,
    'found', (select coalesce(jsonb_agg(f.egg order by f.found_at, f.egg), '[]'::jsonb) from hunt.finds f where f.player_id = p.id),
    'place', (select s.place from hunt.standings s where s.player_id = p.id))
  from hunt.players p where p.id = p_player;
$$;

-- Typed answers: capitals, spaces and punctuation do not count.
create function hunt.plain(p text) returns text
language sql immutable set search_path = '' as $$ select lower(regexp_replace(p, '[^a-zA-Z0-9]', '', 'g')); $$;

create function hunt.is_right(p_kind text, p_answers jsonb, p_given jsonb) returns boolean
language plpgsql immutable set search_path = '' as $$
begin
  if p_kind = 'text' then
    return jsonb_typeof(p_given) = 'string' and hunt.plain(p_given #>> '{}') <> ''
      and exists (select 1 from jsonb_array_elements_text(p_answers) a where hunt.plain(a) = hunt.plain(p_given #>> '{}'));
  elsif p_kind = 'line' then
    return jsonb_typeof(p_given) = 'number' and p_given = p_answers;
  elsif p_kind = 'fill' then -- answers[n] lists the words blank n accepts
    if jsonb_typeof(p_given) <> 'array' or jsonb_array_length(p_given) <> jsonb_array_length(p_answers) then return false; end if;
    return not exists (
      select 1 from generate_series(0, jsonb_array_length(p_answers) - 1) n
      where not exists (
        select 1 from jsonb_array_elements_text(p_answers -> n) a where lower(btrim(a)) = lower(btrim(p_given ->> n))));
  end if;
  return false;
end $$;

-- ---------------------------------------------------------------- called by the server

create function public.hunt_sign_in(p_player uuid, p_name text, p_token_hash text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  insert into hunt.players (id, name) values (p_player, p_name) on conflict (id) do update set name = excluded.name;
  delete from hunt.sessions where expires_at <= now();
  -- at most 5 devices: the oldest are signed out
  delete from hunt.sessions where token_hash in (
    select token_hash from hunt.sessions where player_id = p_player order by created_at desc offset 4);
  insert into hunt.sessions (token_hash, player_id, expires_at) values (p_token_hash, p_player, now() + interval '30 days');
  return hunt.me(p_player);
end $$;

create function public.hunt_sign_out(p_token_hash text) returns void
language sql security definer set search_path = '' as $$ delete from hunt.sessions where token_hash = p_token_hash; $$;

-- null when the session is unknown or expired
create function public.hunt_me(p_token_hash text) returns jsonb
language sql stable security definer set search_path = '' as $$ select hunt.me(hunt.player_of(p_token_hash)); $$;

-- An egg was found: what is inside. With an active riddle for this egg the player gets one (always the same one) and has to solve it;
-- without, "riddle" is null and they claim the point (hunt_claim). Opening never counts by itself.
create function public.hunt_open(p_token_hash text, p_egg text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_player uuid := hunt.player_of(p_token_hash);
  v_riddle hunt.riddles;
  v_done boolean;
begin
  if v_player is null then return jsonb_build_object('status', 'signed-out'); end if;
  v_done := exists (select 1 from hunt.finds where player_id = v_player and egg = p_egg);
  if not v_done then -- a point claimed before this egg had a riddle stays claimed
    insert into hunt.dealt (player_id, egg, riddle_id)
      select v_player, p_egg, r.id from hunt.riddles r where r.egg = p_egg and r.active order by random() limit 1
      on conflict do nothing;
  end if;
  select r.* into v_riddle from hunt.dealt d join hunt.riddles r on r.id = d.riddle_id where d.player_id = v_player and d.egg = p_egg;
  return jsonb_build_object('status', 'ok', 'me', hunt.me(v_player), 'done', v_done,
    'riddle', v_riddle.question, 'solved', case when v_done then v_riddle.solved end);
end $$;

-- "Claim point", for an egg without a riddle. Refused while the egg has one, so claiming cannot skip it.
create function public.hunt_claim(p_token_hash text, p_egg text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_player uuid := hunt.player_of(p_token_hash);
  v_new boolean;
begin
  if v_player is null then return jsonb_build_object('status', 'signed-out'); end if;
  if not exists (select 1 from hunt.finds where player_id = v_player and egg = p_egg)
    and (exists (select 1 from hunt.riddles where egg = p_egg and active)
      or exists (select 1 from hunt.dealt where player_id = v_player and egg = p_egg))
  then return jsonb_build_object('status', 'riddle'); end if;
  insert into hunt.finds (player_id, egg) values (v_player, p_egg) on conflict do nothing; -- the table's check rejects unknown eggs
  v_new := found;
  return jsonb_build_object('status', 'ok', 'isNew', v_new, 'me', hunt.me(v_player));
end $$;

-- A guess. At most 5 a minute per riddle; the row lock makes parallel guesses wait their turn, so the limit cannot be raced.
create function public.hunt_answer(p_token_hash text, p_egg text, p_answer jsonb) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_player uuid := hunt.player_of(p_token_hash);
  v_dealt hunt.dealt;
  v_riddle hunt.riddles;
  v_new boolean;
begin
  if v_player is null then return jsonb_build_object('status', 'signed-out'); end if;
  select * into v_dealt from hunt.dealt where player_id = v_player and egg = p_egg for update;
  if v_dealt.riddle_id is null then return jsonb_build_object('status', 'empty'); end if;

  if v_dealt.window_start <= clock_timestamp() - interval '1 minute' then
    v_dealt.guesses := 0; v_dealt.window_start := clock_timestamp();
  end if;
  if v_dealt.guesses >= 5 then
    return jsonb_build_object('status', 'wait',
      'seconds', greatest(1, ceil(extract(epoch from v_dealt.window_start + interval '1 minute' - clock_timestamp())))::int);
  end if;
  update hunt.dealt set guesses = v_dealt.guesses + 1, window_start = v_dealt.window_start where player_id = v_player and egg = p_egg;

  select * into v_riddle from hunt.riddles where id = v_dealt.riddle_id;
  if not coalesce(hunt.is_right(v_riddle.question ->> 'kind', v_riddle.answers, p_answer), false) then
    return jsonb_build_object('status', 'wrong');
  end if;
  insert into hunt.finds (player_id, egg) values (v_player, p_egg) on conflict do nothing;
  v_new := found;
  return jsonb_build_object('status', 'right', 'isNew', v_new, 'me', hunt.me(v_player), 'solved', v_riddle.solved);
end $$;

-- Public: only a place, a short name and a time. No ids, no emails.
create function public.hunt_board(p_limit integer) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('place', t.place, 'name', t.name, 'finishedAt', t.finished_at) order by t.place), '[]'::jsonb)
  from (select s.place, p.name, s.finished_at from hunt.standings s join hunt.players p on p.id = s.player_id
        order by s.place limit least(greatest(p_limit, 1), 500)) t;
$$;

revoke execute on all functions in schema hunt from public, anon, authenticated, service_role;
do $$
declare f regprocedure;
begin
  for f in select p.oid::regprocedure from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname like 'hunt\_%' loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end $$;

commit;
