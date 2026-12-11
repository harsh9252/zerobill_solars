// Fee helpers. Rates always come from platform_settings (Admin editable) - never hardcode amounts.
import { query } from '../config/db.js';

export async function getSettings(keys) {
  const rows = await query('SELECT setting_key, setting_value, value_type FROM platform_settings WHERE setting_key IN (?)', [keys]);
  const out = {};
  for (const r of rows) {
    out[r.setting_key] =
      r.value_type === 'number' ? Number(r.setting_value) : r.value_type === 'boolean' ? r.setting_value === 'true' : r.setting_value;
  }
  return out;
}

export const platformFee = (ratePerKw, capacityKw) => Math.round(ratePerKw * capacityKw * 100) / 100;
