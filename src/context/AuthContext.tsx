import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';

interface AuthContextType {
  isAdmin: boolean;
  userEmail: string | null;
  login: (email: string, password: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  isAdmin: false,
  userEmail: null,
  login: async () => ({ success: false }),
  logout: async () => {},
});

/** Any visitor can hold a Supabase account, so admin rights come from the admins table. RLS enforces the same rule. */
const isInAdminList = async (userId: string): Promise<boolean> => {
  const { data, error } = await supabase!.from('admins').select('user_id').eq('user_id', userId).maybeSingle();
  if (error?.code === 'PGRST205') return true; // add_admins.sql has not been run yet: keep the old behavior
  if (error) throw error;
  return Boolean(data);
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [isAdmin, setIsAdmin] = useState<boolean>(() => {
    return localStorage.getItem('swim_log_is_admin') === 'true';
  });
  const [userEmail, setUserEmail] = useState<string | null>(() => {
    return localStorage.getItem('swim_log_admin_email') || null;
  });

  const applyAdmin = (email: string | null) => {
    setIsAdmin(email !== null);
    setUserEmail(email);
    if (email !== null) {
      localStorage.setItem('swim_log_is_admin', 'true');
      localStorage.setItem('swim_log_admin_email', email);
    } else {
      localStorage.removeItem('swim_log_is_admin');
      localStorage.removeItem('swim_log_admin_email');
    }
  };

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      const user = session?.user;
      if (!user) {
        applyAdmin(null);
        return;
      }
      // Deferred: Supabase calls made inside this callback would deadlock
      setTimeout(() => {
        isInAdminList(user.id)
          .then((ok) => applyAdmin(ok ? user.email || '' : null))
          .catch(console.error); // offline: keep the last known state
      }, 0);
    });
    return () => subscription.unsubscribe();
  }, []);

  const login = async (email: string, password: string): Promise<{ success: boolean; error?: string }> => {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });
      if (error) {
        return {
          success: false,
          error: error.message === 'Invalid login credentials'
            ? '이메일 또는 비밀번호가 일치하지 않습니다.'
            : error.message,
        };
      }
      try {
        if (!(await isInAdminList(data.user.id))) {
          await supabase.auth.signOut();
          return { success: false, error: '관리자 권한이 없는 계정입니다.' };
        }
      } catch (err) {
        console.error(err);
        return { success: false, error: '관리자 권한을 확인하지 못했습니다. 잠시 후 다시 시도해주세요.' };
      }
      applyAdmin(data.user.email || email);
      return { success: true };
    }

    // Demo/Local Mode fallback for admin (demo login)
    if (password === 'admin1234' || (email === 'admin@swimlog.com' && password === 'admin1234')) {
      applyAdmin(email);
      return { success: true };
    }

    return { success: false, error: '이메일 또는 비밀번호가 일치하지 않습니다. (로컬 데모: admin@swimlog.com / admin1234)' };
  };

  const logout = async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    applyAdmin(null);
  };

  return (
    <AuthContext.Provider value={{ isAdmin, userEmail, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);

