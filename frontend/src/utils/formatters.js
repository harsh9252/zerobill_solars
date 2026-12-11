// Shared INR & date/time formatting helpers across Customer, Vendor, B2B, and Admin UIs

export function formatINR(amount, fallback = '₹0') {
  if (amount === null || amount === undefined || amount === '') return fallback;
  const num = Number(amount);
  if (!Number.isFinite(num)) return fallback;
  return `₹${Math.round(num).toLocaleString('en-IN')}`;
}

export function formatINRShort(amount, fallback = '—') {
  const n = Number(amount || 0);
  if (!Number.isFinite(n) || n <= 0) return fallback;
  if (n >= 10000000) return `₹${(n / 10000000).toFixed(2).replace(/\.00$/, '')} Cr`;
  if (n >= 100000) return `₹${(n / 100000).toFixed(2).replace(/\.00$/, '')} L`;
  return `₹${Math.round(n).toLocaleString('en-IN')}`;
}

export function formatINRCompact(amount) {
  const n = Number(amount || 0);
  if (!Number.isFinite(n)) return '₹0';
  if (n >= 10000000) return `₹${(n / 10000000).toFixed(2)} Cr`;
  if (n >= 100000) return `₹${(n / 100000).toFixed(2)} L`;
  return `₹${Math.round(n).toLocaleString('en-IN')}`;
}

export function formatLakh(amount) {
  const n = Number(amount || 0);
  if (!Number.isFinite(n) || n <= 0) return '0 Lakh';
  if (n >= 100000) return `${parseFloat((n / 100000).toFixed(2))} Lakh`;
  return formatINR(n);
}

export function formatDate(ts, fallback = '—') {
  if (!ts) return fallback;
  try {
    const d = new Date(ts);
    if (Number.isNaN(d.getTime())) return fallback;
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  } catch {
    return fallback;
  }
}

export function formatDateTime(ts, fallback = '—') {
  if (!ts) return fallback;
  try {
    const d = new Date(ts);
    if (Number.isNaN(d.getTime())) return fallback;
    return d.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return fallback;
  }
}

export function formatTime(ts, fallback = '') {
  if (!ts) return fallback;
  try {
    const d = new Date(ts);
    if (Number.isNaN(d.getTime())) return fallback;
    return d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  } catch {
    return fallback;
  }
}

export function formatRelativeTime(ts) {
  if (!ts) return 'Just now';
  try {
    const diffMs = Date.now() - new Date(ts).getTime();
    if (!Number.isFinite(diffMs) || diffMs < 60000) return 'Just now';
    const mins = Math.floor(diffMs / 60000);
    if (mins < 60) return `${mins}m ago`;
    const hours = Math.floor(mins / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days === 1) return '1d ago';
    if (days < 30) return `${days}d ago`;
    return formatDate(ts);
  } catch {
    return 'Just now';
  }
}
