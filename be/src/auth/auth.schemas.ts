import { z } from 'zod';

const password = z
  .string()
  .min(8, 'Mật khẩu cần ít nhất 8 ký tự')
  .max(128)
  .refine((v) => /[A-Za-zÀ-ỹ]/.test(v) && /\d/.test(v), 'Mật khẩu cần có cả chữ và số');

const email = z.email('Email không hợp lệ').max(254).transform((v) => v.trim().toLowerCase());
const phone = z
  .string()
  .trim()
  .regex(/^(\+?84|0)\d{9,10}$/, 'Số điện thoại không hợp lệ');

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, 'Vui lòng nhập họ tên').max(100),
  email,
  password,
  phone: phone.optional(),
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({ email, password: z.string().min(1).max(128) });
export type LoginInput = z.infer<typeof loginSchema>;

export const tokenSchema = z.object({ token: z.string().min(16).max(200) });
export const forgotSchema = z.object({ email });
export const resetSchema = z.object({ token: z.string().min(16).max(200), password });

export const updateProfileSchema = z
  .object({
    fullName: z.string().trim().min(2).max(100),
    phone: phone.nullable(),
    locale: z.enum(['vi', 'en']),
  })
  .partial()
  .refine((v) => Object.keys(v).length > 0, 'Không có gì để cập nhật');
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

export const changePasswordSchema = z.object({ currentPassword: z.string().min(1).max(128), newPassword: password });

export const addressSchema = z.object({
  label: z.string().trim().max(40).optional(),
  recipient: z.string().trim().min(2).max(100),
  phone,
  line1: z.string().trim().min(3).max(200),
  line2: z.string().trim().max(200).optional(),
  ward: z.string().trim().max(100).optional(),
  district: z.string().trim().max(100).optional(),
  province: z.string().trim().min(2).max(100),
  postalCode: z.string().trim().max(12).optional(),
  isDefault: z.boolean().default(false),
});
export type AddressInput = z.infer<typeof addressSchema>;
