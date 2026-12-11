// Settings service: get platform settings with in-memory cache (60s TTL)
import { query, queryOne } from '../config/db.js';

const cache = new Map(); // { key: { value, ttl } }
const CACHE_TTL = 60 * 1000; // 60 seconds

/**
 * Get a single setting by key
 * @param {string} key
 * @param {any} defaultValue - returned if not found
 * @returns {Promise<any>}
 */
export async function getSetting(key, defaultValue = null) {
  // Check cache
  const cached = cache.get(key);
  if (cached && Date.now() < cached.ttl) {
    return cached.value;
  }

  // Query DB
  const row = await queryOne(
    'SELECT setting_value, value_type FROM platform_settings WHERE setting_key = ?',
    [key]
  );

  if (!row) {
    return defaultValue;
  }

  // Parse by type
  let value = row.setting_value;
  if (row.value_type === 'number') {
    value = Number(value);
  } else if (row.value_type === 'boolean') {
    value = value === 'true' || value === '1';
  } else if (row.value_type === 'json') {
    try {
      value = JSON.parse(value);
    } catch (err) {
      console.error(`Failed to parse JSON setting ${key}:`, err);
    }
  }

  // Cache
  cache.set(key, { value, ttl: Date.now() + CACHE_TTL });

  return value;
}

/**
 * Get setting as number
 * @param {string} key
 * @param {number} defaultValue
 * @returns {Promise<number>}
 */
export async function getNumber(key, defaultValue = 0) {
  const val = await getSetting(key, defaultValue);
  if (val === null || val === undefined || val === '') return defaultValue;
  const num = Number(val);
  return Number.isNaN(num) ? defaultValue : num;
}

/**
 * Get setting as boolean
 * @param {string} key
 * @param {boolean} defaultValue
 * @returns {Promise<boolean>}
 */
export async function getBool(key, defaultValue = false) {
  const val = await getSetting(key, defaultValue);
  if (typeof val === 'boolean') return val;
  return val === 'true' || val === '1';
}

/**
 * Get all public settings (shown to frontend)
 * @returns {Promise<{ [key]: value }>}
 */
export async function getPublicSettings() {
  const rows = await query(
    'SELECT setting_key, setting_value, value_type FROM platform_settings WHERE is_public = 1'
  );

  const result = {};
  for (const row of rows) {
    let value = row.setting_value;
    if (row.value_type === 'number') {
      value = Number(value);
    } else if (row.value_type === 'boolean') {
      value = value === 'true' || value === '1';
    } else if (row.value_type === 'json') {
      try {
        value = JSON.parse(value);
      } catch (err) {
        console.error(`Failed to parse JSON setting ${row.setting_key}:`, err);
      }
    }
    result[row.setting_key] = value;
  }

  return result;
}

/**
 * Clear cache (called after admin updates a setting)
 * @param {string} key - optional, clears specific key or all if not provided
 */
export function clearCache(key = null) {
  if (key) {
    cache.delete(key);
  } else {
    cache.clear();
  }
}

/**
 * Get multiple settings at once
 * @param {string[]} keys
 * @returns {Promise<{ [key]: value }>}
 */
export async function getSettings(keys) {
  const result = {};
  for (const key of keys) {
    result[key] = await getSetting(key);
  }
  return result;
}
