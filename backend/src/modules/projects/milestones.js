import { badRequest } from '../../utils/response.js';

function roundMoney(n) {
  return Math.round(Number(n || 0) * 100) / 100;
}

function normalizeVendorTerms(paymentTerms) {
  if (!Array.isArray(paymentTerms) || paymentTerms.length === 0) return null;

  const items = [];
  for (let i = 0; i < paymentTerms.length; i++) {
    const raw = paymentTerms[i];
    if (!raw || typeof raw !== 'object') continue;
    const title = String(raw.title || raw.name || `Milestone ${i + 1}`).trim().slice(0, 120);
    const percent = Number(raw.percent ?? raw.percentage ?? 0);
    if (!Number.isFinite(percent) || percent <= 0) continue;
    items.push({
      seq: items.length + 1,
      title,
      description: raw.description ? String(raw.description).trim().slice(0, 255) : 'Vendor-defined milestone',
      percent: roundMoney(percent),
      isFinal: Boolean(raw.isFinal ?? raw.is_final),
    });
  }

  if (items.length === 0) return null;

  const totalPct = items.reduce((s, it) => s + it.percent, 0);
  if (Math.abs(totalPct - 100) > 0.5) {
    throw badRequest(`Vendor payment terms must total 100% (got ${totalPct}%)`);
  }

  if (!items.some((it) => it.isFinal)) {
    items[items.length - 1].isFinal = true;
  }

  return items;
}

/**
 * Resolve milestone definitions for a project:
 * - industrial with vendor paymentTerms -> use vendor terms
 * - commercial <= 100 kW -> commercial_upto_100
 * - commercial > 100 kW -> commercial_above_100
 * - residential (or fallback) -> residential
 */
export async function resolveMilestoneItems(conn, { propertyType, capacityKw, totalAmount, bidPaymentTerms }) {
  let parsedTerms = bidPaymentTerms;
  if (typeof parsedTerms === 'string') {
    try {
      parsedTerms = JSON.parse(parsedTerms);
    } catch {
      parsedTerms = null;
    }
  }

  let baseItems = null;
  if (propertyType === 'industrial') {
    baseItems = normalizeVendorTerms(parsedTerms);
  }

  if (!baseItems || baseItems.length === 0) {
    const [templates] = await conn.query(
      `SELECT * FROM milestone_templates WHERE is_active = 1 ORDER BY id ASC`
    );

    let chosen = null;
    if (propertyType === 'commercial') {
      const cap = Number(capacityKw || 0);
      const commTemplates = templates.filter((t) => t.property_type === 'commercial');
      if (cap > 100) {
        chosen = commTemplates.find((t) => t.min_kw !== null && Number(t.min_kw) > 100) || commTemplates[commTemplates.length - 1];
      } else {
        chosen = commTemplates.find((t) => t.max_kw !== null && Number(t.max_kw) <= 100) || commTemplates[0];
      }
    } else if (propertyType === 'industrial') {
      chosen =
        templates.find((t) => t.property_type === 'industrial' && !t.is_vendor_defined) ||
        templates.find((t) => t.code === 'commercial_upto_100') ||
        templates.find((t) => t.property_type === 'residential');
    } else {
      chosen = templates.find((t) => t.property_type === 'residential') || templates[0];
    }

    if (chosen) {
      const [rows] = await conn.query(
        `SELECT seq, title, description, percent, is_final
         FROM milestone_template_items
         WHERE template_id = ?
         ORDER BY seq ASC`,
        [chosen.id]
      );
      if (rows.length > 0) {
        baseItems = rows.map((r) => ({
          seq: Number(r.seq),
          title: r.title,
          description: r.description || null,
          percent: Number(r.percent),
          isFinal: Boolean(r.is_final),
        }));
      }
    }
  }

  if (!baseItems || baseItems.length === 0) {
    baseItems = [
      { seq: 1, title: 'Advance', description: 'Due on project start', percent: 50, isFinal: false },
      { seq: 2, title: 'Material Delivery', description: 'Due on material delivery', percent: 40, isFinal: false },
      { seq: 3, title: 'Installation Complete', description: 'Due on installation', percent: 5, isFinal: false },
      { seq: 4, title: 'Final approval', description: 'Released after OTP handover', percent: 5, isFinal: true },
    ];
  }

  const total = roundMoney(totalAmount);
  let allocated = 0;

  return baseItems.map((item, idx) => {
    const isLast = idx === baseItems.length - 1;
    const amount = isLast ? roundMoney(total - allocated) : roundMoney((total * item.percent) / 100);
    allocated = roundMoney(allocated + amount);
    return {
      seq: idx + 1,
      title: item.title,
      description: item.description || null,
      percent: roundMoney(item.percent),
      amount,
      isFinal: Boolean(item.isFinal),
    };
  });
}
