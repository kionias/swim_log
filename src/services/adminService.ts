import { FunctionsHttpError } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';
import { Admin } from '../types/database';

const client = () => {
  if (!supabase) throw new Error('데모 모드에서는 사용할 수 없습니다.');
  return supabase;
};

const callManageAdmins = async (method: 'POST' | 'DELETE', body: Record<string, string>) => {
  const { error } = await client().functions.invoke('manage-admins', { method, body });
  if (!error) return;
  if (error instanceof FunctionsHttpError) {
    const reply = await error.context.json().catch(() => null);
    if (reply?.error) throw new Error(reply.error);
  }
  throw new Error('서버 함수(manage-admins)에 연결하지 못했습니다. 배포되어 있는지 확인해주세요.');
};

export const adminService = {
  async getAdmins(): Promise<Admin[]> {
    const { data, error } = await client()
      .from('admins')
      .select('user_id, email, is_default, created_at')
      .order('created_at');
    if (error) throw error;
    return data;
  },

  addAdmin: (email: string, password: string) => callManageAdmins('POST', { email, password }),

  removeAdmin: (userId: string) => callManageAdmins('DELETE', { user_id: userId }),

  async changeMyPassword(password: string): Promise<void> {
    const { error } = await client().auth.updateUser({ password });
    if (error) throw error;
  },
};
