import React, { createContext, useContext, useEffect, useState } from 'react';
import { ADMIN_CREDENTIALS } from '../constants/adminConfig';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { fetchRemoteSlice, pushRemoteSlice, subscribeToSlice } from '../lib/syncClient';

const ADMIN_SESSION_KEY = 'sarkar_admin_session_v2';
const ADMIN_ACCOUNTS_KEY = 'sarkar_admin_accounts_v2';

const AdminAuthContext = createContext(null);

export function AdminAuthProvider({ children }) {
  const [accounts, setAccounts] = useState(() => {
    try {
      const raw = localStorage.getItem(ADMIN_ACCOUNTS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Ignore
    }
    return ADMIN_CREDENTIALS;
  });

  const [adminUser, setAdminUser] = useState(() => {
    try {
      const raw = localStorage.getItem(ADMIN_SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  });

  useEffect(() => {
    let mounted = true;
    fetchRemoteSlice('adminAccounts').then((res) => {
      if (!mounted || !res.ok) return;
      if (Array.isArray(res.value) && res.value.length > 0) {
        setAccounts(res.value);
      } else {
        pushRemoteSlice('adminAccounts', accounts, null);
      }
    });
    const unsub = subscribeToSlice('adminAccounts', (val) => {
      if (mounted && Array.isArray(val) && val.length > 0) setAccounts(val);
    });
    return () => {
      mounted = false;
      unsub();
    };
  }, []);

  const persistAccounts = (next) => {
    setAccounts(next);
    pushRemoteSlice('adminAccounts', next, ADMIN_ACCOUNTS_KEY);
  };

  const signInAdmin = async ({ loginId, password }) => {
    const cleanId = (loginId || '').trim().toLowerCase();
    const pass = (password || '').trim();

    if (!cleanId || !pass) {
      throw new Error('Please enter your Admin Login ID and Password.');
    }

    const matched = accounts.find(
      (acc) => acc.loginIds.some((id) => id.toLowerCase() === cleanId) && acc.password === pass
    );

    if (matched) {
      const session = {
        id: matched.id,
        loginId: cleanId,
        name: matched.name,
        role: matched.role,
        roleLabel: matched.roleLabel,
      };
      localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(session));
      setAdminUser(session);
      return session;
    }

    if (isSupabaseConfigured && supabase && cleanId.includes('@')) {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanId,
        password: pass,
      });
      if (!error && data?.user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('role, full_name')
          .eq('id', data.user.id)
          .single();
        if (profile && (profile.role === 'owner' || profile.role === 'staff')) {
          const session = {
            id: data.user.id,
            loginId: data.user.email,
            name: profile.full_name || 'Store Admin',
            role: profile.role,
            roleLabel: profile.role === 'owner' ? 'Store Owner' : 'Store Staff',
          };
          localStorage.setItem(ADMIN_SESSION_KEY, JSON.stringify(session));
          setAdminUser(session);
          return session;
        }
      }
    }

    throw new Error('Unauthorized credentials. Only authorized Sarkar Super Market admins can sign in.');
  };

  const signOutAdmin = () => {
    localStorage.removeItem(ADMIN_SESSION_KEY);
    setAdminUser(null);
  };

  const updateAdminPassword = (accountId, newPassword) => {
    if (!newPassword || newPassword.length < 6) {
      throw new Error('Password must be at least 6 characters.');
    }
    const next = accounts.map((a) => (a.id === accountId ? { ...a, password: newPassword } : a));
    persistAccounts(next);
  };

  const addStaffAccount = ({ name, email, password, role = 'staff' }) => {
    const cleanEmail = (email || '').trim().toLowerCase();
    if (!name.trim() || !cleanEmail || password.length < 6) {
      throw new Error('Enter name, email/ID, and password (min 6 characters).');
    }
    if (accounts.some((a) => a.loginIds.includes(cleanEmail))) {
      throw new Error('An admin account with this ID already exists.');
    }
    const acc = {
      id: `admin-${Date.now()}`,
      loginIds: [cleanEmail],
      password,
      name: name.trim(),
      role,
      roleLabel: role === 'owner' ? 'Store Owner' : 'Store Staff',
    };
    persistAccounts([...accounts, acc]);
    return acc;
  };

  const removeStaffAccount = (accountId) => {
    if (accountId === 'owner-1') {
      throw new Error('Primary owner account cannot be deleted.');
    }
    persistAccounts(accounts.filter((a) => a.id !== accountId));
  };

  return (
    <AdminAuthContext.Provider
      value={{
        adminUser,
        isAdmin: Boolean(adminUser),
        accounts,
        signInAdmin,
        signOutAdmin,
        updateAdminPassword,
        addStaffAccount,
        removeStaffAccount,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error('useAdminAuth must be used inside AdminAuthProvider');
  return ctx;
}
