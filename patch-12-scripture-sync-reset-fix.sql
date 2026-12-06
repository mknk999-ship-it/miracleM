-- ============================================================================
-- patch-12-scripture-sync-reset-fix.sql
--
-- 미스바의 말씀 카운팅(total)은 "이번 주 마감하고 초기화"를 누르면 다시 0으로
-- 리셋되는 주간 카운터다. 그런데 기존 daily_sync_scripture_from_mizpah()는
-- "지난 확인 시점보다 total이 늘었는지"만 비교했기 때문에, 리셋이 일어나면
-- (total이 줄어들면) 그 직후의 새 읽음이 "늘지 않음"으로 오판되어 영구히
-- 묻히는 문제가 있었다 (예: 12/3, 12/6에 실제로 읽었는데도 표시가 안 된 사례).
--
-- 이 패치는 total이 지난 확인 시점보다 줄어든 경우(=리셋으로 판단) 비교
-- 기준선을 0으로 재설정해서, 리셋 이후 새로 읽은 분량을 정상적으로
-- 증가로 인식하도록 고친다.
--
-- Supabase SQL Editor에 이 파일 전체를 붙여넣고 실행하세요
-- (CREATE OR REPLACE 방식이라 여러 번 실행해도 안전합니다).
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
  v_effective_last_total numeric;
  v_marked boolean := false;
  v_mark_date date;
begin
  perform daily_verify_pin(p_pin);

  select total, updated_at into v_current_total, v_current_updated
    from mizpah_readers where name = '이명세훈';
  v_current_total := coalesce(v_current_total, 0);

  select value::numeric into v_last_total from daily_settings where key = 'mizpah_scripture_last_total';
  v_last_total := coalesce(v_last_total, 0);

  select value::timestamptz into v_last_updated from daily_settings where key = 'mizpah_scripture_last_updated_at';

  if v_current_total < v_last_total then
    v_effective_last_total := 0;
  else
    v_effective_last_total := v_last_total;
  end if;

  if v_current_total > v_effective_last_total
     and v_current_updated is not null
     and (v_last_updated is null or v_current_updated > v_last_updated) then
    v_mark_date := (v_current_updated at time zone 'Asia/Seoul')::date;
    insert into daily_scripture_marks (mark_date, user_name) values (v_mark_date, '세훈')
    on conflict (mark_date, user_name) do nothing;
    v_marked := true;
  elsif v_current_total > v_effective_last_total then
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
