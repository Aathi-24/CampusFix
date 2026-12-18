import { z } from 'zod';
import { ROLES } from '../utils/constants';

export const createStaffSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
    email: z.string().trim().email('Valid email is required').toLowerCase(),
    password: z.string().min(6, 'Password must be at least 6 characters').max(100),
    department: z.string().trim().min(2, 'Department is required').max(100),
    phone: z.string().trim().max(20).optional().or(z.literal('')),
    role: z.enum([ROLES.STAFF, ROLES.ADMIN]).default(ROLES.STAFF),
  }),
});

export const updateUserStatusSchema = z.object({
  params: z.object({
    id: z.string().min(1),
  }),
  body: z.object({
    isActive: z.boolean(),
  }),
});

export const updateUserSchema = z.object({
  params: z.object({
    id: z.string().min(1),
  }),
  body: z.object({
    name: z.string().trim().min(2).max(80).optional(),
    department: z.string().trim().min(2).max(100).optional(),
    phone: z.string().trim().max(20).optional().or(z.literal('')),
  }),
});
