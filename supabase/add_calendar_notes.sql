-- 관리자가 등록하는 휴일·메모 (수영장 공사, 임시 휴무 등). 달력에 표시된다.
-- 새 버전을 배포하기 전에 Supabase SQL Editor에서 한 번 실행한다. 여러 번 실행해도 안전하다.
CREATE TABLE IF NOT EXISTS public.calendar_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  is_holiday BOOLEAN NOT NULL DEFAULT true,
  note TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (end_date >= start_date)
);

ALTER TABLE public.calendar_notes ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.calendar_notes TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.calendar_notes TO authenticated;

DROP POLICY IF EXISTS "anyone can read calendar notes" ON public.calendar_notes;
CREATE POLICY "anyone can read calendar notes"
ON public.calendar_notes FOR SELECT TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "authenticated can manage calendar notes" ON public.calendar_notes;
CREATE POLICY "authenticated can manage calendar notes"
ON public.calendar_notes FOR ALL TO authenticated
USING (true)
WITH CHECK (true);

NOTIFY pgrst, 'reload schema';
