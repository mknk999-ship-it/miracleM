-- ============================================================================
-- patch-13-fasting.sql
--
-- 홈 화면에 "8시 이후 금식" 버튼을 추가합니다. 하루에 한 번만 누를 수 있고,
-- 누르면 홈 달력의 별 집계에 반영됩니다. 대신 일기 작성은 더 이상 별
-- 집계에 포함되지 않습니다 (일기 기능 자체는 그대로 유지됩니다).
--
-- Supabase SQL Editor에 이 파일 전체를 붙여넣고 실행하세요
-- (CREATE TABLE IF NOT EXISTS / CREATE OR REPLACE 방식이라 여러 번 실행해도 안전합니다).
-- ============================================================================

create table if not exists daily_fasting_marks (
  mark_date   date not null,
  user_name   text not null default '세훈',
  created_at  timestamptz not null default now(),
  primary key (mark_date, user_name)
);

create index if not exists idx_daily_fasting_marks_date on daily_fasting_marks (mark_date);

alter table daily_fasting_marks enable row level security;
revoke all on daily_fasting_marks from anon, authenticated;

-- 홈 달력 월별 집계에 fasting_dates/fasting_count 추가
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
  v_exercise_dates jsonb;
  v_scripture_dates jsonb;
  v_fasting_dates jsonb;
begin
  perform daily_verify_pin(p_pin);

  select coalesce(jsonb_agg(dt order by dt), '[]'::jsonb) into v_diary_dates
  from (select distinct entry_date as dt from daily_diary
        where entry_date >= v_start and entry_date < v_end) s;

  select coalesce(jsonb_agg(dt order by dt), '[]'::jsonb) into v_exercise_dates
  from (select distinct log_date as dt from daily_exercise_logs
        where log_date >= v_start and log_date < v_end) s;

  select coalesce(jsonb_agg(dt order by dt), '[]'::jsonb) into v_scripture_dates
  from (select distinct mark_date as dt from daily_scripture_marks
        where mark_date >= v_start and mark_date < v_end) s;

  select coalesce(jsonb_agg(dt order by dt), '[]'::jsonb) into v_fasting_dates
  from (select distinct mark_date as dt from daily_fasting_marks
        where mark_date >= v_start and mark_date < v_end) s;

  return jsonb_build_object(
    'diary_dates', v_diary_dates,
    'exercise_dates', v_exercise_dates,
    'scripture_dates', v_scripture_dates,
    'fasting_dates', v_fasting_dates,
    'diary_count', jsonb_array_length(v_diary_dates),
    'exercise_count', jsonb_array_length(v_exercise_dates),
    'scripture_count', jsonb_array_length(v_scripture_dates),
    'fasting_count', jsonb_array_length(v_fasting_dates)
  );
end;
$$;

-- 금식 X 토글 (홈 화면 버튼 전용)
create or replace function daily_toggle_fasting(p_pin text, p_date date default current_date)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_exists boolean;
begin
  perform daily_verify_pin(p_pin);

  select exists(select 1 from daily_fasting_marks where mark_date = p_date and user_name = '세훈')
  into v_exists;

  if v_exists then
    delete from daily_fasting_marks where mark_date = p_date and user_name = '세훈';
    return false;
  else
    insert into daily_fasting_marks (mark_date, user_name) values (p_date, '세훈');
    return true;
  end if;
end;
$$;

grant execute on function daily_get_calendar_month(text, int, int) to anon;
grant execute on function daily_toggle_fasting(text, date) to anon;

-- ============================================================================
-- 끝.
-- ============================================================================
