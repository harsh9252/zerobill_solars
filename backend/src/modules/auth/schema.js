import { z } from 'zod';

export const sendOtpSchema = z.object({
  body: z.object({
    phone: z.string().regex(/^[6-9]\d{9}$/, 'Phone must be 10 digits starting with 6-9'),
  }),
});

export const verifyOtpSchema = z.object({
  body: z.object({
    phone: z.string().regex(/^[6-9]\d{9}$/, 'Phone must be 10 digits starting with 6-9'),
    otp: z.string().regex(/^\d+$/, 'OTP must be numeric'),
  }),
});

export const selectRoleSchema = z.object({
  body: z.object({
    role: z.enum(['customer', 'vendor'], { message: 'Role must be customer or vendor' }),
  }),
});

export const refreshTokenSchema = z.object({
  body: z.object({
    refreshToken: z.string().min(1, 'Refresh token is required'),
  }),
});

export const switchRoleSchema = z.object({
  body: z.object({
    role: z.string().min(1, 'Role is required'),
  }),
});

export const adminLoginSchema = z.object({
  body: z.object({
    email: z.string().email('Invalid email'),
    password: z.string().min(1, 'Password is required'),
  }),
});

export const googleLoginSchema = z.object({
  body: z.object({
    accessToken: z.string().min(1, 'Google access token is required'),
  }),
});
