-- Security tests for the Phase 7 schema. Run against a disposable database that has the Supabase auth schema,
-- copilot-setup.sql and accounts-setup.sql applied (see docs/BACKEND.md, "Testing the database locally"):
--   psql -v ON_ERROR_STOP=1 -f supabase/tests/rls.sql
-- Every check raises an exception on failure; the run ends with "ALL RLS TESTS PASSED". Nothing is left behind.
\set QUIET on
begin;

create schema tests;
grant usage on schema tests to authenticated, anon, service_role;

-- true if the statement fails (as the current role)
create function tests.fails(stmt text) returns boolean language plpgsql as $$
begin
  execute stmt;
  return false;
exception when others then
  return true;
end $$;
-- number of rows a statement touched (as the current role)
create function tests.affected(stmt text) returns integer language plpgsql as $$
declare n integer;
begin
  execute stmt;
  get diagnostics n = row_count;
  return n;
end $$;
create function tests.ok(cond boolean, label text) returns void language plpgsql as $$
begin
  if cond is not true then raise exception 'FAILED: %', label; end if;
end $$;
grant execute on all functions in schema tests to authenticated, anon, service_role;

create function tests.login(uid uuid, anonymous boolean default false) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claims',
    json_build_object('sub', uid, 'role', 'authenticated', 'is_anonymous', anonymous)::text, true);
  perform set_config('role', 'authenticated', true);
end $$;
grant execute on function tests.login(uuid, boolean) to authenticated, anon;

insert into auth.users (id, aud, role, email, instance_id) values
  ('00000000-0000-0000-0000-0000000000a1', 'authenticated', 'authenticated', 'ada@example.test', '00000000-0000-0000-0000-000000000000'),
  ('00000000-0000-0000-0000-0000000000b2', 'authenticated', 'authenticated', 'bo@example.test', '00000000-0000-0000-0000-000000000000'),
  ('00000000-0000-0000-0000-0000000000c3', 'authenticated', 'authenticated', null, '00000000-0000-0000-0000-000000000000');

-- ── as Ada ──
select tests.login('00000000-0000-0000-0000-0000000000a1');
select tests.ok(not tests.fails($$insert into public.profiles (nickname, character_id) values ('Ada Byte', 'nova')$$), 'member can create own profile');
select tests.ok((select count(*) from public.user_settings) = 1, 'settings row created with the profile');
select tests.ok((select count(*) from public.notifications) = 1, 'welcome notification created');
select tests.ok((select count(*) from public.activity where kind = 'joined') = 1, 'joined activity created');
select tests.ok(tests.fails($$insert into public.profiles (id, nickname, character_id) values ('00000000-0000-0000-0000-0000000000b2', 'Imposter', 'nova')$$), 'cannot create a profile for someone else');
select tests.ok(tests.fails($$insert into public.profiles (nickname, character_id, xp) values ('Rich', 'nova', 99999)$$), 'cannot insert XP');
select tests.ok(tests.fails($$update public.profiles set xp = 99999$$), 'cannot set own XP');
select tests.ok(tests.fails($$update public.profiles set coins = 99999$$), 'cannot set own coins');
select tests.ok(tests.fails($$update public.profiles set streak_best = 99$$), 'cannot set own streak');
select tests.ok(tests.fails($$update public.profiles set version = 99$$), 'cannot set own version');
select tests.ok(tests.fails($$update public.profiles set nickname = '<script>'$$), 'nickname rules enforced in the database');
select tests.ok(tests.fails($$update public.profiles set character_id = 'shrek'$$), 'unknown character rejected');
select tests.ok(tests.affected($$update public.profiles set nickname = 'Ada Lovelace', character_id = 'nyx'$$) = 1, 'can update nickname and character');
select tests.ok((select count(*) from public.activity where kind in ('rename', 'character')) = 2, 'rename and character switch logged');
select tests.ok(tests.fails($$insert into public.mission_progress (user_id, mission_id, assisted) values (auth.uid(), 'forest-roots-1', false)$$), 'cannot write mission progress');
select tests.ok(tests.fails($$insert into public.boss_defeats (user_id, world_id) values (auth.uid(), 'forest')$$), 'cannot write boss defeats');
select tests.ok(tests.fails($$insert into public.xp_transactions (id, user_id, amount, reason) values (gen_random_uuid(), auth.uid(), 500, 'gift')$$), 'cannot write the XP ledger');
select tests.ok(tests.fails($$insert into public.coin_transactions (id, user_id, amount, reason) values (gen_random_uuid(), auth.uid(), 500, 'gift')$$), 'cannot write the coin ledger');
select tests.ok(tests.fails($$insert into public.user_achievements (user_id, achievement_id) values (auth.uid(), 'full-stack')$$), 'cannot grant achievements');
select tests.ok(tests.fails($$insert into public.user_skills (user_id, chapter_id) values (auth.uid(), 'forest-roots')$$), 'cannot grant skills');
select tests.ok(tests.fails($$insert into public.daily_quests (user_id, day, quests) values (auth.uid(), current_date, '[]')$$), 'cannot write quests');
select tests.ok(tests.fails($$insert into public.challenge_submissions (user_id, mission_id, outcome) values (auth.uid(), 'forest-roots-1', 'awarded')$$), 'cannot write submissions');
select tests.ok(tests.fails($$insert into public.activity (user_id, kind, label) values (auth.uid(), 'boss', 'Defeated everything')$$), 'cannot write activity');
select tests.ok(tests.fails($$insert into public.notifications (user_id, kind, title, body) values (auth.uid(), 'system', 'x', 'y')$$), 'cannot write notifications');
select tests.ok(tests.fails($$update public.notifications set title = 'changed'$$), 'cannot change notification text');
select tests.ok(tests.affected($$update public.notifications set read = true$$) = 1, 'can mark own notifications read');
select tests.ok(tests.fails($$select public.game_commit(auth.uid(), 0, '{}'::jsonb)$$), 'cannot call game_commit');
select tests.ok(tests.fails($$select public.game_state(auth.uid())$$), 'cannot call game_state');
select tests.ok(tests.affected($$update public.user_settings set reduce_motion = true$$) = 1, 'can update own settings');
select tests.ok(not tests.fails($$insert into public.projects (name, template, files) values ('Neon page', 'dom', '{"html":"<p>hi</p>","css":"","js":""}')$$), 'can create a project');
select tests.ok(tests.fails($$insert into public.projects (name, template, files) values ('Bad', 'dom', '{"html":1,"css":""}')$$), 'project files validated');
select tests.ok(tests.fails($$insert into public.projects (name, template, files) values ('Big', 'dom', jsonb_build_object('html', repeat('x', 200001), 'css', ''))$$), 'project size capped');
select tests.ok(not tests.fails($$insert into public.code_drafts (key, files) values ('forest-roots-2:1', '{"html":"<p>","css":""}')$$), 'can save a draft');
select tests.ok(not tests.fails($$insert into public.ai_conversations (context_key, title) values ('mission:forest-roots-2:1', 'Tags')$$), 'can start a conversation');
select tests.ok(not tests.fails($$insert into public.ai_messages (conversation_id, role, content) select id, 'user', 'Why is my link broken?' from public.ai_conversations$$), 'can add a message');
select tests.ok((select count(*) from public.learning_stats) = 1, 'learning_stats shows own row');
select set_config('tests.ada_conversation', (select id::text from public.ai_conversations limit 1), true);

-- ── as Bo ──
select tests.login('00000000-0000-0000-0000-0000000000b2');
select tests.ok((select count(*) from public.profiles) = 0, 'cannot see other profiles');
select tests.ok((select count(*) from public.projects) = 0, 'cannot see other projects');
select tests.ok((select count(*) from public.code_drafts) = 0, 'cannot see other drafts');
select tests.ok((select count(*) from public.ai_messages) = 0, 'cannot see other conversations');
select tests.ok((select count(*) from public.notifications) = 0, 'cannot see other notifications');
select tests.ok((select count(*) from public.activity) = 0, 'cannot see other activity');
select tests.ok((select count(*) from public.learning_stats) = 0, 'cannot see other stats');
select tests.ok(tests.affected($$update public.projects set name = 'pwned'$$) = 0, 'cannot edit other projects');
select tests.ok(tests.affected($$delete from public.projects$$) = 0, 'cannot delete other projects');
select tests.ok(tests.affected($$delete from public.profiles$$) = 0, 'cannot delete other profiles');
select tests.ok(tests.fails($$insert into public.projects (name, template, files) values ('No profile', 'dom', '{"html":"","css":""}')$$), 'no project before a profile exists');
select tests.ok(tests.fails($$insert into public.profiles (nickname, character_id) values ('Bo', 'kai')$$), 'nickname too short rejected');
select tests.ok(not tests.fails($$insert into public.profiles (nickname, character_id) values ('Bo Rivers', 'kai')$$), 'Bo creates a profile');
select tests.ok(tests.fails(format($$insert into public.ai_messages (conversation_id, role, content) values (%L, 'user', 'sneaky')$$,
  current_setting('tests.ada_conversation'))), 'cannot post into another learner''s conversation');
select tests.ok(tests.fails($$insert into public.projects (user_id, name, template, files) values ('00000000-0000-0000-0000-0000000000a1', 'Gift', 'dom', '{"html":"","css":""}')$$), 'cannot create a project for someone else');

-- ── as a guest (anonymous Copilot session) ──
select tests.login('00000000-0000-0000-0000-0000000000c3', true);
select tests.ok(tests.fails($$insert into public.profiles (nickname, character_id) values ('Guesty', 'nova')$$), 'guests cannot create a profile');

-- ── as anon (no session) ──
reset role;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
set local role anon;
select tests.ok((select count(*) from public.missions) = 50, 'catalogue is public');
select tests.ok(tests.fails($$select * from public.profiles$$), 'anon cannot read profiles');
select tests.ok(tests.fails($$select * from public.projects$$), 'anon cannot read projects');
reset role;

-- ── server functions (service role) ──
set local role service_role;
do $$
declare v integer; s jsonb;
begin
  s := public.game_state('00000000-0000-0000-0000-0000000000a1');
  perform tests.ok((s -> 'profile' ->> 'version')::integer = 0, 'game_state returns the profile');
  perform tests.ok(public.game_state('00000000-0000-0000-0000-0000000000c3') is null, 'game_state is null without a profile');
  v := public.game_commit('00000000-0000-0000-0000-0000000000a1', 0, '{
    "profile": {"xp": 50, "coins": 0, "streak_current": 1, "streak_best": 1, "last_active_day": "2026-12-17", "time_zone": "Asia/Kolkata"},
    "missions": [{"mission_id": "forest-roots-1", "completed_at": "2026-12-17T10:00:00Z", "assisted": false, "hints_used": 0, "solution_viewed": false, "copilot_used": false, "score": null}],
    "ledger": [{"id": "5b6f1c1e-0000-4000-8000-000000000001", "currency": "xp", "amount": 50, "reason": "Mission: Signal in the Soil", "at": "2026-12-17T10:00:00Z"}],
    "daily": {"day": "2026-12-17", "quests": []},
    "activity": [{"kind": "mission", "label": "Completed “Signal in the Soil”"}],
    "submissions": [{"mission_id": "forest-roots-1", "files": {"html": "<!doctype html>", "css": ""}, "hints_used": 0, "outcome": "awarded"}]
  }');
  perform tests.ok(v = 1, 'commit bumps the version');
  perform tests.ok((select xp from public.profiles where id = '00000000-0000-0000-0000-0000000000a1') = 50, 'XP applied');
  perform tests.ok((select time_zone from public.profiles where id = '00000000-0000-0000-0000-0000000000a1') = 'Asia/Kolkata', 'time zone stored');
  perform tests.ok(tests.fails($q$select public.game_commit('00000000-0000-0000-0000-0000000000a1', 0, '{"profile":{"xp":50,"coins":0,"streak_current":1,"streak_best":1}}')$q$), 'stale version rejected');
  perform tests.ok(tests.fails($q$select public.game_commit('00000000-0000-0000-0000-0000000000a1', 1, '{"profile":{"xp":999,"coins":0,"streak_current":1,"streak_best":1}}')$q$), 'balance change without ledger rows rejected');
  perform tests.ok(tests.fails($q$select public.game_commit('00000000-0000-0000-0000-0000000000a1', 1, '{"profile":{"xp":50,"coins":0,"streak_current":1,"streak_best":1},"missions":[{"mission_id":"made-up","completed_at":"2026-12-17T10:00:00Z","assisted":false,"hints_used":0,"solution_viewed":false}]}')$q$), 'unknown mission rejected by foreign key');
  perform tests.ok((select count(*) from public.xp_transactions) = 1, 'one ledger row');
end $$;
reset role;

-- ── reset: deleting your profile removes your game data, but not Copilot usage ──
insert into public.copilot_usage (user_id, mode, context_kind, provider, model, status)
  values ('00000000-0000-0000-0000-0000000000a1', 'hint', 'mission', 'gemini', 'flash', 'ok');
select tests.login('00000000-0000-0000-0000-0000000000a1');
select tests.ok((select count(*) from public.mission_progress) = 1, 'Ada sees her progress');
select tests.ok((select missions_completed from public.learning_stats) = 1 and (select copilot_answers from public.learning_stats) = 1, 'stats count progress and Copilot');
select tests.ok(tests.affected($$delete from public.profiles$$) = 1, 'Ada can reset her save');
reset role;
select tests.ok((select count(*) from public.mission_progress where user_id = '00000000-0000-0000-0000-0000000000a1') = 0, 'progress removed on reset');
select tests.ok((select count(*) from public.xp_transactions where user_id = '00000000-0000-0000-0000-0000000000a1') = 0, 'ledger removed on reset');
select tests.ok((select count(*) from public.projects where user_id = '00000000-0000-0000-0000-0000000000a1') = 0, 'projects removed on reset');
select tests.ok((select count(*) from public.copilot_usage where user_id = '00000000-0000-0000-0000-0000000000a1') = 1, 'Copilot usage survives a reset');

\echo ALL RLS TESTS PASSED
rollback;
