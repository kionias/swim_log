// 기본 관리자만 호출할 수 있는 관리자 계정 추가(POST)·삭제(DELETE) 함수.
// "Verify JWT"는 끄고 배포한다: 플랫폼 검사는 새 서명 키를 지원하지 않아, 아래에서 직접 확인한다.
import { createClient } from 'npm:@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': '*, authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, DELETE, OPTIONS',
};
const reply = (status: number, body: Record<string, unknown>) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });

const secretKeys = Deno.env.get('SUPABASE_SECRET_KEYS');
const secretKey =
  (secretKeys && JSON.parse(secretKeys).default) || Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const db = createClient(Deno.env.get('SUPABASE_URL')!, secretKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });

  try {
    const token = (req.headers.get('Authorization') ?? '').replace(/^Bearer /i, '');
    const { data: caller } = await db.auth.getUser(token);
    if (!caller?.user) return reply(401, { error: '다시 로그인해주세요.' });

    const { data: me, error: meError } = await db
      .from('admins')
      .select('is_default')
      .eq('user_id', caller.user.id)
      .maybeSingle();
    if (meError) throw meError;
    if (!me?.is_default) return reply(403, { error: '기본 관리자만 관리자를 추가하거나 삭제할 수 있습니다.' });

    const body = await req.json().catch(() => ({}));

    if (req.method === 'POST') {
      const email = String(body.email ?? '').trim().toLowerCase();
      const password = String(body.password ?? '');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return reply(400, { error: '이메일 형식을 확인해주세요.' });
      if (password.length < 8) return reply(400, { error: '비밀번호는 8자 이상이어야 합니다.' });

      const { data: created, error } = await db.auth.admin.createUser({ email, password, email_confirm: true });
      if (error) {
        // An existing account is never promoted: someone else may have signed up with that address.
        if (error.code === 'email_exists') return reply(409, { error: '이미 가입된 이메일입니다.' });
        if (error.code === 'weak_password') return reply(400, { error: '더 안전한 비밀번호를 사용해주세요.' });
        throw error;
      }
      const { error: insertError } = await db.from('admins').insert({ user_id: created.user.id, email });
      if (insertError) {
        await db.auth.admin.deleteUser(created.user.id);
        throw insertError;
      }
      return reply(200, { ok: true });
    }

    if (req.method === 'DELETE') {
      const userId = String(body.user_id ?? '');
      const { data: target, error } = await db
        .from('admins')
        .select('is_default')
        .eq('user_id', userId)
        .maybeSingle();
      if (error) throw error;
      if (!target) return reply(404, { error: '관리자를 찾을 수 없습니다.' });
      if (target.is_default) return reply(403, { error: '기본 관리자는 삭제할 수 없습니다.' });

      // The admins row goes with the account (ON DELETE CASCADE), which ends write access at once.
      const { error: deleteError } = await db.auth.admin.deleteUser(userId);
      if (deleteError) throw deleteError;
      return reply(200, { ok: true });
    }

    return reply(405, { error: '지원하지 않는 요청입니다.' });
  } catch (err) {
    console.error(err);
    return reply(500, { error: '처리 중 오류가 발생했습니다.' });
  }
});
