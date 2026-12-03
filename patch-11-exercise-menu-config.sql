-- ============================================================================
-- patch-11-exercise-menu-config.sql
--
-- 운동 메뉴 화면에서 카드 이름을 수정하고 순서를 바꿀 수 있는 기능을 위한
-- RPC 함수 2개를 추가합니다. 카드 순서/이름은 daily_settings 테이블에
-- 'exercise_menu_config' 키로 JSON 문자열(jsonb)로 저장됩니다.
--
-- Supabase SQL Editor에 이 파일 전체를 붙여넣고 실행하세요
-- (CREATE OR REPLACE 방식이라 여러 번 실행해도 안전합니다).
-- ============================================================================

create or replace function daily_get_exercise_menu_config(p_pin text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_value text;
begin
  perform daily_verify_pin(p_pin);
  select value into v_value from daily_settings where key = 'exercise_menu_config';
  if v_value is null then
    return null;
  end if;
  return v_value::jsonb;
end;
$$;

create or replace function daily_set_exercise_menu_config(p_pin text, p_config jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  perform daily_verify_pin(p_pin);
  insert into daily_settings (key, value)
  values ('exercise_menu_config', p_config::text)
  on conflict (key) do update set value = excluded.value, updated_at = now();
end;
$$;

grant execute on function daily_get_exercise_menu_config(text) to anon;
grant execute on function daily_set_exercise_menu_config(text, jsonb) to anon;

-- ============================================================================
-- 끝.
-- ============================================================================
