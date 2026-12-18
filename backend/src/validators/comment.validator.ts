import { z } from 'zod';

export const createCommentSchema = z.object({
  params: z.object({
    id: z.string().min(1),
  }),
  body: z.object({
    message: z
      .string()
      .trim()
      .min(1, 'Comment message cannot be empty')
      .max(1500, 'Comment cannot exceed 1500 characters'),
    isInternal: z.boolean().optional().default(false),
  }),
});
