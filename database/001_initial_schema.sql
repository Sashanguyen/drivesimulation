-- DriveCoach UK: initial Supabase schema (DRAFT for review, not applied yet)
-- Run in Supabase SQL editor or as a migration once agreed.

-- =========================================================
-- 1. Users
-- =========================================================
create table public.profiles (
  id               uuid primary key references auth.users(id) on delete cascade,
  display_name     text,
  locale           text not null default 'en' check (locale in ('en','vi','fr','de')),
  instructor_voice boolean not null default true,
  instructor_style text not null default 'nagging' check (instructor_style in ('calm','nagging','strict')),
  transmission     text not null default 'manual' check (transmission in ('manual','automatic')),
  test_date        date,
  created_at       timestamptz not null default now()
);

-- create a profile automatically when someone signs up
create function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)));
  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =========================================================
-- 2. Learning content (journey map). Text fields are jsonb: {"en":..,"vi":..,"fr":..,"de":..}
-- =========================================================
create table public.levels (
  id     text primary key,               -- 'basics', 'junctions', ...
  sort   int  not null,
  title  jsonb not null
);

create table public.skills (
  id          text primary key,          -- 't_junction_left'
  level_id    text not null references public.levels(id),
  sort        int  not null,
  title       jsonb not null,
  summary     jsonb,
  theory_url  text,                      -- link out to your theory website
  is_free     boolean not null default false,  -- free vs paid content
  status      text not null default 'coming_soon' check (status in ('live','coming_soon','hidden'))
);

create table public.missions (
  id          text primary key,          -- 'tj_left_01', 'mock_town_01'
  skill_id    text references public.skills(id),   -- null for mock tests / free drive
  kind        text not null check (kind in ('lesson','mock','free')),
  map_id      text not null,             -- which 3D map in the app ('town_01')
  title       jsonb not null,
  route       jsonb,                     -- checkpoints / directions for the AI instructor
  pass_rules  jsonb not null default '{"max_minor":15,"max_serious":0}',
  version     int  not null default 1,
  status      text not null default 'live' check (status in ('live','draft','hidden'))
);

create table public.fault_types (
  id             text primary key,       -- 'mirrors', 'signalsN', 'jObs' ...
  dvsa_category  text not null,          -- matches the DVSA marking sheet (DL25)
  title          jsonb not null,
  theory_url     text
);

-- =========================================================
-- 3. Driving history
-- =========================================================
create table public.drive_sessions (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null references public.profiles(id) on delete cascade,
  mission_id      text not null references public.missions(id),
  mode            text not null check (mode in ('lesson','mock','free')),
  locale          text not null default 'en',
  started_at      timestamptz not null default now(),
  ended_at        timestamptz,
  duration_s      int,
  result          text check (result in ('pass','fail','finished','abandoned','crash')),
  minor_count     int not null default 0,
  serious_count   int not null default 0,
  dangerous_count int not null default 0,
  platform        text,                  -- 'web','ios','android'
  app_version     text
);
create index on public.drive_sessions (user_id, started_at desc);

create table public.drive_faults (
  id             bigint generated always as identity primary key,
  session_id     uuid not null references public.drive_sessions(id) on delete cascade,
  fault_type_id  text not null references public.fault_types(id),
  severity       text not null check (severity in ('minor','serious','dangerous')),
  t_offset_s     numeric(7,2) not null,  -- seconds into the drive
  pos_x          real,                   -- where on the map (for replay / heatmap)
  pos_z          real
);
create index on public.drive_faults (session_id);

-- AI instructor debrief after a drive (written by an Edge Function)
create table public.ai_debriefs (
  session_id  uuid primary key references public.drive_sessions(id) on delete cascade,
  locale      text not null,
  body        text not null,
  model       text,
  created_at  timestamptz not null default now()
);

-- =========================================================
-- 4. Progress per skill (kept up to date by a trigger)
-- =========================================================
create table public.skill_progress (
  user_id         uuid not null references public.profiles(id) on delete cascade,
  skill_id        text not null references public.skills(id),
  attempts        int  not null default 0,
  passes          int  not null default 0,
  best_minor      int,
  mastery         smallint not null default 0 check (mastery between 0 and 100),
  last_attempt_at timestamptz,
  primary key (user_id, skill_id)
);

create function public.update_skill_progress() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_skill text;
begin
  if new.ended_at is null then return new; end if;
  if tg_op = 'UPDATE' then
    if old.ended_at is not null then return new; end if;  -- already counted
  end if;
  select skill_id into v_skill from missions where id = new.mission_id;
  if v_skill is null then return new; end if;
  insert into skill_progress (user_id, skill_id, attempts, passes, best_minor, mastery, last_attempt_at)
  values (new.user_id, v_skill, 1, (new.result = 'pass')::int,
          case when new.result = 'pass' then new.minor_count end,
          case when new.result = 'pass' then 34 else 0 end, new.ended_at)
  on conflict (user_id, skill_id) do update set
    attempts        = skill_progress.attempts + 1,
    passes          = skill_progress.passes + (new.result = 'pass')::int,
    best_minor      = case when new.result = 'pass'
                           then least(coalesce(skill_progress.best_minor, 99), new.minor_count)
                           else skill_progress.best_minor end,
    mastery         = least(100, skill_progress.mastery + case when new.result = 'pass' then 34 else 0 end),
    last_attempt_at = new.ended_at;
  return new;
end $$;

create trigger drive_session_progress
  after insert or update of ended_at on public.drive_sessions
  for each row execute function public.update_skill_progress();

-- =========================================================
-- 5. Paid access (written only by the server / payment webhooks)
-- =========================================================
create table public.subscriptions (
  user_id             uuid primary key references public.profiles(id) on delete cascade,
  provider            text not null check (provider in ('stripe','revenuecat')),
  status              text not null check (status in ('active','trialing','past_due','canceled')),
  plan                text not null default 'pro',
  current_period_end  timestamptz,
  updated_at          timestamptz not null default now()
);

-- =========================================================
-- 6. Row level security
-- =========================================================
alter table public.profiles       enable row level security;
alter table public.levels         enable row level security;
alter table public.skills         enable row level security;
alter table public.missions       enable row level security;
alter table public.fault_types    enable row level security;
alter table public.drive_sessions enable row level security;
alter table public.drive_faults   enable row level security;
alter table public.ai_debriefs    enable row level security;
alter table public.skill_progress enable row level security;
alter table public.subscriptions  enable row level security;

-- content: everyone can read
create policy "read levels"      on public.levels      for select using (true);
create policy "read skills"      on public.skills      for select using (status <> 'hidden');
create policy "read missions"    on public.missions    for select using (status = 'live');
create policy "read fault types" on public.fault_types for select using (true);

-- own profile
create policy "own profile read"   on public.profiles for select using ((select auth.uid()) = id);
create policy "own profile update" on public.profiles for update using ((select auth.uid()) = id);

-- own drives
create policy "own sessions read"   on public.drive_sessions for select using ((select auth.uid()) = user_id);
create policy "own sessions insert" on public.drive_sessions for insert with check ((select auth.uid()) = user_id);
create policy "own sessions update" on public.drive_sessions for update using ((select auth.uid()) = user_id);

create policy "own faults read" on public.drive_faults for select
  using (exists (select 1 from public.drive_sessions s where s.id = session_id and s.user_id = (select auth.uid())));
create policy "own faults insert" on public.drive_faults for insert
  with check (exists (select 1 from public.drive_sessions s where s.id = session_id and s.user_id = (select auth.uid())));

create policy "own debriefs read" on public.ai_debriefs for select
  using (exists (select 1 from public.drive_sessions s where s.id = session_id and s.user_id = (select auth.uid())));

create policy "own progress read"     on public.skill_progress for select using ((select auth.uid()) = user_id);
create policy "own subscription read" on public.subscriptions  for select using ((select auth.uid()) = user_id);
-- no insert/update policies on ai_debriefs, skill_progress, subscriptions: only triggers / service role write them.

-- =========================================================
-- 7. Seed: journey map (levels + skills). Translations to be reviewed.
-- =========================================================
insert into public.levels (id, sort, title) values
 ('basics',     1, '{"en":"Basics","vi":"Cơ bản","fr":"Les bases","de":"Grundlagen"}'),
 ('junctions',  2, '{"en":"Junctions","vi":"Giao lộ","fr":"Intersections","de":"Kreuzungen"}'),
 ('roundabouts',3, '{"en":"Roundabouts","vi":"Vòng xuyến","fr":"Ronds-points","de":"Kreisverkehre"}'),
 ('manoeuvres', 4, '{"en":"Manoeuvres","vi":"Kỹ năng đỗ xe","fr":"Manœuvres","de":"Manöver"}'),
 ('roads',      5, '{"en":"Roads and hazards","vi":"Đường và tình huống nguy hiểm","fr":"Routes et dangers","de":"Straßen und Gefahren"}'),
 ('test_day',   6, '{"en":"Test day","vi":"Ngày thi","fr":"Jour de l''examen","de":"Prüfungstag"}');

insert into public.skills (id, level_id, sort, title, is_free, status) values
 ('moving_off',        'basics',      1, '{"en":"Moving off and stopping","vi":"Xuất phát và dừng xe","fr":"Démarrer et s''arrêter","de":"Anfahren und Anhalten"}', true, 'live'),
 ('normal_driving',    'basics',      2, '{"en":"Normal driving and speed limits","vi":"Lái bình thường và giới hạn tốc độ","fr":"Conduite normale et limites","de":"Normales Fahren und Tempolimits"}', true, 'live'),
 ('msm',               'basics',      3, '{"en":"Mirrors and signals (MSM)","vi":"Gương và xi nhan (MSM)","fr":"Rétroviseurs et clignotants (MSM)","de":"Spiegel und Blinker (MSM)"}', true, 'live'),
 ('t_junction_left',   'junctions',   1, '{"en":"T-junction, turn left","vi":"Ngã ba, rẽ trái","fr":"Intersection en T, à gauche","de":"T-Kreuzung, links"}', true, 'live'),
 ('t_junction_right',  'junctions',   2, '{"en":"T-junction, turn right","vi":"Ngã ba, rẽ phải","fr":"Intersection en T, à droite","de":"T-Kreuzung, rechts"}', false, 'coming_soon'),
 ('crossroads',        'junctions',   3, '{"en":"Crossroads","vi":"Ngã tư","fr":"Carrefours","de":"Kreuzungen"}', false, 'coming_soon'),
 ('traffic_lights',    'junctions',   4, '{"en":"Traffic lights and box junctions","vi":"Đèn giao thông và ô vàng","fr":"Feux et cases jaunes","de":"Ampeln und gelbe Kreuzungsfelder"}', false, 'coming_soon'),
 ('roundabout_ahead',  'roundabouts', 1, '{"en":"Roundabout, straight on","vi":"Vòng xuyến, đi thẳng","fr":"Rond-point, tout droit","de":"Kreisverkehr, geradeaus"}', true, 'live'),
 ('roundabout_right',  'roundabouts', 2, '{"en":"Roundabout, turn right","vi":"Vòng xuyến, rẽ phải","fr":"Rond-point, à droite","de":"Kreisverkehr, rechts"}', false, 'coming_soon'),
 ('roundabout_multi',  'roundabouts', 3, '{"en":"Mini and multi-lane roundabouts","vi":"Vòng xuyến mini và nhiều làn","fr":"Mini-ronds-points et multivoies","de":"Mini- und mehrspurige Kreisverkehre"}', false, 'coming_soon'),
 ('parallel_park',     'manoeuvres',  1, '{"en":"Parallel park","vi":"Đỗ song song","fr":"Créneau","de":"Längs einparken"}', false, 'coming_soon'),
 ('bay_park',          'manoeuvres',  2, '{"en":"Bay park, forward and reverse","vi":"Đỗ vào ô, tiến và lùi","fr":"Stationnement en bataille","de":"Einparken in Parklücke"}', false, 'coming_soon'),
 ('pull_up_right',     'manoeuvres',  3, '{"en":"Pull up on the right and reverse","vi":"Dừng bên phải và lùi","fr":"S''arrêter à droite et reculer","de":"Rechts anhalten und zurücksetzen"}', false, 'coming_soon'),
 ('emergency_stop',    'manoeuvres',  4, '{"en":"Emergency stop","vi":"Phanh khẩn cấp","fr":"Arrêt d''urgence","de":"Gefahrbremsung"}', false, 'coming_soon'),
 ('ped_crossings',     'roads',       1, '{"en":"Pedestrian crossings","vi":"Vạch qua đường","fr":"Passages piétons","de":"Fußgängerüberwege"}', false, 'coming_soon'),
 ('dual_carriageway',  'roads',       2, '{"en":"Dual carriageways, 70 mph","vi":"Đường đôi, 70 mph","fr":"Voies express, 70 mph","de":"Schnellstraßen, 70 mph"}', false, 'coming_soon'),
 ('rural_roads',       'roads',       3, '{"en":"Rural roads and bends","vi":"Đường quê và khúc cua","fr":"Routes de campagne et virages","de":"Landstraßen und Kurven"}', false, 'coming_soon'),
 ('hazards',           'roads',       4, '{"en":"Meeting traffic and hazards","vi":"Tránh xe và tình huống bất ngờ","fr":"Croisements et dangers","de":"Gegenverkehr und Gefahren"}', false, 'coming_soon'),
 ('show_me_tell_me',   'test_day',    1, '{"en":"Show me, tell me questions","vi":"Câu hỏi Show me, tell me","fr":"Questions Show me, tell me","de":"Show-me-tell-me-Fragen"}', false, 'coming_soon'),
 ('independent',       'test_day',    2, '{"en":"Independent driving (sat nav)","vi":"Lái độc lập (GPS)","fr":"Conduite autonome (GPS)","de":"Selbstständiges Fahren (Navi)"}', false, 'coming_soon'),
 ('mock_test',         'test_day',    3, '{"en":"Full mock test","vi":"Thi thử đầy đủ","fr":"Examen blanc complet","de":"Komplette Probeprüfung"}', false, 'live');

insert into public.fault_types (id, dvsa_category, title) values
 ('moveOff',   'Move off',               '{"en":"Move off – safety","vi":"Xuất phát – an toàn","fr":"Démarrage – sécurité","de":"Anfahren – Sicherheit"}'),
 ('mirrors',   'Use of mirrors',         '{"en":"Use of mirrors – change direction","vi":"Dùng gương – đổi hướng","fr":"Rétroviseurs – changement de direction","de":"Spiegel – Richtungswechsel"}'),
 ('signalsN',  'Signals',                '{"en":"Signals – necessary","vi":"Xi nhan – cần thiết","fr":"Clignotants – nécessaires","de":"Blinker – erforderlich"}'),
 ('signalsC',  'Signals',                '{"en":"Signals – correctly / cancelled","vi":"Xi nhan – đúng / tắt","fr":"Clignotants – corrects / annulés","de":"Blinker – korrekt / zurückgestellt"}'),
 ('jSpeed',    'Junctions',              '{"en":"Junctions – approach speed","vi":"Giao lộ – tốc độ tiếp cận","fr":"Intersections – vitesse d''approche","de":"Kreuzungen – Annäherung"}'),
 ('jObs',      'Junctions',              '{"en":"Junctions – observation","vi":"Giao lộ – quan sát","fr":"Intersections – observation","de":"Kreuzungen – Beobachtung"}'),
 ('speed',     'Use of speed',           '{"en":"Use of speed","vi":"Kiểm soát tốc độ","fr":"Vitesse","de":"Geschwindigkeit"}'),
 ('position',  'Positioning',            '{"en":"Positioning – normal driving","vi":"Vị trí – lái bình thường","fr":"Placement – conduite normale","de":"Fahrbahnposition"}'),
 ('control',   'Control',                '{"en":"Control – steering","vi":"Điều khiển – đánh lái","fr":"Contrôle – direction","de":"Kontrolle – Lenkung"}'),
 ('signs',     'Response to signs',      '{"en":"Response to signs – road markings","vi":"Tuân thủ biển báo – vạch kẻ","fr":"Signalisation – marquages","de":"Verkehrszeichen – Markierungen"}'),
 ('awareness', 'Awareness and planning', '{"en":"Awareness and planning","vi":"Nhận biết và dự đoán","fr":"Anticipation","de":"Vorausschau und Planung"}');

insert into public.missions (id, skill_id, kind, map_id, title) values
 ('town01_lesson', 't_junction_left', 'lesson', 'town_01', '{"en":"Town route: junction and roundabout","vi":"Lộ trình thị trấn: ngã ba và vòng xuyến","fr":"Parcours en ville : intersection et rond-point","de":"Stadtroute: Kreuzung und Kreisverkehr"}'),
 ('town01_mock',   'mock_test',       'mock',   'town_01', '{"en":"Mini mock test","vi":"Thi thử ngắn","fr":"Mini examen blanc","de":"Mini-Probeprüfung"}'),
 ('town01_free',   null,              'free',   'town_01', '{"en":"Free drive in town","vi":"Lái tự do trong thị trấn","fr":"Conduite libre en ville","de":"Freies Fahren in der Stadt"}');
