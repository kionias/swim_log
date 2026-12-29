import React, { useEffect, useState } from 'react';
import { KeyRound, Loader2, Trash2, UserCog, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../context/AuthContext';
import { isSupabaseConfigured } from '../../lib/supabase';
import { adminService } from '../../services/adminService';
import { Admin } from '../../types/database';
import { useConfirmDelete } from '../ui/ConfirmDelete';

const INPUT =
  'w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-ocean-500';
const LABEL = 'mb-1 block text-sm font-bold text-slate-700';
const HEADING = 'flex items-center gap-2 text-sm font-bold text-slate-800';
const CARD = 'space-y-4 rounded-2xl border border-slate-200/80 bg-white p-5';
const BUTTON =
  'rounded-xl bg-ocean-600 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-ocean-700 disabled:opacity-50';

export const AdminsPanel: React.FC = () => {
  const { userEmail } = useAuth();
  const confirmDelete = useConfirmDelete();
  const [admins, setAdmins] = useState<Admin[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');

  const load = () =>
    adminService
      .getAdmins()
      .then((list) => {
        setAdmins(list);
        setStatus('ready');
      })
      .catch((err) => {
        console.error(err);
        setStatus('error');
      });

  useEffect(() => {
    if (isSupabaseConfigured) void load();
  }, []);

  const run = async (action: () => Promise<void>, success: string) => {
    setBusy(true);
    try {
      await action();
      toast.success(success);
      return true;
    } catch (err) {
      console.error(err);
      toast.error(err instanceof Error ? err.message : '처리 중 오류가 발생했습니다.');
      return false;
    } finally {
      setBusy(false);
    }
  };

  const handleAdd = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!(await run(() => adminService.addAdmin(email.trim(), password), '관리자를 추가했습니다.'))) return;
    setEmail('');
    setPassword('');
    await load();
  };

  const handleRemove = async (admin: Admin) => {
    const confirmed = await confirmDelete(
      '관리자를 삭제할까요?',
      `${admin.email} 계정이 삭제되어 더 이상 로그인할 수 없습니다. 등록한 운동 기록은 남습니다.`
    );
    if (!confirmed) return;
    if (await run(() => adminService.removeAdmin(admin.user_id), '관리자를 삭제했습니다.')) await load();
  };

  const handleChangePassword = async (event: React.FormEvent) => {
    event.preventDefault();
    if (await run(() => adminService.changeMyPassword(newPassword), '비밀번호를 변경했습니다.')) setNewPassword('');
  };

  if (!isSupabaseConfigured) {
    return <p className={`${CARD} text-center text-sm text-slate-500`}>데모 모드에서는 관리자를 관리할 수 없습니다.</p>;
  }

  const isDefaultAdmin = admins.some((a) => a.is_default && a.email === userEmail);

  return (
    <div className="space-y-5">
      <section className={CARD}>
        <h2 className={HEADING}>
          <UserCog className="h-4 w-4 text-ocean-600" />
          <span>관리자 목록</span>
        </h2>
        {status === 'loading' && <Loader2 className="mx-auto my-4 h-6 w-6 animate-spin text-ocean-600" />}
        {status === 'error' && (
          <p role="alert" className="py-4 text-center text-sm font-semibold text-rose-700">
            관리자 목록을 불러오지 못했습니다. DB에 admins 테이블이 있는지 확인해주세요.
          </p>
        )}
        <ul className="divide-y divide-slate-100">
          {admins.map((admin) => (
            <li key={admin.user_id} className="flex min-h-[52px] items-center justify-between gap-3 py-2">
              <span className="min-w-0 break-all text-sm font-bold text-slate-800">
                {admin.email}
                {admin.email === userEmail && <span className="font-medium text-slate-500"> (나)</span>}
              </span>
              {admin.is_default ? (
                <span className="shrink-0 rounded-lg bg-ocean-100 px-2 py-1 text-xs font-bold text-ocean-800">
                  기본 관리자
                </span>
              ) : (
                isDefaultAdmin && (
                  <button
                    type="button"
                    disabled={busy}
                    aria-label={`${admin.email} 삭제`}
                    onClick={() => handleRemove(admin)}
                    className="shrink-0 rounded-lg p-2 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                )
              )}
            </li>
          ))}
        </ul>
        {status === 'ready' && !isDefaultAdmin && (
          <p className="text-sm text-slate-500">관리자 추가와 삭제는 기본 관리자만 할 수 있습니다.</p>
        )}
      </section>

      {isDefaultAdmin && (
        <form onSubmit={handleAdd} className={CARD}>
          <h2 className={HEADING}>
            <UserPlus className="h-4 w-4 text-ocean-600" />
            <span>관리자 추가</span>
          </h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="new-admin-email" className={LABEL}>이메일 *</label>
              <input
                id="new-admin-email"
                type="email"
                required
                autoComplete="off"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={INPUT}
              />
            </div>
            <div>
              <label htmlFor="new-admin-password" className={LABEL}>초기 비밀번호 * (8자 이상)</label>
              <input
                id="new-admin-password"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={INPUT}
              />
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-500">새 관리자에게 전달하고, 로그인 후 바꾸도록 안내해주세요.</p>
            <button type="submit" disabled={busy} className={`${BUTTON} ml-auto`}>추가하기</button>
          </div>
        </form>
      )}

      <form onSubmit={handleChangePassword} className={CARD}>
        <h2 className={HEADING}>
          <KeyRound className="h-4 w-4 text-ocean-600" />
          <span>내 비밀번호 변경</span>
        </h2>
        <div className="flex flex-wrap items-end gap-3">
          <div className="min-w-[200px] flex-1">
            <label htmlFor="my-new-password" className={LABEL}>새 비밀번호 (8자 이상)</label>
            <input
              id="my-new-password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className={INPUT}
            />
          </div>
          <button type="submit" disabled={busy} className={BUTTON}>변경하기</button>
        </div>
      </form>
    </div>
  );
};
