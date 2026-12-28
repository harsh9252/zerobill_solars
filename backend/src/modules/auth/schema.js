import { z } from 'zod';

export const sendOtpSchema = z.object({
  body: z
    .object({
      phone: z.string().regex(/^[6-9]\d{9}$/, 'Phone must be 10 digits starting with 6-9').optional(),
      email: z.string().email('Invalid email address').optional(),
    })
    .refine((data) => Boolean(data.phone || data.email), {
      message: 'Phone number or email is required',
    }),
});

export const verifyOtpSchema = z.object({
  body: z
    .object({
      phone: z.string().regex(/^[6-9]\d{9}$/, 'Phone must be 10 digits starting with 6-9').optional(),
      email: z.string().email('Invalid email address').optional(),
      otp: z.string().regex(/^\d+$/, 'OTP must be numeric'),
      registerEmail: z.string().email('Invalid email address').optional(),
      registerPhone: z.string().regex(/^[6-9]\d{9}$/, 'Phone must be 10 digits starting with 6-9').optional(),
    })
    .refine((data) => Boolean(data.phone || data.email), {
      message: 'Phone number or email is required',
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

export const registerSchema = z.object({
  body: z.object({
    phone: z.string().regex(/^[6-9]\d{9}$/, 'Phone must be 10 digits starting with 6-9'),
    email: z.string().email('Invalid email address'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    fullName: z.string().trim().min(2).max(120).optional(),
  }),
});

export const loginWithPasswordSchema = z.object({
  body: z.object({
    identifier: z.string().trim().min(1, 'Email or mobile number is required'),
    password: z.string().min(1, 'Password is required'),
  }),
});

export const forgotPasswordSchema = z.object({
  body: z.object({
    identifier: z.string().trim().min(1, 'Email or mobile number is required'),
  }),
});

export const resetPasswordSchema = z.object({
  body: z.object({
    identifier: z.string().trim().min(1, 'Email or mobile number is required'),
    otp: z.string().regex(/^\d+$/, 'OTP must be numeric'),
    newPassword: z.string().min(6, 'New password must be at least 6 characters'),
  }),
});

export const changePasswordSchema = z.object({
  body: z.object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z.string().min(6, 'New password must be at least 6 characters'),
  }),
});

export const deactivateAccountSchema = z.object({
  body: z.object({
    action: z.enum(['deactivate', 'delete']).default('deactivate'),
  }),
});
