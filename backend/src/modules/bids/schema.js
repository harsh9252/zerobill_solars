import { z } from 'zod';

const emptyToUndefined = (val) => {
  if (val === '' || val === null || val === undefined) return undefined;
  return val;
};

const parseBool = (val) => {
  if (typeof val === 'boolean') return val;
  if (typeof val === 'number') return val === 1;
  if (typeof val === 'string') {
    const s = val.trim().toLowerCase();
    if (['true', '1', 'yes', 'y'].includes(s)) return true;
    if (['false', '0', 'no', 'n'].includes(s)) return false;
  }
  return false;
};

const parseJsonField = (val, fallback = undefined) => {
  if (val === undefined || val === null || val === '') return fallback;
  if (typeof val !== 'string') return val;
  try {
    return JSON.parse(val);
  } catch {
    return fallback;
  }
};

const parseStringArray = (val) => {
  if (Array.isArray(val)) return val.map((v) => String(v).trim()).filter(Boolean);
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith('[')) {
      const parsed = parseJsonField(trimmed, []);
      return Array.isArray(parsed) ? parsed.map((v) => String(v).trim()).filter(Boolean) : [];
    }
    return trimmed.split(',').map((s) => s.trim()).filter(Boolean);
  }
  return [];
};

const parseFirstInt = (val) => {
  if (val === undefined || val === null || val === '') return undefined;
  if (typeof val === 'number') return Number.isFinite(val) ? Math.round(val) : undefined;
  const match = String(val).match(/\d+/);
  return match ? parseInt(match[0], 10) : undefined;
};

const bidItemSchema = z.object({
  itemType: z.string().trim().min(1).max(40),
  brand: z.string().trim().max(80).optional(),
  model: z.string().trim().max(120).optional(),
  quantity: z.preprocess(emptyToUndefined, z.coerce.number().positive().optional()),
  unitPrice: z.preprocess(emptyToUndefined, z.coerce.number().nonnegative().optional()),
});

const warrantyObjectSchema = z.object({
  panel: z.preprocess(emptyToUndefined, z.union([z.string().trim().max(40), z.coerce.number()]).optional()),
  inverter: z.preprocess(emptyToUndefined, z.union([z.string().trim().max(40), z.coerce.number()]).optional()),
  workmanship: z.preprocess(emptyToUndefined, z.union([z.string().trim().max(40), z.coerce.number()]).optional()),
});

export function normalizeBidInput(raw = {}) {
  const parsedWarranty =
    typeof raw.warranty === 'string' && raw.warranty.trim().startsWith('{')
      ? parseJsonField(raw.warranty, raw.warranty)
      : raw.warranty;

  const warrantyObj =
    parsedWarranty && typeof parsedWarranty === 'object' && !Array.isArray(parsedWarranty)
      ? parsedWarranty
      : undefined;

  const warrantyYearsRaw =
    raw.warrantyYears ??
    (warrantyObj ? warrantyObj.panel ?? warrantyObj.workmanship ?? warrantyObj.inverter : parsedWarranty);

  const installWeeksRaw = raw.installWeeks ?? raw.install;
  const installTimelineDaysRaw = raw.installTimelineDays;

  const parsedItems = parseJsonField(raw.items, raw.items);
  const parsedPaymentTerms = parseJsonField(raw.paymentTerms, raw.paymentTerms);
  const parsedSpecs = parseJsonField(raw.specs, raw.specs);
  const parsedRemoveIds = parseJsonField(raw.removeDocumentIds, raw.removeDocumentIds);

  return {
    ...raw,
    requirementId: raw.requirementId,
    totalPrice: raw.totalPrice ?? raw.price,
    subsidyEstimate: raw.subsidyEstimate ?? raw.subsidy,
    panelBrand: raw.panelBrand ?? raw.panel,
    inverterBrand: raw.inverterBrand ?? raw.inverter,
    cableBrand: raw.cableBrand ?? raw.cable,
    batteryBrand: raw.batteryBrand ?? raw.batteryOem ?? raw.battery,
    warrantyYears: parseFirstInt(warrantyYearsRaw),
    warrantyDetails: warrantyObj,
    installWeeks: parseFirstInt(installWeeksRaw),
    installTimelineDays: parseFirstInt(installTimelineDaysRaw),
    emiAvailable: raw.emiAvailable !== undefined ? parseBool(raw.emiAvailable) : parseBool(raw.emi),
    financingAssist: raw.financingAssist !== undefined ? parseBool(raw.financingAssist) : false,
    paymentTerms: parsedPaymentTerms,
    specs: parsedSpecs,
    items: Array.isArray(parsedItems) ? parsedItems : undefined,
    monthlyPrice: raw.monthlyPrice ?? raw.monthly,
    amcMonths: parseFirstInt(raw.amcMonths ?? raw.duration),
    amcVisits: parseFirstInt(raw.amcVisits ?? raw.visitsPerYear ?? raw.visits),
    amcCoverage: raw.amcCoverage !== undefined ? parseStringArray(raw.amcCoverage) : (raw.coverage !== undefined ? parseStringArray(raw.coverage) : undefined),
    amcResponseTime: raw.amcResponseTime ?? raw.responseTime,
    amcPartsIncluded: raw.amcPartsIncluded !== undefined ? parseBool(raw.amcPartsIncluded) : (raw.partsIncluded !== undefined ? parseBool(raw.partsIncluded) : undefined),
    amcTerms: raw.amcTerms ?? raw.terms,
    removeDocumentIds: Array.isArray(parsedRemoveIds) ? parsedRemoveIds.map((x) => Number(x)).filter(Boolean) : undefined,
  };
}

export const createBidBodySchema = z.object({
  requirementId: z.coerce.number().int().positive('requirementId is required'),
  totalPrice: z.preprocess(emptyToUndefined, z.coerce.number().positive('Total price must be greater than 0').optional()),
  subsidyEstimate: z.preprocess(emptyToUndefined, z.coerce.number().nonnegative('Subsidy estimate cannot be negative').optional()),
  panelBrand: z.preprocess(emptyToUndefined, z.string().trim().max(80).optional()),
  inverterBrand: z.preprocess(emptyToUndefined, z.string().trim().max(80).optional()),
  cableBrand: z.preprocess(emptyToUndefined, z.string().trim().max(80).optional()),
  batteryBrand: z.preprocess(emptyToUndefined, z.string().trim().max(80).optional()),
  warrantyYears: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(50).optional()),
  warrantyDetails: warrantyObjectSchema.optional(),
  installWeeks: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(104).optional()),
  installTimelineDays: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(730).optional()),
  emiAvailable: z.boolean().optional().default(false),
  financingAssist: z.boolean().optional().default(false),
  paymentTerms: z.any().optional(),
  specs: z.any().optional(),
  notes: z.preprocess(emptyToUndefined, z.string().trim().max(2000).optional()),
  items: z.array(bidItemSchema).optional(),
  monthlyPrice: z.preprocess(emptyToUndefined, z.coerce.number().positive('Monthly price must be positive').optional()),
  amcMonths: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(120).optional()),
  amcVisits: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(365).optional()),
  amcCoverage: z.array(z.string().trim().min(1).max(80)).optional(),
  amcResponseTime: z.preprocess(emptyToUndefined, z.string().trim().max(80).optional()),
  amcPartsIncluded: z.boolean().optional(),
  amcTerms: z.preprocess(emptyToUndefined, z.string().trim().max(2000).optional()),
});

export const updateBidBodySchema = createBidBodySchema.omit({ requirementId: true }).partial().extend({
  removeDocumentIds: z.array(z.coerce.number().int().positive()).optional(),
});

export const idParamSchema = {
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
};

export const requirementIdParamSchema = {
  params: z.object({
    requirementId: z.coerce.number().int().positive(),
  }),
};

export const vendorIdParamSchema = {
  params: z.object({
    vendorId: z.coerce.number().int().positive(),
  }),
};

export const listOpportunitiesSchema = {
  query: z.object({
    type: z.enum(['new', 'om']).optional(),
    city: z.string().trim().max(80).optional(),
    state: z.string().trim().max(80).optional(),
    propertyType: z.enum(['residential', 'commercial', 'industrial']).optional(),
    minKw: z.preprocess(emptyToUndefined, z.coerce.number().nonnegative().optional()),
    maxKw: z.preprocess(emptyToUndefined, z.coerce.number().nonnegative().optional()),
    search: z.string().trim().max(120).optional(),
    savedOnly: z.preprocess((v) => (v === undefined ? undefined : parseBool(v)), z.boolean().optional()),
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
  }),
};

export const listMyBidsSchema = {
  query: z.object({
    status: z.string().trim().max(40).optional(),
    type: z.enum(['new', 'om']).optional(),
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
  }),
};

export const reportOpportunitySchema = {
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  body: z.object({
    reason: z.string().trim().min(2, 'Report reason is required').max(80),
    details: z.preprocess(emptyToUndefined, z.string().trim().max(500).optional()),
    desc: z.preprocess(emptyToUndefined, z.string().trim().max(500).optional()),
  }),
};

export const replyInfoRequestSchema = {
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  body: z.object({
    answer: z.string().trim().min(1, 'Answer is required').max(2000),
  }),
};

export const customerListBidsSchema = {
  params: z.object({
    requirementId: z.coerce.number().int().positive(),
  }),
  query: z.object({
    sort: z.enum(['price', 'lowest', 'price_desc', 'rating', 'highest', 'timeline', 'fastest', 'experience', 'newest', 'recommended']).optional().default('price'),
    includeRejected: z.preprocess((v) => (v === undefined ? false : parseBool(v)), z.boolean().optional().default(false)),
  }),
};

export const customerRejectBidSchema = {
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  body: z.object({
    reason: z.preprocess(emptyToUndefined, z.string().trim().max(500).optional()),
  }).optional().default({}),
};

export const customerRequestInfoSchema = {
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  body: z.object({
    message: z.string().trim().min(2, 'Message is required').max(2000),
  }),
};

// ============ ADMIN SCHEMAS ============

export const adminListBidsSchema = {
  query: z.object({
    status: z.string().trim().max(40).optional(),
    type: z.enum(['new', 'om']).optional(),
    propertyType: z.enum(['residential', 'commercial', 'industrial']).optional(),
    requirementId: z.preprocess(emptyToUndefined, z.coerce.number().int().positive().optional()),
    search: z.string().trim().max(120).optional(),
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
  }),
};

export const adminRejectBidSchema = {
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  body: z.object({
    reason: z.string().trim().min(2, 'Rejection reason is required').max(500),
  }),
};

export const adminExtendBiddingSchema = {
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  body: z.object({
    biddingDeadline: z.string().trim().optional(),
    biddingDays: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(90).optional()),
  }).refine((d) => Boolean(d.biddingDeadline || d.biddingDays), {
    message: 'Provide biddingDeadline or biddingDays',
  }),
};

export const finalizeBidSchema = {
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  body: z.object({
    agreed: z.boolean().optional(),
    paymentMethod: z.enum(['online', 'offline']).optional(),
    utrReference: z.string().trim().max(60).optional(),
  }).optional().default({}),
};
