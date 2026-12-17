-- DevQuest Phase 7: accounts, profiles, server-side progress, ledgers, projects, saved code and Copilot history.
-- For the owner's own DevQuest project only (ref jwtnhzwkfnczcwwbdnsa). Never the Grolify CRM project.
--
-- Security model
-- * Every table has RLS. Learners read only their own rows.
-- * XP, coins, progress, achievements, skills, quests and the ledgers are written ONLY by public.game_commit, which only
--   the `game` Edge Function (service role) may execute, after it re-checks the game rules server-side.
-- * Learners may write only cosmetic or personal data directly, column by column: nickname, character, settings,
--   notification read flags, projects, drafts and Copilot conversations. Anonymous (guest) sessions write nothing.
-- * Table privileges are revoked first and granted explicitly, so it is safe whether or not the project grants new
--   tables to the API roles automatically.

-- ───────────────────────── helpers ─────────────────────────

-- True for a signed-in, non-guest user. Guests (anonymous sign-ins, used only for Copilot) keep their progress on the device.
create function public.is_member() returns boolean
language sql stable
set search_path = ''
as $$
  select auth.uid() is not null and coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
$$;

create function public.touch_updated_at() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end
$$;

-- {html, css, js?} with string values only, within a size limit.
create function public.valid_files(f jsonb, max_chars integer) returns boolean
language sql immutable
set search_path = ''
as $$
  select jsonb_typeof(f) = 'object'
    and jsonb_typeof(f -> 'html') = 'string'
    and jsonb_typeof(f -> 'css') = 'string'
    and (not f ? 'js' or jsonb_typeof(f -> 'js') = 'string')
    and (select count(*) from jsonb_object_keys(f)) <= 3
    and char_length(coalesce(f ->> 'html', '')) + char_length(coalesce(f ->> 'css', '')) + char_length(coalesce(f ->> 'js', '')) <= max_chars
$$;

-- ───────────────────────── catalogue (seeded from the app's curriculum by supabase/seed.sql) ─────────────────────────

create table public.characters (
  id text primary key check (id ~ '^[a-z]{2,20}$'),
  name text not null,
  title text not null,
  sort smallint not null unique
);

create table public.worlds (
  id text primary key check (id ~ '^[a-z]{2,20}$'),
  sort smallint not null unique,
  name text not null,
  unlock_after text references public.worlds (id),
  boss_id text not null unique,
  boss_name text not null,
  boss_xp integer not null check (boss_xp > 0)
);

-- Chapters double as the skill tree's nodes: a skill is proven by passing a chapter's practical missions.
create table public.chapters (
  id text primary key check (id ~ '^[a-z0-9-]{2,40}$'),
  world_id text not null references public.worlds (id),
  sort smallint not null,
  title text not null,
  unique (world_id, sort)
);

create table public.missions (
  id text primary key check (id ~ '^[a-z0-9-]{2,40}$'),
  chapter_id text not null references public.chapters (id),
  sort smallint not null,
  title text not null,
  kind text not null check (kind in ('lesson', 'challenge', 'quiz', 'debug', 'project')),
  difficulty text not null check (difficulty in ('beginner', 'intermediate', 'advanced')),
  xp integer not null check (xp > 0),
  unique (chapter_id, sort)
);

create table public.achievements (
  id text primary key check (id ~ '^[a-z0-9-]{2,40}$'),
  name text not null,
  description text not null,
  coins integer not null check (coins >= 0)
);

-- ───────────────────────── player data ─────────────────────────

create table public.profiles (
  id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  nickname text not null check (char_length(nickname) between 3 and 20 and nickname ~ '^[[:alnum:]]([[:alnum:] _-]*[[:alnum:]])?$'),
  character_id text not null references public.characters (id),
  xp integer not null default 0 check (xp >= 0),
  coins integer not null default 0 check (coins >= 0),
  streak_current integer not null default 0 check (streak_current >= 0),
  streak_best integer not null default 0 check (streak_best >= 0),
  last_active_day date,
  time_zone text not null default 'UTC' check (char_length(time_zone) between 1 and 64),
  -- bumped by every game_commit; the Edge Function uses it for optimistic concurrency
  version integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.user_settings (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  reduce_motion boolean not null default false,
  ambient_effects boolean not null default true,
  updated_at timestamptz not null default now()
);

create table public.mission_progress (
  user_id uuid not null references public.profiles (id) on delete cascade,
  mission_id text not null references public.missions (id),
  completed_at timestamptz not null default now(),
  assisted boolean not null,
  hints_used smallint not null default 0 check (hints_used between 0 and 3),
  solution_viewed boolean not null default false,
  copilot_used boolean not null default false,
  score real check (score between 0 and 1),
  primary key (user_id, mission_id)
);

create table public.boss_defeats (
  user_id uuid not null references public.profiles (id) on delete cascade,
  world_id text not null references public.worlds (id),
  defeated_at timestamptz not null default now(),
  primary key (user_id, world_id)
);

create table public.user_achievements (
  user_id uuid not null references public.profiles (id) on delete cascade,
  achievement_id text not null references public.achievements (id),
  unlocked_at timestamptz not null default now(),
  primary key (user_id, achievement_id)
);

create table public.user_skills (
  user_id uuid not null references public.profiles (id) on delete cascade,
  chapter_id text not null references public.chapters (id),
  proven_at timestamptz not null default now(),
  primary key (user_id, chapter_id)
);

create table public.daily_quests (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  day date not null,
  quests jsonb not null check (jsonb_typeof(quests) = 'array' and jsonb_array_length(quests) <= 10),
  updated_at timestamptz not null default now()
);

-- Append-only ledgers: every XP or coin change has a row, written in the same transaction as the balance.
create table public.xp_transactions (
  id uuid primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  amount integer not null check (amount > 0),
  reason text not null check (char_length(reason) <= 160),
  created_at timestamptz not null default now()
);

create table public.coin_transactions (
  id uuid primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  amount integer not null check (amount > 0),
  reason text not null check (char_length(reason) <= 160),
  created_at timestamptz not null default now()
);

-- Every completion claim the server accepted, with the code that passed (audit trail and future re-verification).
create table public.challenge_submissions (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles (id) on delete cascade,
  mission_id text references public.missions (id),
  world_id text references public.worlds (id),
  files jsonb check (files is null or public.valid_files(files, 210000)),
  hints_used smallint not null default 0 check (hints_used between 0 and 3),
  solution_viewed boolean not null default false,
  copilot_used boolean not null default false,
  score real check (score between 0 and 1),
  outcome text not null check (outcome in ('awarded', 'practice', 'imported')),
  created_at timestamptz not null default now(),
  check ((mission_id is null) <> (world_id is null))
);

create table public.activity (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('joined', 'character', 'rename', 'mission', 'boss', 'achievement', 'skill', 'level')),
  label text not null check (char_length(label) <= 160),
  created_at timestamptz not null default clock_timestamp()
);

create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  kind text not null check (kind in ('system', 'achievement', 'reward', 'quest')),
  title text not null check (char_length(title) <= 120),
  body text not null check (char_length(body) <= 300),
  read boolean not null default false,
  created_at timestamptz not null default clock_timestamp()
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 60 and name = btrim(name)),
  template text not null check (template in ('blank', 'dom', 'console', 'canvas')),
  files jsonb not null check (public.valid_files(files, 200000)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Work-in-progress code for a mission step or boss ("saved code").
create table public.code_drafts (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  key text not null check (key ~ '^[A-Za-z0-9:_.-]{1,120}$'),
  files jsonb not null check (public.valid_files(files, 100000)),
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);

create table public.ai_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  context_key text not null check (context_key ~ '^[A-Za-z0-9:_.-]{1,120}$'),
  title text not null default '' check (char_length(title) <= 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, context_key)
);

create table public.ai_messages (
  id bigint generated always as identity primary key,
  conversation_id uuid not null references public.ai_conversations (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null check (char_length(content) between 1 and 20000),
  created_at timestamptz not null default clock_timestamp()
);

create index chapters_world on public.chapters (world_id);
create index missions_chapter on public.missions (chapter_id);
create index xp_transactions_user on public.xp_transactions (user_id, created_at desc);
create index coin_transactions_user on public.coin_transactions (user_id, created_at desc);
create index challenge_submissions_user on public.challenge_submissions (user_id, created_at desc);
create index activity_user on public.activity (user_id, created_at desc);
create index notifications_user on public.notifications (user_id, created_at desc);
create index projects_user on public.projects (user_id, updated_at desc);
create index ai_messages_conversation on public.ai_messages (conversation_id, id);
create index ai_messages_user on public.ai_messages (user_id);

-- ───────────────────────── triggers ─────────────────────────

create trigger profiles_touch before update on public.profiles for each row execute function public.touch_updated_at();
create trigger settings_touch before update on public.user_settings for each row execute function public.touch_updated_at();
create trigger projects_touch before update on public.projects for each row execute function public.touch_updated_at();
create trigger drafts_touch before update on public.code_drafts for each row execute function public.touch_updated_at();
create trigger conversations_touch before update on public.ai_conversations for each row execute function public.touch_updated_at();

-- A new profile gets its settings row, a welcome notification and the first history entry.
create function public.on_profile_created() returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  insert into public.user_settings (user_id) values (new.id);
  insert into public.notifications (user_id, kind, title, body)
    values (new.id, 'system', 'Welcome to DevQuest, ' || new.nickname,
            'Your journey starts in Foundation Forest. Complete missions to earn XP and unlock new worlds.');
  insert into public.activity (user_id, kind, label) values (new.id, 'joined', 'Joined DevQuest as ' || new.nickname);
  return new;
end
$$;
create trigger profiles_created after insert on public.profiles for each row execute function public.on_profile_created();

-- Renames and character switches go into the learning history.
create function public.on_profile_changed() returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  if new.nickname is distinct from old.nickname then
    insert into public.activity (user_id, kind, label) values (new.id, 'rename', 'Renamed to ' || new.nickname);
  end if;
  if new.character_id is distinct from old.character_id then
    insert into public.activity (user_id, kind, label)
      values (new.id, 'character', 'Switched character to ' || initcap(new.character_id));
  end if;
  return new;
end
$$;
create trigger profiles_changed after update of nickname, character_id on public.profiles
  for each row execute function public.on_profile_changed();

-- Caps that keep one account's storage bounded.
create function public.enforce_caps() returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  if tg_table_name = 'projects' then
    if (select count(*) from public.projects where user_id = new.user_id) >= 50 then
      raise exception 'You can keep up to 50 projects. Delete one to make room.' using errcode = 'P0001';
    end if;
  elsif tg_table_name = 'code_drafts' then
    if (select count(*) from public.code_drafts where user_id = new.user_id) >= 300 then
      raise exception 'Too many saved drafts.' using errcode = 'P0001';
    end if;
  elsif tg_table_name = 'ai_conversations' then
    if (select count(*) from public.ai_conversations where user_id = new.user_id) >= 300 then
      -- make room by dropping the conversation used least recently
      delete from public.ai_conversations where id = (
        select id from public.ai_conversations where user_id = new.user_id order by updated_at asc limit 1);
    end if;
  end if;
  return new;
end
$$;
create trigger projects_cap before insert on public.projects for each row execute function public.enforce_caps();
create trigger drafts_cap before insert on public.code_drafts for each row execute function public.enforce_caps();
create trigger conversations_cap before insert on public.ai_conversations for each row execute function public.enforce_caps();

-- A conversation keeps its latest 100 messages and is marked as recently used.
create function public.on_ai_message() returns trigger
language plpgsql security definer
set search_path = ''
as $$
begin
  update public.ai_conversations set updated_at = now() where id = new.conversation_id;
  delete from public.ai_messages where conversation_id = new.conversation_id and id <= (
    select id from public.ai_messages where conversation_id = new.conversation_id order by id desc offset 100 limit 1);
  return new;
end
$$;
create trigger ai_messages_after after insert on public.ai_messages for each row execute function public.on_ai_message();

-- ───────────────────────── server-side game functions (service role only) ─────────────────────────

-- Everything the game engine needs for one player, in one round trip.
create function public.game_state(p_user uuid) returns jsonb
language sql stable security definer
set search_path = ''
as $$
  select case when p.id is null then null else jsonb_build_object(
    'profile', to_jsonb(p),
    'missions', coalesce((select jsonb_agg(to_jsonb(m)) from public.mission_progress m where m.user_id = p_user), '[]'),
    'bosses', coalesce((select jsonb_agg(to_jsonb(b)) from public.boss_defeats b where b.user_id = p_user), '[]'),
    'achievements', coalesce((select jsonb_agg(to_jsonb(a)) from public.user_achievements a where a.user_id = p_user), '[]'),
    'skills', coalesce((select jsonb_agg(to_jsonb(s)) from public.user_skills s where s.user_id = p_user), '[]'),
    'daily', (select to_jsonb(d) from public.daily_quests d where d.user_id = p_user),
    'recent_submissions', (select count(*) from public.challenge_submissions c
                           where c.user_id = p_user and c.outcome <> 'imported'
                             and c.created_at > now() - interval '1 minute')
  ) end
  from (select 1) one left join public.profiles p on p.id = p_user
$$;

-- Applies the result of one game-engine run atomically. Fails with 'version_conflict' if the profile changed since
-- game_state was read (the function then re-reads and retries), and refuses any balance change that the ledger rows
-- don't account for exactly.
create function public.game_commit(p_user uuid, p_version integer, p jsonb) returns integer
language plpgsql security definer
set search_path = ''
as $$
declare
  v_old public.profiles;
  v_new_xp integer := (p -> 'profile' ->> 'xp')::integer;
  v_new_coins integer := (p -> 'profile' ->> 'coins')::integer;
  v_xp_sum integer;
  v_coin_sum integer;
begin
  select * into v_old from public.profiles where id = p_user for update;
  if not found then raise exception 'no_profile' using errcode = 'DQ404'; end if;
  if v_old.version <> p_version then raise exception 'version_conflict' using errcode = 'DQ409'; end if;

  select coalesce(sum((e ->> 'amount')::integer) filter (where e ->> 'currency' = 'xp'), 0),
         coalesce(sum((e ->> 'amount')::integer) filter (where e ->> 'currency' = 'coins'), 0)
    into v_xp_sum, v_coin_sum
    from jsonb_array_elements(coalesce(p -> 'ledger', '[]')) e;
  if v_new_xp <> v_old.xp + v_xp_sum or v_new_coins <> v_old.coins + v_coin_sum then
    raise exception 'ledger_mismatch' using errcode = 'DQ422';
  end if;

  update public.profiles set
    xp = v_new_xp,
    coins = v_new_coins,
    streak_current = (p -> 'profile' ->> 'streak_current')::integer,
    streak_best = (p -> 'profile' ->> 'streak_best')::integer,
    last_active_day = (p -> 'profile' ->> 'last_active_day')::date,
    time_zone = coalesce(p -> 'profile' ->> 'time_zone', v_old.time_zone),
    version = version + 1
  where id = p_user;

  insert into public.xp_transactions (id, user_id, amount, reason, created_at)
    select (e ->> 'id')::uuid, p_user, (e ->> 'amount')::integer, e ->> 'reason', (e ->> 'at')::timestamptz
    from jsonb_array_elements(coalesce(p -> 'ledger', '[]')) e where e ->> 'currency' = 'xp';
  insert into public.coin_transactions (id, user_id, amount, reason, created_at)
    select (e ->> 'id')::uuid, p_user, (e ->> 'amount')::integer, e ->> 'reason', (e ->> 'at')::timestamptz
    from jsonb_array_elements(coalesce(p -> 'ledger', '[]')) e where e ->> 'currency' = 'coins';

  insert into public.mission_progress (user_id, mission_id, completed_at, assisted, hints_used, solution_viewed, copilot_used, score)
    select p_user, e ->> 'mission_id', (e ->> 'completed_at')::timestamptz, (e ->> 'assisted')::boolean,
           (e ->> 'hints_used')::smallint, (e ->> 'solution_viewed')::boolean, coalesce((e ->> 'copilot_used')::boolean, false),
           (e ->> 'score')::real
    from jsonb_array_elements(coalesce(p -> 'missions', '[]')) e
  on conflict (user_id, mission_id) do update set score = excluded.score
    where excluded.score is not null and (public.mission_progress.score is null or excluded.score > public.mission_progress.score);

  insert into public.boss_defeats (user_id, world_id, defeated_at)
    select p_user, e ->> 'world_id', (e ->> 'defeated_at')::timestamptz from jsonb_array_elements(coalesce(p -> 'bosses', '[]')) e
  on conflict do nothing;
  insert into public.user_achievements (user_id, achievement_id, unlocked_at)
    select p_user, e ->> 'id', (e ->> 'at')::timestamptz from jsonb_array_elements(coalesce(p -> 'achievements', '[]')) e
  on conflict do nothing;
  insert into public.user_skills (user_id, chapter_id, proven_at)
    select p_user, e ->> 'id', (e ->> 'at')::timestamptz from jsonb_array_elements(coalesce(p -> 'skills', '[]')) e
  on conflict do nothing;

  if p ? 'daily' and jsonb_typeof(p -> 'daily') = 'object' then
    insert into public.daily_quests (user_id, day, quests) values (p_user, (p -> 'daily' ->> 'day')::date, p -> 'daily' -> 'quests')
    on conflict (user_id) do update set day = excluded.day, quests = excluded.quests, updated_at = now();
  end if;

  insert into public.challenge_submissions (user_id, mission_id, world_id, files, hints_used, solution_viewed, copilot_used, score, outcome)
    select p_user, e ->> 'mission_id', e ->> 'world_id', e -> 'files', coalesce((e ->> 'hints_used')::smallint, 0),
           coalesce((e ->> 'solution_viewed')::boolean, false), coalesce((e ->> 'copilot_used')::boolean, false),
           (e ->> 'score')::real, e ->> 'outcome'
    from jsonb_array_elements(coalesce(p -> 'submissions', '[]')) e;

  insert into public.activity (user_id, kind, label)
    select p_user, e ->> 'kind', e ->> 'label' from jsonb_array_elements(coalesce(p -> 'activity', '[]')) with ordinality as t(e, n) order by n;
  insert into public.notifications (user_id, kind, title, body)
    select p_user, e ->> 'kind', e ->> 'title', e ->> 'body' from jsonb_array_elements(coalesce(p -> 'notifications', '[]')) with ordinality as t(e, n) order by n;

  -- keep history bounded (same limits as the device save)
  delete from public.activity where user_id = p_user and id in (
    select id from public.activity where user_id = p_user order by created_at desc offset 200);
  delete from public.notifications where user_id = p_user and id in (
    select id from public.notifications where user_id = p_user order by created_at desc offset 100);

  return v_old.version + 1;
end
$$;

-- ───────────────────────── learning statistics ─────────────────────────

create view public.learning_stats with (security_invoker = true) as
select
  p.id as user_id,
  p.xp,
  p.coins,
  p.streak_best,
  (select count(*) from public.mission_progress m where m.user_id = p.id) as missions_completed,
  (select count(*) from public.mission_progress m where m.user_id = p.id and not m.assisted) as missions_independent,
  (select count(*) from public.mission_progress m where m.user_id = p.id and m.assisted) as missions_assisted,
  (select count(*) from public.boss_defeats b where b.user_id = p.id) as bosses_defeated,
  (select count(*) from public.user_skills s where s.user_id = p.id) as skills_proven,
  (select count(*) from public.user_achievements a where a.user_id = p.id) as achievements_unlocked,
  (select count(*) from public.projects pr where pr.user_id = p.id) as projects,
  (select count(*) from public.copilot_usage c where c.user_id = p.id and c.status = 'ok') as copilot_answers
from public.profiles p;

-- ───────────────────────── row level security ─────────────────────────

alter table public.characters enable row level security;
alter table public.worlds enable row level security;
alter table public.chapters enable row level security;
alter table public.missions enable row level security;
alter table public.achievements enable row level security;
alter table public.profiles enable row level security;
alter table public.user_settings enable row level security;
alter table public.mission_progress enable row level security;
alter table public.boss_defeats enable row level security;
alter table public.user_achievements enable row level security;
alter table public.user_skills enable row level security;
alter table public.daily_quests enable row level security;
alter table public.xp_transactions enable row level security;
alter table public.coin_transactions enable row level security;
alter table public.challenge_submissions enable row level security;
alter table public.activity enable row level security;
alter table public.notifications enable row level security;
alter table public.projects enable row level security;
alter table public.code_drafts enable row level security;
alter table public.ai_conversations enable row level security;
alter table public.ai_messages enable row level security;

-- catalogue: public, read-only
create policy "Catalogue is public" on public.characters for select to anon, authenticated using (true);
create policy "Catalogue is public" on public.worlds for select to anon, authenticated using (true);
create policy "Catalogue is public" on public.chapters for select to anon, authenticated using (true);
create policy "Catalogue is public" on public.missions for select to anon, authenticated using (true);
create policy "Catalogue is public" on public.achievements for select to anon, authenticated using (true);

-- profiles: read, create and delete your own; update only the cosmetic columns granted below
create policy "Read own profile" on public.profiles for select to authenticated using (id = (select auth.uid()));
create policy "Create own profile" on public.profiles for insert to authenticated
  with check (id = (select auth.uid()) and (select public.is_member()));
create policy "Update own profile" on public.profiles for update to authenticated
  using (id = (select auth.uid()) and (select public.is_member())) with check (id = (select auth.uid()));
create policy "Reset own profile" on public.profiles for delete to authenticated using (id = (select auth.uid()));

create policy "Read own settings" on public.user_settings for select to authenticated using (user_id = (select auth.uid()));
create policy "Update own settings" on public.user_settings for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- engine-owned records: read-only to their owner
create policy "Read own progress" on public.mission_progress for select to authenticated using (user_id = (select auth.uid()));
create policy "Read own bosses" on public.boss_defeats for select to authenticated using (user_id = (select auth.uid()));
create policy "Read own achievements" on public.user_achievements for select to authenticated using (user_id = (select auth.uid()));
create policy "Read own skills" on public.user_skills for select to authenticated using (user_id = (select auth.uid()));
create policy "Read own quests" on public.daily_quests for select to authenticated using (user_id = (select auth.uid()));
create policy "Read own XP ledger" on public.xp_transactions for select to authenticated using (user_id = (select auth.uid()));
create policy "Read own coin ledger" on public.coin_transactions for select to authenticated using (user_id = (select auth.uid()));
create policy "Read own submissions" on public.challenge_submissions for select to authenticated using (user_id = (select auth.uid()));
create policy "Read own activity" on public.activity for select to authenticated using (user_id = (select auth.uid()));

create policy "Read own notifications" on public.notifications for select to authenticated using (user_id = (select auth.uid()));
create policy "Mark own notifications read" on public.notifications for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- the learner's own work
create policy "Read own projects" on public.projects for select to authenticated using (user_id = (select auth.uid()));
create policy "Create own projects" on public.projects for insert to authenticated
  with check (user_id = (select auth.uid()) and (select public.is_member()));
create policy "Edit own projects" on public.projects for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Delete own projects" on public.projects for delete to authenticated using (user_id = (select auth.uid()));

create policy "Read own drafts" on public.code_drafts for select to authenticated using (user_id = (select auth.uid()));
create policy "Create own drafts" on public.code_drafts for insert to authenticated
  with check (user_id = (select auth.uid()) and (select public.is_member()));
create policy "Edit own drafts" on public.code_drafts for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Delete own drafts" on public.code_drafts for delete to authenticated using (user_id = (select auth.uid()));

create policy "Read own conversations" on public.ai_conversations for select to authenticated using (user_id = (select auth.uid()));
create policy "Start own conversations" on public.ai_conversations for insert to authenticated
  with check (user_id = (select auth.uid()) and (select public.is_member()));
create policy "Rename own conversations" on public.ai_conversations for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Delete own conversations" on public.ai_conversations for delete to authenticated using (user_id = (select auth.uid()));

create policy "Read own messages" on public.ai_messages for select to authenticated using (user_id = (select auth.uid()));
create policy "Add messages to own conversations" on public.ai_messages for insert to authenticated
  with check (user_id = (select auth.uid()) and exists (
    select 1 from public.ai_conversations c where c.id = conversation_id and c.user_id = (select auth.uid())));

-- ───────────────────────── privileges ─────────────────────────

revoke all on public.characters, public.worlds, public.chapters, public.missions, public.achievements,
  public.profiles, public.user_settings, public.mission_progress, public.boss_defeats, public.user_achievements,
  public.user_skills, public.daily_quests, public.xp_transactions, public.coin_transactions, public.challenge_submissions,
  public.activity, public.notifications, public.projects, public.code_drafts, public.ai_conversations, public.ai_messages,
  public.learning_stats
  from anon, authenticated;

grant select on public.characters, public.worlds, public.chapters, public.missions, public.achievements to anon, authenticated;

grant select, delete on public.profiles to authenticated;
grant insert (nickname, character_id) on public.profiles to authenticated;
grant update (nickname, character_id) on public.profiles to authenticated;

grant select on public.user_settings to authenticated;
grant update (reduce_motion, ambient_effects) on public.user_settings to authenticated;

grant select on public.mission_progress, public.boss_defeats, public.user_achievements, public.user_skills, public.daily_quests,
  public.xp_transactions, public.coin_transactions, public.challenge_submissions, public.activity, public.learning_stats
  to authenticated;

grant select on public.notifications to authenticated;
grant update (read) on public.notifications to authenticated;

grant select, delete on public.projects to authenticated;
grant insert (name, template, files) on public.projects to authenticated;
grant update (name, files) on public.projects to authenticated;

grant select, delete on public.code_drafts to authenticated;
grant insert (key, files) on public.code_drafts to authenticated;
-- upserts (insert … on conflict do update) set every sent column, so key needs the update grant too
grant update (key, files) on public.code_drafts to authenticated;

grant select, delete on public.ai_conversations to authenticated;
grant insert (context_key, title) on public.ai_conversations to authenticated;
grant update (title) on public.ai_conversations to authenticated;

grant select on public.ai_messages to authenticated;
grant insert (conversation_id, role, content) on public.ai_messages to authenticated;

-- functions: Postgres lets PUBLIC execute new functions by default, so lock the privileged ones down
revoke execute on function public.game_state(uuid), public.game_commit(uuid, integer, jsonb),
  public.on_profile_created(), public.on_profile_changed(), public.enforce_caps(), public.on_ai_message()
  from public, anon, authenticated;
grant execute on function public.game_state(uuid), public.game_commit(uuid, integer, jsonb) to service_role;
