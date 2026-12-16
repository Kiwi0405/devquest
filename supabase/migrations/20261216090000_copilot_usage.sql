-- DevQuest Copilot: append-only usage ledger + atomic rate limiting.
-- Applied to the dedicated `devquest` project only (ref feczpxsemaaborpfgrhl). Never the Grolify CRM project.

create table public.copilot_usage (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  mode text not null check (mode in ('explain', 'debug', 'review', 'hint', 'chat')),
  context_kind text not null check (context_kind in ('mission', 'boss', 'arena')),
  context_id text check (char_length(context_id) <= 80),
  provider text not null check (char_length(provider) <= 40),
  model text not null check (char_length(model) <= 80),
  status text not null default 'pending' check (status in ('pending', 'ok', 'error')),
  input_chars integer not null default 0 check (input_chars >= 0),
  output_chars integer not null default 0 check (output_chars >= 0)
);

create index copilot_usage_user_time on public.copilot_usage (user_id, created_at desc);
create index copilot_usage_time on public.copilot_usage (created_at desc);

alter table public.copilot_usage enable row level security;

-- learners may read their own usage (for "N of M requests left today"); nobody writes from the client
create policy "Users read their own Copilot usage"
  on public.copilot_usage for select to authenticated
  using ((select auth.uid()) = user_id);

revoke insert, update, delete, truncate on public.copilot_usage from anon, authenticated;

-- Reserves one Copilot request if the user and the whole app are under their limits. Serialised per user with an
-- advisory lock so parallel requests can't both slip under the limit. Called only by the edge function (service role).
create function public.copilot_reserve(
  p_user uuid, p_mode text, p_context_kind text, p_context_id text, p_provider text, p_model text, p_input_chars integer,
  p_daily_limit integer, p_minute_limit integer, p_global_daily_limit integer
) returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_today integer;
  v_minute integer;
  v_global integer;
  v_id bigint;
begin
  perform pg_advisory_xact_lock(hashtext('copilot:' || p_user::text));

  select count(*) into v_today from public.copilot_usage
    where user_id = p_user and created_at > now() - interval '24 hours' and status <> 'error';
  if v_today >= p_daily_limit then
    return jsonb_build_object('allowed', false, 'reason', 'daily', 'used', v_today, 'limit', p_daily_limit);
  end if;

  select count(*) into v_minute from public.copilot_usage
    where user_id = p_user and created_at > now() - interval '1 minute';
  if v_minute >= p_minute_limit then
    return jsonb_build_object('allowed', false, 'reason', 'burst', 'used', v_today, 'limit', p_daily_limit);
  end if;

  select count(*) into v_global from public.copilot_usage
    where created_at > now() - interval '24 hours' and status <> 'error';
  if v_global >= p_global_daily_limit then
    return jsonb_build_object('allowed', false, 'reason', 'global', 'used', v_today, 'limit', p_daily_limit);
  end if;

  insert into public.copilot_usage (user_id, mode, context_kind, context_id, provider, model, input_chars)
    values (p_user, p_mode, p_context_kind, p_context_id, p_provider, p_model, greatest(p_input_chars, 0))
    returning id into v_id;
  return jsonb_build_object('allowed', true, 'id', v_id, 'used', v_today + 1, 'limit', p_daily_limit);
end;
$$;

create function public.copilot_finish(p_id bigint, p_status text, p_output_chars integer) returns void
language sql
security definer
set search_path = ''
as $$
  update public.copilot_usage
    set status = p_status, output_chars = greatest(p_output_chars, 0)
    where id = p_id and status = 'pending' and p_status in ('ok', 'error');
$$;

revoke execute on function public.copilot_reserve(uuid, text, text, text, text, text, integer, integer, integer, integer) from public, anon, authenticated;
revoke execute on function public.copilot_finish(bigint, text, integer) from public, anon, authenticated;
grant execute on function public.copilot_reserve(uuid, text, text, text, text, text, integer, integer, integer, integer) to service_role;
grant execute on function public.copilot_finish(bigint, text, integer) to service_role;
