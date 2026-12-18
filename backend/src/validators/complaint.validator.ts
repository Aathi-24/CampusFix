import { z } from 'zod';
import {
  COMPLAINT_CATEGORIES,
  COMPLAINT_PRIORITIES,
  COMPLAINT_STATUSES,
} from '../utils/constants';

export const createComplaintSchema = z.object({
  body: z.object({
    title: z.string().trim().min(5, 'Title must be at least 5 characters').max(150),
    description: z
      .string()
      .trim()
      .min(10, 'Description must be at least 10 characters')
      .max(2000),
    category: z.enum(COMPLAINT_CATEGORIES, {
      errorMap: () => ({ message: 'Please select a valid complaint category' }),
    }),
    location: z.string().trim().min(2, 'Building or location is required').max(120),
    room: z.string().trim().max(60).optional().or(z.literal('')),
    priority: z
      .enum([
        COMPLAINT_PRIORITIES.LOW,
        COMPLAINT_PRIORITIES.MEDIUM,
        COMPLAINT_PRIORITIES.HIGH,
        COMPLAINT_PRIORITIES.URGENT,
      ])
      .default(COMPLAINT_PRIORITIES.MEDIUM),
  }),
});

export const updateComplaintSchema = z.object({
  params: z.object({
    id: z.string().min(1),
  }),
  body: z.object({
    title: z.string().trim().min(5).max(150).optional(),
    description: z.string().trim().min(10).max(2000).optional(),
    category: z.enum(COMPLAINT_CATEGORIES).optional(),
    location: z.string().trim().min(2).max(120).optional(),
    room: z.string().trim().max(60).optional().or(z.literal('')),
    priority: z
      .enum([
        COMPLAINT_PRIORITIES.LOW,
        COMPLAINT_PRIORITIES.MEDIUM,
        COMPLAINT_PRIORITIES.HIGH,
        COMPLAINT_PRIORITIES.URGENT,
      ])
      .optional(),
  }),
});

export const assignComplaintSchema = z.object({
  params: z.object({
    id: z.string().min(1),
  }),
  body: z.object({
    staffId: z.string().min(1, 'Staff member ID is required'),
    note: z.string().trim().max(500).optional(),
  }),
});

export const updateStatusSchema = z.object({
  params: z.object({
    id: z.string().min(1),
  }),
  body: z.object({
    status: z.enum([
      COMPLAINT_STATUSES.OPEN,
      COMPLAINT_STATUSES.ASSIGNED,
      COMPLAINT_STATUSES.IN_PROGRESS,
      COMPLAINT_STATUSES.RESOLVED,
      COMPLAINT_STATUSES.CLOSED,
      COMPLAINT_STATUSES.REOPENED,
    ]),
    note: z.string().trim().max(500).optional(),
  }),
});

export const reopenComplaintSchema = z.object({
  params: z.object({
    id: z.string().min(1),
  }),
  body: z.object({
    reason: z.string().trim().min(5, 'Please provide a reason for reopening').max(500),
  }),
});

export const confirmComplaintSchema = z.object({
  params: z.object({
    id: z.string().min(1),
  }),
  body: z
    .object({
      note: z.string().trim().max(500).optional(),
    })
    .optional(),
});
