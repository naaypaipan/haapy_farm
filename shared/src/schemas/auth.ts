import { z } from 'zod';
import { USER_ROLES } from '../types/auth.js';

export const loginSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(2, 'กรุณากรอกชื่อผู้ใช้ อีเมล หรือเบอร์โทรศัพท์'),
  password: z
    .string()
    .min(6, 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร'),
});

export const createUserSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, 'ชื่อผู้ใช้ต้องมีอย่างน้อย 3 ตัวอักษร')
    .max(32, 'ชื่อผู้ใช้ต้องไม่เกิน 32 ตัวอักษร')
    .regex(/^[a-zA-Z0-9._-]+$/, 'ใช้ได้เฉพาะตัวอักษรภาษาอังกฤษ ตัวเลข และ . _ -'),
  fullName: z
    .string()
    .trim()
    .min(2, 'กรุณากรอกชื่อ-นามสกุล')
    .max(100),
  email: z
    .string()
    .trim()
    .email('รูปแบบอีเมลไม่ถูกต้อง')
    .optional()
    .or(z.literal('')),
  phone: z
    .string()
    .trim()
    .max(20)
    .optional()
    .or(z.literal('')),
  password: z
    .string()
    .min(6, 'รหัสผ่านต้องมีอย่างน้อย 6 ตัวอักษร')
    .max(100),
  role: z.enum(USER_ROLES),
  assignedBarnIds: z.array(z.string()).default([]),
});

export const updateUserSchema = z.object({
  fullName: z.string().trim().min(2).max(100).optional(),
  email: z.string().trim().email('รูปแบบอีเมลไม่ถูกต้อง').optional().or(z.literal('')),
  phone: z.string().trim().max(20).optional().or(z.literal('')),
  role: z.enum(USER_ROLES).optional(),
  assignedBarnIds: z.array(z.string()).optional(),
  isActive: z.boolean().optional(),
});

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(6, 'กรุณากรอกรหัสผ่านเดิม'),
  newPassword: z.string().min(6, 'รหัสผ่านใหม่ต้องมีอย่างน้อย 6 ตัวอักษร').max(100),
});

export const resetPasswordSchema = z.object({
  newPassword: z.string().min(6, 'รหัสผ่านใหม่ต้องมีอย่างน้อย 6 ตัวอักษร').max(100),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type ChangePasswordInput = z.infer<typeof changePasswordSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

