-- 관리자 명단. 이 명단에 있는 계정만 데이터를 추가·수정·삭제할 수 있다.
-- (이전에는 회원가입한 사람이면 누구나 쓸 수 있었다.)
-- Supabase SQL Editor에서 한 번 실행한다. 여러 번 실행해도 안전하다.

CREATE TABLE IF NOT EXISTS public.admins (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  is_default BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 기본 관리자는 한 명뿐이다.
CREATE UNIQUE INDEX IF NOT EXISTS admins_single_default ON public.admins (is_default) WHERE is_default;

-- 가장 먼저 만들어진 계정을 기본 관리자로 등록한다. 맨 아래 결과에서 본인 계정인지 꼭 확인한다.
INSERT INTO public.admins (user_id, email, is_default)
SELECT id, email, true FROM auth.users
WHERE NOT EXISTS (SELECT 1 FROM public.admins)
ORDER BY created_at
LIMIT 1;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (SELECT 1 FROM public.admins WHERE user_id = (SELECT auth.uid()));
$$;

-- 명단은 관리자만 볼 수 있고, 변경은 서버 함수(manage-admins)만 할 수 있다.
ALTER TABLE public.admins ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.admins FROM anon, authenticated;
GRANT SELECT ON public.admins TO authenticated;
GRANT ALL ON public.admins TO service_role;
DROP POLICY IF EXISTS "admins can read admins" ON public.admins;
CREATE POLICY "admins can read admins"
ON public.admins FOR SELECT TO authenticated
USING (public.is_admin());

-- RESTRICTIVE 정책은 기존 정책과 AND로 묶이므로, 기존 정책이 무엇이든 관리자가 아니면 쓸 수 없다.
DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['pools', 'classes', 'workouts', 'workout_sets', 'calendar_notes'] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('DROP POLICY IF EXISTS "only admins insert" ON public.%I', t);
    EXECUTE format('DROP POLICY IF EXISTS "only admins update" ON public.%I', t);
    EXECUTE format('DROP POLICY IF EXISTS "only admins delete" ON public.%I', t);
    EXECUTE format('CREATE POLICY "only admins insert" ON public.%I AS RESTRICTIVE FOR INSERT TO public WITH CHECK ((SELECT public.is_admin()))', t);
    EXECUTE format('CREATE POLICY "only admins update" ON public.%I AS RESTRICTIVE FOR UPDATE TO public USING ((SELECT public.is_admin()))', t);
    EXECUTE format('CREATE POLICY "only admins delete" ON public.%I AS RESTRICTIVE FOR DELETE TO public USING ((SELECT public.is_admin()))', t);
  END LOOP;
END;
$$;

-- 공유 이미지 저장소도 관리자만 올리고 바꿀 수 있다.
DROP POLICY IF EXISTS "only admins insert og-images" ON storage.objects;
CREATE POLICY "only admins insert og-images"
ON storage.objects AS RESTRICTIVE FOR INSERT TO public
WITH CHECK (bucket_id <> 'og-images' OR (SELECT public.is_admin()));

DROP POLICY IF EXISTS "only admins update og-images" ON storage.objects;
CREATE POLICY "only admins update og-images"
ON storage.objects AS RESTRICTIVE FOR UPDATE TO public
USING (bucket_id <> 'og-images' OR (SELECT public.is_admin()));

NOTIFY pgrst, 'reload schema';

-- 결과 확인: 본인 계정이 '기본 관리자'여야 한다. 모르는 계정이 있으면 Authentication > Users에서 삭제한다.
SELECT u.email, u.created_at, u.last_sign_in_at,
  CASE WHEN a.is_default THEN '기본 관리자' WHEN a.user_id IS NOT NULL THEN '관리자' ELSE '권한 없음' END AS role
FROM auth.users u
LEFT JOIN public.admins a ON a.user_id = u.id
ORDER BY u.created_at;
