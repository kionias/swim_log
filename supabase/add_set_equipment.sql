-- 세트별 오리발·스노클 사용 여부. 기존 세트는 모두 '사용 안 함'(false)이 된다.
-- 새 버전을 배포하기 전에 Supabase SQL Editor에서 한 번 실행한다. 여러 번 실행해도 안전하다.
ALTER TABLE public.workout_sets
  ADD COLUMN IF NOT EXISTS uses_fins BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS uses_snorkel BOOLEAN NOT NULL DEFAULT false;

NOTIFY pgrst, 'reload schema';
