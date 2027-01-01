-- ============================================================================
-- patch-14-multi-user.sql
--
-- 아내와 함께 쓸 수 있도록 말씀/운동/금식 기록을 1인당 별도로 관리합니다.
-- 남편은 기존과 동일하게 user_name = '세훈', 아내는 새로 user_name = '민정'을 씁니다.
--
--   1. daily_get_calendar_month: husband/wife 두 사람 몫을 각각 반환하도록 변경
--   2. daily_toggle_scripture / daily_toggle_fasting: p_user_name 파라미터 추가
--   3. daily_sync_scripture_from_mizpah: p_mizpah_name / p_user_name 파라미터 추가
--      (남편은 '이명세훈'→'세훈', 아내는 '김민정'→'민정' 으로 각각 호출)
--   4. daily_save_exercise: p_user_name 파라미터 추가 (운동 메뉴에서 선택한 사람으로 기록)
--   5. daily_list_exercise_logs_by_date / _month: 반환 값에 user_name 추가
--      (운동달력에서 남편/아내 기록을 나눠서 보여주기 위함)
--
-- Supabase SQL Editor에 이 파일 전체를 붙여넣고 실행하세요.
-- 기존 함수와 파라미터 개수가 달라지는 함수는 먼저 DROP 후 재생성합니다.
-- ============================================================================

-- 1. 홈 달력: 1인당 말씀/운동/금식 날짜·개수를 husband/wife 로 나눠서 반환
create or replace function daily_get_calendar_month(p_pin text, p_year int, p_month int)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_start date := make_date(p_year, p_month, 1);
  v_end   date := (make_date(p_year, p_month, 1) + interval '1 month')::date;
  v_diary_dates jsonb;

  v_h_exercise jsonb; v_h_scripture jsonb; v_h_fasting jsonb;
  v_w_exercise jsonb; v_w_scripture jsonb; v_w_fasting jsonb;
begin
  perform daily_verify_pin(p_pin);

  select coalesce(jsonb_agg(dt order by dt), '[]'::jsonb) into v_diary_dates
  from (select distinct entry_date as dt from daily_diary
        where entry_date >= v_start and entry_date < v_end) s;

  select coalesce(jsonb_agg(dt order by dt), '[]'::jsonb) into v_h_exercise
  from (select distinct log_date as dt from daily_exercise_logs
        where log_date >= v_start and log_date < v_end and user_name = '세훈') s;
  select coalesce(jsonb_agg(dt order by dt), '[]'::jsonb) into v_h_scripture
  from (select distinct mark_date as dt from daily_scripture_marks
        where mark_date >= v_start and mark_date < v_end and user_name = '세훈') s;
  select coalesce(jsonb_agg(dt order by dt), '[]'::jsonb) into v_h_fasting
  from (select distinct mark_date as dt from daily_fasting_marks
        where mark_date >= v_start and mark_date < v_end and user_name = '세훈') s;

  select coalesce(jsonb_agg(dt order by dt), '[]'::jsonb) into v_w_exercise
  from (select distinct log_date as dt from daily_exercise_logs
        where log_date >= v_start and log_date < v_end and user_name = '민정') s;
  select coalesce(jsonb_agg(dt order by dt), '[]'::jsonb) into v_w_scripture
  from (select distinct mark_date as dt from daily_scripture_marks
        where mark_date >= v_start and mark_date < v_end and user_name = '민정') s;
  select coalesce(jsonb_agg(dt order by dt), '[]'::jsonb) into v_w_fasting
  from (select distinct mark_date as dt from daily_fasting_marks
        where mark_date >= v_start and mark_date < v_end and user_name = '민정') s;

  return jsonb_build_object(
    'diary_dates', v_diary_dates,
    'diary_count', jsonb_array_length(v_diary_dates),
    'husband', jsonb_build_object(
      'exercise_dates', v_h_exercise,
      'scripture_dates', v_h_scripture,
      'fasting_dates', v_h_fasting,
      'exercise_count', jsonb_array_length(v_h_exercise),
      'scripture_count', jsonb_array_length(v_h_scripture),
      'fasting_count', jsonb_array_length(v_h_fasting)
    ),
    'wife', jsonb_build_object(
      'exercise_dates', v_w_exercise,
      'scripture_dates', v_w_scripture,
      'fasting_dates', v_w_fasting,
      'exercise_count', jsonb_array_length(v_w_exercise),
      'scripture_count', jsonb_array_length(v_w_scripture),
      'fasting_count', jsonb_array_length(v_w_fasting)
    )
  );
end;
$$;

-- 2. 말씀/금식 토글에 p_user_name 추가 ('세훈' 기본값, 아내는 '민정')
drop function if exists daily_toggle_scripture(text, date);

create or replace function daily_toggle_scripture(p_pin text, p_date date, p_user_name text default '세훈')
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_exists boolean;
  v_user text := coalesce(p_user_name, '세훈');
begin
  perform daily_verify_pin(p_pin);

  select exists(select 1 from daily_scripture_marks where mark_date = p_date and user_name = v_user)
  into v_exists;

  if v_exists then
    delete from daily_scripture_marks where mark_date = p_date and user_name = v_user;
    return false;
  else
    insert into daily_scripture_marks (mark_date, user_name) values (p_date, v_user);
    return true;
  end if;
end;
$$;

drop function if exists daily_toggle_fasting(text, date);

create or replace function daily_toggle_fasting(p_pin text, p_date date default current_date, p_user_name text default '세훈')
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_exists boolean;
  v_user text := coalesce(p_user_name, '세훈');
begin
  perform daily_verify_pin(p_pin);

  select exists(select 1 from daily_fasting_marks where mark_date = p_date and user_name = v_user)
  into v_exists;

  if v_exists then
    delete from daily_fasting_marks where mark_date = p_date and user_name = v_user;
    return false;
  else
    insert into daily_fasting_marks (mark_date, user_name) values (p_date, v_user);
    return true;
  end if;
end;
$$;

-- 3. 미스바 연동: p_mizpah_name(미스바 리더 이름) / p_user_name(미라클M 사용자) 추가
--    남편은 기존 그대로(이명세훈/세훈) 호출되고, 아내는 홈 화면에서
--    p_mizpah_name='김민정', p_user_name='민정' 으로 별도 호출합니다.
--    (마지막 확인 총량은 사용자별로 구분된 daily_settings 키에 저장되어
--     두 사람의 동기화 상태가 서로 섞이지 않습니다.)
drop function if exists daily_sync_scripture_from_mizpah(text, date);

create or replace function daily_sync_scripture_from_mizpah(
  p_pin text,
  p_date date default current_date,
  p_mizpah_name text default '이명세훈',
  p_user_name text default '세훈'
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_current_total numeric;
  v_current_updated timestamptz;
  v_last_total numeric;
  v_last_updated timestamptz;
  v_effective_last_total numeric;
  v_marked boolean := false;
  v_mark_date date;
  v_key_total text := case when p_user_name = '세훈' then 'mizpah_scripture_last_total'
                            else 'mizpah_scripture_last_total_' || p_user_name end;
  v_key_updated text := case when p_user_name = '세훈' then 'mizpah_scripture_last_updated_at'
                              else 'mizpah_scripture_last_updated_at_' || p_user_name end;
begin
  perform daily_verify_pin(p_pin);

  select total, updated_at into v_current_total, v_current_updated
    from mizpah_readers where name = p_mizpah_name;
  v_current_total := coalesce(v_current_total, 0);

  select value::numeric into v_last_total from daily_settings where key = v_key_total;
  v_last_total := coalesce(v_last_total, 0);

  select value::timestamptz into v_last_updated from daily_settings where key = v_key_updated;

  if v_current_total < v_last_total then
    v_effective_last_total := 0;
  else
    v_effective_last_total := v_last_total;
  end if;

  if v_current_total > v_effective_last_total
     and v_current_updated is not null
     and (v_last_updated is null or v_current_updated > v_last_updated) then
    v_mark_date := (v_current_updated at time zone 'Asia/Seoul')::date;
    insert into daily_scripture_marks (mark_date, user_name) values (v_mark_date, p_user_name)
    on conflict (mark_date, user_name) do nothing;
    v_marked := true;
  elsif v_current_total > v_effective_last_total then
    v_mark_date := p_date;
    insert into daily_scripture_marks (mark_date, user_name) values (v_mark_date, p_user_name)
    on conflict (mark_date, user_name) do nothing;
    v_marked := true;
  end if;

  insert into daily_settings (key, value)
  values (v_key_total, v_current_total::text)
  on conflict (key) do update set value = excluded.value, updated_at = now();

  if v_current_updated is not null then
    insert into daily_settings (key, value)
    values (v_key_updated, v_current_updated::text)
    on conflict (key) do update set value = excluded.value, updated_at = now();
  end if;

  return jsonb_build_object(
    'marked', v_marked,
    'marked_date', v_mark_date,
    'current_total', v_current_total,
    'previous_total', v_last_total
  );
end;
$$;

-- 4. 운동 기록 저장에 p_user_name 추가 (운동 메뉴의 "당신은 누구입니까?" 선택 결과로 기록)
drop function if exists daily_save_exercise(text, date, int, numeric, jsonb, text, numeric);

create or replace function daily_save_exercise(
  p_pin text,
  p_date date,
  p_total_sets int,
  p_total_seconds numeric,
  p_laps jsonb default '[]'::jsonb,
  p_exercise_type text default 'crossfit',
  p_distance_km numeric default null,
  p_user_name text default '세훈'
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_id bigint;
  v_rank int;
  v_total_in_group int;
begin
  perform daily_verify_pin(p_pin);

  insert into daily_exercise_logs (log_date, total_sets, total_seconds, laps, user_name, exercise_type, distance_km)
  values (p_date, p_total_sets, p_total_seconds, coalesce(p_laps, '[]'::jsonb), coalesce(p_user_name, '세훈'), coalesce(p_exercise_type, 'crossfit'), p_distance_km)
  returning id into v_id;

  select count(*) + 1 into v_rank
  from daily_exercise_logs
  where exercise_type = coalesce(p_exercise_type, 'crossfit')
    and total_sets = p_total_sets
    and total_seconds < p_total_seconds
    and id <> v_id;

  select count(*) into v_total_in_group
  from daily_exercise_logs
  where exercise_type = coalesce(p_exercise_type, 'crossfit')
    and total_sets = p_total_sets;

  return jsonb_build_object(
    'id', v_id,
    'rank', v_rank,
    'total_in_group', v_total_in_group,
    'is_best', v_rank = 1
  );
end;
$$;

-- 5. 운동달력에서 남편/아내 기록을 나눠 보여줄 수 있도록 user_name 포함해서 반환
create or replace function daily_list_exercise_logs_by_date(p_pin text, p_date date, p_exercise_type text default 'crossfit')
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_result jsonb;
begin
  perform daily_verify_pin(p_pin);

  select coalesce(jsonb_agg(t order by created_at desc), '[]'::jsonb) into v_result
  from (
    select id, log_date, total_sets, total_seconds, distance_km, laps, created_at, user_name
    from daily_exercise_logs
    where log_date = p_date
      and exercise_type = coalesce(p_exercise_type, 'crossfit')
  ) t;

  return v_result;
end;
$$;

create or replace function daily_list_exercise_logs_month(p_pin text, p_year int, p_month int, p_exercise_type text default 'crossfit')
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_start date := make_date(p_year, p_month, 1);
  v_end   date := (make_date(p_year, p_month, 1) + interval '1 month')::date;
  v_result jsonb;
begin
  perform daily_verify_pin(p_pin);

  select coalesce(jsonb_agg(t order by log_date asc, created_at asc), '[]'::jsonb) into v_result
  from (
    select id, log_date, total_sets, total_seconds, distance_km, created_at, user_name
    from daily_exercise_logs
    where log_date >= v_start and log_date < v_end
      and exercise_type = coalesce(p_exercise_type, 'crossfit')
  ) t;

  return v_result;
end;
$$;

grant execute on function daily_get_calendar_month(text, int, int) to anon;
grant execute on function daily_toggle_scripture(text, date, text) to anon;
grant execute on function daily_toggle_fasting(text, date, text) to anon;
grant execute on function daily_sync_scripture_from_mizpah(text, date, text, text) to anon;
grant execute on function daily_save_exercise(text, date, int, numeric, jsonb, text, numeric, text) to anon;
grant execute on function daily_list_exercise_logs_by_date(text, date, text) to anon;
grant execute on function daily_list_exercise_logs_month(text, int, int, text) to anon;

-- ============================================================================
-- 끝.
-- ============================================================================
