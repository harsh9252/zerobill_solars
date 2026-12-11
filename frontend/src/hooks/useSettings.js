import { useState, useEffect } from 'react';
import { getPublicSettings, getSetting } from '../api/public.js';

// Cache settings in memory to avoid repeated API calls
let settingsCache = null;
let settingsCacheTime = null;
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

/**
 * Hook to fetch and cache public settings
 * @returns {{ settings, loading, error }}
 */
export function useSettings() {
  const [settings, setSettings] = useState(settingsCache);
  const [loading, setLoading] = useState(!settingsCache);
  const [error, setError] = useState(null);

  useEffect(() => {
    // Check if cache is still valid
    if (settingsCache && settingsCacheTime && (Date.now() - settingsCacheTime) < CACHE_TTL) {
      setSettings(settingsCache);
      setLoading(false);
      return;
    }

    const loadSettings = async () => {
      try {
        setLoading(true);
        const data = await getPublicSettings();
        if (data) {
          settingsCache = data;
          settingsCacheTime = Date.now();
          setSettings(data);
          setError(null);
        } else {
          throw new Error('Failed to fetch settings');
        }
      } catch (err) {
        console.error('Error loading settings:', err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    loadSettings();
  }, []);

  return { settings: settings || {}, loading, error };
}

/**
 * Hook to fetch a specific setting by key
 * @param {string} key - Setting key (e.g., 'bid_unlock_fee')
 * @returns {{ value, loading, error }}
 */
export function useSetting(key) {
  const [value, setValue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    // Check cache first
    if (settingsCache && settingsCache[key]) {
      setValue(settingsCache[key]);
      setLoading(false);
      return;
    }

    const loadSetting = async () => {
      try {
        setLoading(true);
        const data = await getSetting(key);
        setValue(data);
        setError(null);
      } catch (err) {
        console.error(`Error loading setting ${key}:`, err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    loadSetting();
  }, [key]);

  return { value, loading, error };
}

/**
 * Invalidate settings cache (call after changes in admin)
 */
export function invalidateSettingsCache() {
  settingsCache = null;
  settingsCacheTime = null;
}
