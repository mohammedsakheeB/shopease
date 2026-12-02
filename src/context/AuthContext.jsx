import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { fetchRemoteSlice, pushRemoteSlice, subscribeToSlice } from '../lib/syncClient';

const AUTH_STORAGE_KEY = 'sarkar_auth_user';
const CUSTOMERS_STORAGE_KEY = 'sarkar_customers_v1';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [customers, setCustomers] = useState(() => {
    try {
      const raw = localStorage.getItem(CUSTOMERS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // Ignore
    }
    return [];
  });
  const [loading, setLoading] = useState(true);

  const upsertCustomerRecord = (cust) => {
    if (!cust || cust.isGuest) return;
    setCustomers((prev) => {
      const idx = prev.findIndex(
        (c) => c.id === cust.id || (cust.email && c.email === cust.email)
      );
      let next;
      if (idx >= 0) {
        next = prev.map((c, i) =>
          i === idx ? { ...c, ...cust, updatedAt: new Date().toISOString() } : c
        );
      } else {
        next = [
          {
            id: cust.id,
            name: cust.name || 'Sarkar Customer',
            email: cust.email || '',
            phone: cust.phone || '',
            addresses: cust.addresses || [],
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
          ...prev,
        ];
      }
      pushRemoteSlice('customers', next, CUSTOMERS_STORAGE_KEY);
      return next;
    });
  };

  useEffect(() => {
    let mounted = true;
    fetchRemoteSlice('customers').then((res) => {
      if (!mounted || !res.ok) return;
      if (Array.isArray(res.value)) {
        setCustomers(res.value);
      } else {
        pushRemoteSlice('customers', customers, null);
      }
    });
    const unsub = subscribeToSlice('customers', (val) => {
      if (mounted && Array.isArray(val)) setCustomers(val);
    });
    return () => {
      mounted = false;
      unsub();
    };
  }, []);

  useEffect(() => {
    let mounted = true;

    async function loadSession() {
      try {
        if (isSupabaseConfigured && supabase) {
          const { data } = await supabase.auth.getSession();
          if (mounted && data?.session?.user) {
            const u = data.session.user;
            const mapped = {
              id: u.id,
              email: u.email,
              name: u.user_metadata?.full_name || 'Sarkar Customer',
              phone: u.user_metadata?.phone || '',
              isGuest: false,
            };
            setUser(mapped);
          }
        } else {
          const saved = localStorage.getItem(AUTH_STORAGE_KEY);
          if (mounted && saved) {
            setUser(JSON.parse(saved));
          } else if (mounted) {
            const guest = {
              id: 'guest-user',
              name: 'Guest Shopper',
              email: 'guest@sarkarsupermarket.in',
              phone: '',
              isGuest: true,
            };
            setUser(guest);
            localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(guest));
          }
        }
      } catch {
        if (mounted) {
          setUser({
            id: 'guest-user',
            name: 'Guest Shopper',
            email: 'guest@sarkarsupermarket.in',
            phone: '',
            isGuest: true,
          });
        }
      } finally {
        if (mounted) setLoading(false);
      }
    }

    loadSession();

    let sub = null;
    if (isSupabaseConfigured && supabase) {
      const { data } = supabase.auth.onAuthStateChange((_event, session) => {
        if (!mounted) return;
        if (session?.user) {
          setUser({
            id: session.user.id,
            email: session.user.email,
            name: session.user.user_metadata?.full_name || 'Sarkar Customer',
            phone: session.user.user_metadata?.phone || '',
            isGuest: false,
          });
        } else {
          setUser(null);
        }
      });
      sub = data?.subscription;
    }

    return () => {
      mounted = false;
      if (sub) sub.unsubscribe();
    };
  }, []);

  const signIn = async ({ email, password }) => {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      return data.user;
    }
    const localUser = {
      id: `user-${email.trim().toLowerCase()}`,
      email: email.trim().toLowerCase(),
      name: email.split('@')[0] || 'Sarkar Customer',
      phone: '',
      isGuest: false,
    };
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(localUser));
    setUser(localUser);
    upsertCustomerRecord(localUser);
    return localUser;
  };

  const signUp = async ({ name, phone, email, password }) => {
    if (isSupabaseConfigured && supabase) {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: name, phone },
        },
      });
      if (error) throw error;
      return data.user;
    }
    const localUser = {
      id: `user-${Date.now()}`,
      email: email.trim().toLowerCase(),
      name: name.trim(),
      phone: phone.trim(),
      isGuest: false,
    };
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(localUser));
    setUser(localUser);
    upsertCustomerRecord(localUser);
    return localUser;
  };

  const continueAsGuest = async () => {
    const guest = {
      id: 'guest-user',
      name: 'Guest Shopper',
      email: 'guest@sarkarsupermarket.in',
      phone: '',
      isGuest: true,
    };
    localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(guest));
    setUser(guest);
    return guest;
  };

  const signOut = async () => {
    if (isSupabaseConfigured && supabase) {
      await supabase.auth.signOut();
    }
    localStorage.removeItem(AUTH_STORAGE_KEY);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        customers,
        upsertCustomerRecord,
        loading,
        isAuthenticated: Boolean(user),
        signIn,
        signUp,
        continueAsGuest,
        signOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
