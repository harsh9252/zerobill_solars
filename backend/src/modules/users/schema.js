// Customer profile validation schemas
import { z } from 'zod';
import { INDIA_STATES, getCitiesForState } from '../../data/indiaLocations.js';

// GSTIN format: 2-digit state code + 10-digit PAN + 1 check digit = 15 chars
// Format: 29ABCDE1234F1Z5
const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;

export const setProfileTypeSchema = z.object({
  body: z.object({
    accountType: z.enum(['individual', 'company']),
  }),
});

export const updateProfileSchema = z.object({
  body: z.discriminatedUnion('accountType', [
    z.object({
      accountType: z.literal('individual'),
      fullName: z.string().trim().min(1, 'Full name is required').max(120),
      email: z.string().email().optional().or(z.literal('')),
      address: z.string().trim().min(1, 'Address is required'),
      city: z.string().trim().min(1, 'City is required').refine(
        (city) => {
          // City must be in one of the states
          for (const state of INDIA_STATES) {
            if (getCitiesForState(state).includes(city)) return true;
          }
          return false;
        },
        'Invalid city'
      ),
      state: z.string().trim().min(1, 'State is required').refine(
        (state) => INDIA_STATES.includes(state),
        'Invalid state'
      ),
      pincode: z.string().regex(/^\d{6}$/, 'Pincode must be 6 digits'),
    }),
    z.object({
      accountType: z.literal('company'),
      companyName: z.string().trim().min(1, 'Company name is required').max(160),
      gstNumber: z.string().regex(GSTIN_REGEX, 'Invalid GSTIN format (15 characters)'),
      businessEmail: z.string().email('Invalid business email'),
      address: z.string().trim().min(1, 'Address is required'),
      city: z.string().trim().min(1, 'City is required').refine(
        (city) => {
          for (const state of INDIA_STATES) {
            if (getCitiesForState(state).includes(city)) return true;
          }
          return false;
        },
        'Invalid city'
      ),
      state: z.string().trim().min(1, 'State is required').refine(
        (state) => INDIA_STATES.includes(state),
        'Invalid state'
      ),
      pincode: z.string().regex(/^\d{6}$/, 'Pincode must be 6 digits'),
    }),
  ]),
});

export const changePhoneSchema = z.object({
  body: z.object({
    newPhone: z.string().regex(/^\d{10}$/, 'Phone must be 10 digits'),
  }),
});

export const verifyPhoneOtpSchema = z.object({
  body: z.object({
    newPhone: z.string().regex(/^\d{10}$/, 'Phone must be 10 digits'),
    otp: z.string().regex(/^\d{4,6}$/, 'Invalid OTP format'),
  }),
});

export const changeEmailSchema = z.object({
  body: z.object({
    email: z.string().email('Invalid email address'),
  }),
});

export const addressSchema = z.object({
  body: z.object({
    label: z.string().trim().optional(),
    address: z.string().trim().min(1, 'Address is required'),
    city: z.string().trim().min(1, 'City is required').refine(
      (city) => {
        for (const state of INDIA_STATES) {
          if (getCitiesForState(state).includes(city)) return true;
        }
        return false;
      },
      'Invalid city'
    ),
    state: z.string().trim().min(1, 'State is required').refine(
      (state) => INDIA_STATES.includes(state),
      'Invalid state'
    ),
    pincode: z.string().regex(/^\d{6}$/, 'Pincode must be 6 digits'),
    lat: z.number().optional(),
    lng: z.number().optional(),
    isDefault: z.boolean().optional().default(false),
  }),
});

export const preferencesSchema = z.object({
  body: z.object({
    in_app: z.boolean().optional(),
    email: z.boolean().optional(),
    sms: z.boolean().optional(),
  }),
});

export const languageSchema = z.object({
  body: z.object({
    language: z.string().trim().min(1, 'Language is required').max(8),
  }),
});

export const addressIdSchema = z.object({
  params: z.object({
    id: z.coerce.number().int().positive(),
  }),
});
