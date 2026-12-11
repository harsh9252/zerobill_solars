// Public API client - no authentication required
// All endpoints return { success, data, message, errors }

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1';

/**
 * Get all public settings (fees, OTP length, etc.)
 * Returns: { setting_key: value, ... }
 */
export async function getPublicSettings() {
  try {
    const response = await fetch(`${API_BASE}/public/settings`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const json = await response.json();
    if (!json.success) throw new Error(json.message);
    return json.data; // { bid_unlock_fee: 200, otp_length: 4, ... }
  } catch (err) {
    console.error('getPublicSettings error:', err);
    return null;
  }
}

/**
 * Get a specific setting by key (cached version of getPublicSettings)
 * @param {string} key - Setting key (e.g., 'bid_unlock_fee')
 */
export async function getSetting(key) {
  const settings = await getPublicSettings();
  return settings?.[key];
}

/**
 * Get master categories (dropdown data)
 * @param {string} category - Optional filter by category (e.g., 'solution_type', 'panel_brand')
 * Returns: Array of { id, category, code, label, sort_order, is_active }
 */
export async function getCategories(category = null) {
  try {
    const url = new URL(`${API_BASE}/public/categories`);
    if (category) url.searchParams.set('category', category);
    
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const json = await response.json();
    if (!json.success) throw new Error(json.message);
    return json.data; // Array of categories
  } catch (err) {
    console.error('getCategories error:', err);
    return [];
  }
}

/**
 * Get banners by placement
 * Auto-filters by user role if authenticated (customer, vendor, or all)
 * @param {string} placement - Banner placement (e.g., 'subsidy', 'home', 'requirement')
 * Returns: Array of { id, placement, title, body, audience, is_dismissible, is_active, ... }
 */
export async function getBanners(placement = null) {
  try {
    const url = new URL(`${API_BASE}/public/banners`);
    if (placement) url.searchParams.set('placement', placement);
    
    const response = await fetch(url);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const json = await response.json();
    if (!json.success) throw new Error(json.message);
    return json.data; // Array of banners
  } catch (err) {
    console.error('getBanners error:', err);
    return [];
  }
}

/**
 * Get learn-more content for a system type
 * @param {string} slug - System type: 'on_grid', 'off_grid', or 'hybrid'
 * Returns: { id, system_type, title, body, updated_at }
 */
export async function getLearnMore(slug) {
  try {
    const response = await fetch(`${API_BASE}/public/learn-more/${slug}`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const json = await response.json();
    if (!json.success) throw new Error(json.message);
    return json.data; // { system_type, title, body, ... }
  } catch (err) {
    console.error(`getLearnMore(${slug}) error:`, err);
    return null;
  }
}

/**
 * Get CMS page content
 * @param {string} slug - Page slug: 'terms', 'privacy', 'help'
 * Returns: { slug, title, body, updated_at }
 */
export async function getPage(slug) {
  try {
    const response = await fetch(`${API_BASE}/public/pages/${slug}`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const json = await response.json();
    if (!json.success) throw new Error(json.message);
    return json.data; // { slug, title, body, ... }
  } catch (err) {
    console.error(`getPage(${slug}) error:`, err);
    return null;
  }
}

/**
 * Get all milestone templates with items
 * Returns: Array of { id, code, name, property_type, items: [...] }
 */
export async function getMilestoneTemplates() {
  try {
    const response = await fetch(`${API_BASE}/public/milestone-templates`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const json = await response.json();
    if (!json.success) throw new Error(json.message);
    return json.data; // Array of templates
  } catch (err) {
    console.error('getMilestoneTemplates error:', err);
    return [];
  }
}

/**
 * Get Indian locations (states and cities)
 * Returns: { states: ['Maharashtra', ...], cities_by_state: { 'Maharashtra': [...], ... } }
 */
export async function getLocations() {
  try {
    const response = await fetch(`${API_BASE}/public/locations`);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const json = await response.json();
    if (!json.success) throw new Error(json.message);
    return json.data; // { states, cities_by_state }
  } catch (err) {
    console.error('getLocations error:', err);
    return { states: [], cities_by_state: {} };
  }
}

// ============ Banner Dismissal Helpers ============

/**
 * Get dismissed banner IDs from localStorage
 * @returns {Set} Set of dismissed banner IDs
 */
export function getDismissedBanners() {
  try {
    const stored = localStorage.getItem('dismissedBanners');
    return stored ? new Set(JSON.parse(stored)) : new Set();
  } catch (err) {
    console.error('getDismissedBanners error:', err);
    return new Set();
  }
}

/**
 * Mark a banner as dismissed in localStorage
 * @param {number} bannerId - Banner ID to dismiss
 */
export function dismissBanner(bannerId) {
  try {
    const dismissed = getDismissedBanners();
    dismissed.add(bannerId);
    localStorage.setItem('dismissedBanners', JSON.stringify(Array.from(dismissed)));
  } catch (err) {
    console.error('dismissBanner error:', err);
  }
}

/**
 * Filter banners to show only non-dismissed, dismissible ones
 * @param {Array} banners - Array of banner objects
 * @returns {Array} Filtered banners (non-dismissed, or permanently shown if is_dismissible=false)
 */
export function filterVisibleBanners(banners) {
  if (!Array.isArray(banners)) return [];
  
  const dismissed = getDismissedBanners();
  return banners.filter(banner => {
    // Always show non-dismissible banners
    if (!banner.is_dismissible) return true;
    // Show dismissible banners only if not dismissed
    return !dismissed.has(banner.id);
  });
}

/**
 * Reset dismissed banners (for testing/admin)
 */
export function resetDismissedBanners() {
  try {
    localStorage.removeItem('dismissedBanners');
  } catch (err) {
    console.error('resetDismissedBanners error:', err);
  }
}
