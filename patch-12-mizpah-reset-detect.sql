-- ============================================================================
-- patch-12-mizpah-reset-detect.sql
--
-- 버그: 미스바(mizpah2608)는 매주 마감될 때 mizpah_readers.total을 0으로
-- 초기화한다. daily_sync_scripture_from_mizpah()는 "total이 지난 확인 시점보다
-- 늘었는지"만 보고 있었기 때문에, 마감 직후 total이 0으로 떨어졌다가 다시
-- 조금만 늘어도(예: 0 -> 5) 그 값이 마감 전 누적치(예: 350)보다는 작아서
-- "늘지 않았다"고 판단해 그날의 말씀 읽기가 영영 체크되지 않는 문제가 있었다.
--
-- 수정: current_total < last_total(=마감으로 숫자가 줄어든 경우)이면서
-- current_total > 0(이미 이번 주에 읽은 기록이 있음)인 경우도 "증가"로 간주해
-- 반영하도록 분기를 추가했다. updated_at 기준으로 실제 읽은 날짜에 표시되는
-- patch-10의 동작은 그대로 유지된다.
--
-- Supabase SQL Editor에 이 파일 전체를 붙여넣고 실행하세요
-- (CREATE OR REPLACE 방식이라 여러 번 실행해도 안전합니다).
--
-- ⚠️ 이번 주 마감 이후 이미 한 번 놓친 날짜(예: 오늘 읽었는데 안 찍힌 경우)가
-- 있다면, 아래 SQL도 함께 1회 실행해주세요. 이미 저장된 last_total이 현재
-- total과 같아져 있어서(이전 실패한 호출이 그 값을 그대로 덮어썼기 때문에)
-- 이 패치만으로는 "증가"가 다시 감지되지 않습니다. last_total을 0으로
-- 되돌려두면, 미라클M 홈 화면을 다음에 열 때 정상적으로 다시 비교되어
-- (현재 total > 0) 실제로 읽은 날짜(updated_at 기준)에 자동으로 표시됩니다.
--
--   update daily_settings set value = '0'
--     where key = 'mizpah_scripture_last_total';
--
-- ============================================================================

create or replace function daily_sync_scripture_from_mizpah(p_pin text, p_date date default current_date)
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
  v_marked boolean := false;
  v_mark_date date;
  v_should_mark boolean;
begin
  perform daily_verify_pin(p_pin);

  select total, updated_at into v_current_total, v_current_updated
    from mizpah_readers where name = '이명세훈';
  v_current_total := coalesce(v_current_total, 0);

  select value::numeric into v_last_total from daily_settings where key = 'mizpah_scripture_last_total';
  v_last_total := coalesce(v_last_total, 0);

  select value::timestamptz into v_last_updated from daily_settings where key = 'mizpah_scripture_last_updated_at';

  -- 미스바는 매주 마감될 때 total을 0으로 초기화한다. 이때는 current < last가
  -- 되어 "증가"로 감지되지 않는데, 이미 이번 주(초기화 이후)에 읽은 기록이
  -- 있다면(current_total > 0) 그것도 증가로 간주해 반영한다.
  v_should_mark := v_current_total > v_last_total
    or (v_current_total < v_last_total and v_current_total > 0);

  if v_should_mark
     and v_current_updated is not null
     and (v_last_updated is null or v_current_updated > v_last_updated) then
    v_mark_date := (v_current_updated at time zone 'Asia/Seoul')::date;
    insert into daily_scripture_marks (mark_date, user_name) values (v_mark_date, '세훈')
    on conflict (mark_date, user_name) do nothing;
    v_marked := true;
  elsif v_should_mark then
    -- updated_at을 알 수 없는 경우에 한해서만 앱을 연 날짜로 대체 표시한다.
    v_mark_date := p_date;
    insert into daily_scripture_marks (mark_date, user_name) values (v_mark_date, '세훈')
    on conflict (mark_date, user_name) do nothing;
    v_marked := true;
  end if;

  insert into daily_settings (key, value)
  values ('mizpah_scripture_last_total', v_current_total::text)
  on conflict (key) do update set value = excluded.value, updated_at = now();

  if v_current_updated is not null then
    insert into daily_settings (key, value)
    values ('mizpah_scripture_last_updated_at', v_current_updated::text)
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

grant execute on function daily_sync_scripture_from_mizpah(text, date) to anon;

-- ============================================================================
-- 끝.
-- ============================================================================
