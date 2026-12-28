// Validation schemas for vendor onboarding and profile
import { z } from 'zod';

export const businessTypeSchema = z.object({
  type: z.enum(['manufacturer', 'distributor', 'dealer', 'epc'], {
    errorMap: () => ({ message: 'Business type must be one of: manufacturer, distributor, dealer, epc' })
  })
});

export const companyDetailsSchema = z.object({
  companyName: z.string().min(2, 'Company name must be at least 2 characters').max(160),
  gstNumber: z.string()
    .regex(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/, 'Invalid GST number format (e.g., 29ABCDE1234F1Z5)')
    .optional()
    .or(z.literal('')),
  panNumber: z.string()
    .regex(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/, 'Invalid PAN number format (e.g., ABCDE1234F)')
    .optional()
    .or(z.literal('')),
  businessEmail: z.string().email('Invalid business email').optional().or(z.literal('')),
  address: z.string().min(5, 'Address must be at least 5 characters').max(255).optional().or(z.literal('')),
  city: z.string().min(2, 'City must be at least 2 characters').max(80).optional().or(z.literal('')),
  state: z.string().min(2, 'State must be at least 2 characters').max(80).optional().or(z.literal('')),
  pincode: z.string()
    .regex(/^[1-9][0-9]{5}$/, 'Pincode must be a 6-digit number')
    .optional()
    .or(z.literal('')),
  yearsOfExperience: z.number().int().min(0).max(100).optional()
});

export const bankAccountSchema = z.object({
  accountNumber: z.string()
    .regex(/^[0-9]{9,18}$/, 'Account number must be 9-18 digits'),
  accountHolder: z.string().min(3, 'Account holder name must be at least 3 characters').max(120),
  ifsc: z.string()
    .regex(/^[A-Z]{4}0[A-Z0-9]{6}$/, 'Invalid IFSC code format (e.g., ICIC0001234)'),
  bankName: z.string().min(2, 'Bank name must be at least 2 characters').max(120),
  isPrimary: z.boolean().optional()
});

export const updateBankAccountSchema = z.object({
  accountNumber: z.string()
    .regex(/^[0-9]{9,18}$/, 'Account number must be 9-18 digits')
    .optional(),
  accountHolder: z.string().min(3, 'Account holder name must be at least 3 characters').max(120),
  ifsc: z.string()
    .regex(/^[A-Z]{4}0[A-Z0-9]{6}$/, 'Invalid IFSC code format (e.g., ICIC0001234)'),
  bankName: z.string().min(2, 'Bank name must be at least 2 characters').max(120)
});

export const languageSchema = z.object({
  language: z.string().min(2).max(8)
});

export const supportTicketSchema = z.object({
  subject: z.string().min(2, 'Subject is required').max(160),
  message: z.string().min(2, 'Message is required').max(2000)
});

export const resolveIssueSchema = z.object({
  note: z.string().max(500).optional().default('')
});

export const serviceAreasSchema = z.object({
  states: z.array(z.string()).optional().default([]),
  cities: z.array(z.object({
    state: z.string(),
    city: z.string()
  })).optional().default([]),
  districts: z.array(z.object({
    state: z.string(),
    district: z.string()
  })).optional().default([]),
  pincodes: z.array(z.string()).optional().default([]),
  radiusKm: z.number().int().min(0).max(1000).optional().nullable(),
  installationCapacityKw: z.number().min(0).max(100000).optional().nullable(),
  offersFinancing: z.boolean().optional().default(false)
});

export const brandsSchema = z.object({
  panel: z.array(z.string()).optional().default([]),
  inverter: z.array(z.string()).optional().default([]),
  cable: z.array(z.string()).optional().default([]),
  battery: z.array(z.string()).optional().default([]),
  other: z.array(z.string()).optional().default([])
});

export const profileSchema = z.object({
  about: z.string().max(1000).optional(),
  servicesOffered: z.array(z.string()).optional(),
  experienceYears: z.number().int().min(0).max(100).optional(),
  projectsCompleted: z.number().int().min(0).optional()
});
