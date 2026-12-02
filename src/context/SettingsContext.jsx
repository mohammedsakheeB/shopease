import React, { createContext, useContext, useEffect, useState } from 'react';
import { STORE_INFO } from '../constants/theme';
import { fetchRemoteSlice, pushRemoteSlice, subscribeToSlice } from '../lib/syncClient';

const SETTINGS_STORAGE_KEY = 'sarkar_store_settings_v1';

export const DEFAULT_SETTINGS = {
  storeName: STORE_INFO.name,
  tagline: STORE_INFO.tagline,
  notice: STORE_INFO.notice,
  logoUri: '/logo.png',
  phone: STORE_INFO.supportPhone,
  email: STORE_INFO.supportEmail,
  storeHours: STORE_INFO.storeHours,
  address: 'Station Road, Sector 4, Kolkata - 700091',
  deliveryFee: STORE_INFO.deliveryFee,
  freeDeliveryThreshold: STORE_INFO.freeDeliveryThreshold,
  minOrderAmount: 0,
  currencySymbol: '₹',
  currencyCode: 'INR',
  taxEnabled: false,
  taxRate: 5,
  taxInclusive: true,
  gstNumber: '',
  socialLinks: {
    instagram: '',
    facebook: '',
    whatsapp: '',
    website: '',
  },
};

const SettingsContext = createContext(null);

export function SettingsProvider({ children }) {
  const [settings, setSettings] = useState(() => {
    try {
      const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (raw) {
        return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
      }
    } catch {
      // Ignore
    }
    return DEFAULT_SETTINGS;
  });

  useEffect(() => {
    let mounted = true;
    fetchRemoteSlice('settings').then((res) => {
      if (!mounted || !res.ok) return;
      if (res.value && typeof res.value === 'object') {
        const merged = { ...DEFAULT_SETTINGS, ...res.value };
        setSettings(merged);
        try {
          localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(merged));
        } catch {
          // Ignore
        }
      } else {
        pushRemoteSlice('settings', settings, null);
      }
    });

    const unsub = subscribeToSlice('settings', (val) => {
      if (mounted && val && typeof val === 'object') {
        setSettings({ ...DEFAULT_SETTINGS, ...val });
      }
    });

    return () => {
      mounted = false;
      unsub();
    };
  }, []);

  useEffect(() => {
    if (settings.storeName) {
      document.title = `${settings.storeName} — ${settings.tagline || 'Packed Groceries'}`;
    }
  }, [settings.storeName, settings.tagline]);

  const updateSettings = (updates) => {
    const next = {
      ...settings,
      ...updates,
      socialLinks: {
        ...settings.socialLinks,
        ...(updates.socialLinks || {}),
      },
    };
    setSettings(next);
    pushRemoteSlice('settings', next, SETTINGS_STORAGE_KEY);
  };

  const resetSettings = () => {
    setSettings(DEFAULT_SETTINGS);
    pushRemoteSlice('settings', DEFAULT_SETTINGS, SETTINGS_STORAGE_KEY);
  };

  return (
    <SettingsContext.Provider value={{ settings, updateSettings, resetSettings }}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings must be used inside SettingsProvider');
  return ctx;
}
