import { z } from 'zod';

export const SOLUTION_TYPES = [
  'rooftop-solar',
  'solar-heater',
  'solar-pump',
  'wind-turbine',
  'bos',
  'battery-storage',
  'solar-battery',
];

export const PROPERTY_TYPES = ['residential', 'commercial', 'industrial'];

export const REQUIREMENT_STATUSES = [
  'draft',
  'submitted',
  'under_review',
  'needs_changes',
  'awaiting_estimation',
  'approved',
  'open_for_bidding',
  'bidding',
  'finalized',
  'cancelled',
  'rejected',
];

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
  return val;
};

const parseSolutionTypes = (val) => {
  if (Array.isArray(val)) return val.map((v) => String(v).trim()).filter(Boolean);
  if (typeof val === 'string') {
    const trimmed = val.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        return Array.isArray(parsed) ? parsed.map((v) => String(v).trim()).filter(Boolean) : [];
      } catch {
        return [];
      }
    }
    return trimmed.split(',').map((s) => s.trim()).filter(Boolean);
  }
  return [];
};

const parseStringArrayOptional = (val) => {
  if (val === undefined || val === null || val === '') return undefined;
  return parseSolutionTypes(val);
};

const requirementBodyBase = z.object({
  type: z.enum(['new', 'om']).optional().default('new'),
  projectId: z.preprocess(emptyToUndefined, z.coerce.number().int().positive().optional()),
  title: z.string().trim().min(2, 'Project title must be at least 2 characters').max(160),
  propertyType: z.enum(PROPERTY_TYPES),
  solutionTypes: z.preprocess(
    parseSolutionTypes,
    z.array(z.enum(SOLUTION_TYPES)).min(1, 'Select at least one solution type')
  ),
  capacityKnown: z.preprocess(parseBool, z.boolean()),
  capacityKw: z.preprocess(emptyToUndefined, z.coerce.number().positive('Capacity must be greater than 0').optional()),
  state: z.string().trim().min(1, 'State is required').max(80),
  city: z.string().trim().min(1, 'City is required').max(80),
  locationText: z.preprocess(emptyToUndefined, z.string().trim().max(255).optional()),
  area: z.preprocess(emptyToUndefined, z.string().trim().max(255).optional()),
  address: z.preprocess(emptyToUndefined, z.string().trim().max(255).optional()),
  pincode: z.preprocess(
    emptyToUndefined,
    z.string().trim().regex(/^\d{6}$/, 'Pincode must be 6 digits').optional()
  ),
  lat: z.preprocess(emptyToUndefined, z.coerce.number().min(-90).max(90).optional()),
  lng: z.preprocess(emptyToUndefined, z.coerce.number().min(-180).max(180).optional()),
  timeline: z.preprocess(emptyToUndefined, z.string().trim().max(60).optional()),
  financingRequired: z.preprocess((v) => (v === undefined || v === '' ? false : parseBool(v)), z.boolean()).optional().default(false),
  purchaseModel: z.enum(['standard', 'resco_ppa', 'none', 'resco', 'ppa']).optional().default('standard'),
  systemType: z.preprocess(emptyToUndefined, z.enum(['on_grid', 'off_grid', 'hybrid']).optional()),
  searchRadius: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(5000).optional()),
  notes: z.preprocess(emptyToUndefined, z.string().trim().max(2000).optional()),
  amcDurationMonths: z.preprocess(emptyToUndefined, z.coerce.number().int().positive().max(120).optional()),
  amcVisitsPerYear: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(365).optional()),
  amcCoverage: z.preprocess(parseStringArrayOptional, z.array(z.string().trim().min(1).max(80)).optional()),
  siteName: z.preprocess(emptyToUndefined, z.string().trim().max(160).optional()),
});

export function normalizeRequirementInput(raw = {}) {
  const rawType = String(raw.type ?? raw.requirementKind ?? raw.requirement_kind ?? raw.kind ?? 'new')
    .trim()
    .toLowerCase();
  const mappedType = rawType === 'amc' || rawType === 'om' ? 'om' : 'new';
  const rawDuration = raw.amcDurationMonths ?? raw.durationMonths ?? raw.duration;
  const parsedDuration =
    typeof rawDuration === 'string'
      ? (() => {
          const m = rawDuration.match(/\d+/);
          if (!m) return undefined;
          const n = parseInt(m[0], 10);
          return /year/i.test(rawDuration) ? n * 12 : n;
        })()
      : rawDuration;

  const isOm = mappedType === 'om';

  return {
    ...raw,
    type: mappedType,
    title: raw.title ?? raw.projectTitle ?? raw.siteName ?? (isOm ? 'Solar O&M / AMC Contract' : undefined),
    siteName: raw.siteName ?? raw.title ?? raw.projectTitle,
    solutionTypes: raw.solutionTypes ?? raw.solutionType ?? (isOm ? ['rooftop-solar'] : undefined),
    capacityKnown: raw.capacityKnown !== undefined ? raw.capacityKnown : isOm ? true : undefined,
    capacityKw: raw.capacityKw ?? raw.capacity,
    locationText: raw.locationText ?? raw.area ?? raw.address ?? raw.location,
    notes: raw.notes ?? raw.additionalNotes,
    lat: raw.lat ?? raw.latitude,
    lng: raw.lng ?? raw.longitude,
    amcDurationMonths: parsedDuration ?? (isOm ? 12 : undefined),
    amcVisitsPerYear: raw.amcVisitsPerYear ?? raw.desiredVisitsPerYear ?? raw.visitsPerYear,
    amcCoverage: raw.amcCoverage ?? raw.coverage,
  };
}

export const createRequirementBodySchema = requirementBodyBase.superRefine((data, ctx) => {
  if (data.capacityKnown && (data.capacityKw === undefined || data.capacityKw <= 0)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['capacityKw'],
      message: 'Capacity (kW) is required when capacity is known',
    });
  }
});

export const updateRequirementBodySchema = requirementBodyBase.partial().superRefine((data, ctx) => {
  if (data.capacityKnown === true && (data.capacityKw === undefined || data.capacityKw <= 0)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: ['capacityKw'],
      message: 'Capacity (kW) is required when capacity is known',
    });
  }
});

export const idParamSchema = {
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
};

export const fileParamSchema = {
  params: z.object({
    id: z.coerce.number().int().positive(),
    fileId: z.coerce.number().int().positive(),
  }),
};

export const listMyRequirementsSchema = {
  query: z.object({
    status: z.string().trim().optional(),
    type: z.enum(['new', 'om', 'amc']).optional(),
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
  }),
};

export const cancelRequirementSchema = {
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  body: z.object({
    reason: z.string().trim().max(500).optional().default('Cancelled by customer'),
    description: z.string().trim().max(2000).optional(),
  }).optional().default({}),
};

export const customerNoteSchema = {
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  body: z.object({
    note: z.string().trim().min(1, 'Message is required').max(2000),
  }),
};

// ============ ADMIN SCHEMAS ============

export const adminListRequirementsSchema = {
  query: z.object({
    status: z.string().trim().optional(),
    city: z.string().trim().max(80).optional(),
    state: z.string().trim().max(80).optional(),
    propertyType: z.enum(PROPERTY_TYPES).optional(),
    type: z.enum(['new', 'om', 'amc']).optional(),
    capacityPath: z.enum(['A', 'B']).optional(),
    search: z.string().trim().max(120).optional(),
    page: z.coerce.number().int().min(1).optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
  }),
};

export const adminNoteSchema = {
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  body: z.object({
    note: z.string().trim().min(1, 'Note is required').max(2000),
    isInternal: z.boolean().optional().default(true),
  }),
};

export const adminRequestChangesSchema = {
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  body: z.object({
    message: z.string().trim().min(1, 'Change request message is required').max(2000),
  }),
};

export const adminEstimateSchema = {
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  body: z.object({
    capacityKw: z.coerce.number().positive('Estimated capacity (kW) must be positive'),
    remarks: z.string().trim().max(500).optional(),
    avgMonthlyBill: z.preprocess(emptyToUndefined, z.coerce.number().nonnegative().optional()),
    avgMonthlyUnits: z.preprocess(emptyToUndefined, z.coerce.number().nonnegative().optional()),
  }),
};

export const adminApproveSchema = {
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  body: z.object({
    biddingDays: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(90).optional()),
  }).optional().default({}),
};

export const adminRejectSchema = {
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  body: z.object({
    reason: z.string().trim().min(1, 'Rejection reason is required').max(500),
  }),
};

export const adminDeadlineSchema = {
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

export const adminCancelSchema = {
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  body: z.object({
    reason: z.string().trim().max(500).optional().default('Cancelled by admin'),
  }).optional().default({}),
};

export const adminModifySchema = {
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
  body: z.object({
    title: z.string().trim().min(2).max(160).optional(),
    propertyType: z.enum(PROPERTY_TYPES).optional(),
    solutionTypes: z.array(z.enum(SOLUTION_TYPES)).min(1).optional(),
    capacityKw: z.preprocess(emptyToUndefined, z.coerce.number().positive().optional()),
    state: z.string().trim().min(1).max(80).optional(),
    city: z.string().trim().min(1).max(80).optional(),
    locationText: z.string().trim().max(255).optional(),
    pincode: z.preprocess(emptyToUndefined, z.string().trim().regex(/^\d{6}$/).optional()),
    timeline: z.preprocess(emptyToUndefined, z.string().trim().max(60).optional()),
    systemType: z.preprocess(emptyToUndefined, z.enum(['on_grid', 'off_grid', 'hybrid']).optional()),
    purchaseModel: z.enum(['standard', 'resco_ppa', 'none', 'resco', 'ppa']).optional(),
    wantsFinancing: z.boolean().optional(),
    searchRadius: z.preprocess(emptyToUndefined, z.coerce.number().int().min(1).max(5000).optional()),
    notes: z.preprocess(emptyToUndefined, z.string().trim().max(2000).optional()),
  }),
};
