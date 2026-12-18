import { z } from 'zod';

export const SORTS = ['trending', 'newest', 'price-asc', 'price-desc', 'favorites'] as const;
export const FORMATS = ['print', 'digital', 'story', '3d'] as const;

export const listTemplatesQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  category: z.string().regex(/^[a-z0-9-]+$/).optional(),
  collection: z.string().regex(/^[a-z0-9-]+$/).optional(),
  format: z.enum(FORMATS).optional(),
  style: z.string().max(40).optional(),
  exclusive: z.stringbool().optional(),
  priceMin: z.coerce.number().int().min(0).optional(),
  priceMax: z.coerce.number().int().min(0).optional(),
  sort: z.enum(SORTS).default('trending'),
  page: z.coerce.number().int().min(1).max(500).default(1),
  limit: z.coerce.number().int().min(1).max(48).default(24),
});
export type ListTemplatesQuery = z.infer<typeof listTemplatesQuerySchema>;

export const slugParam = z.string().regex(/^[a-z0-9-]{1,120}$/);
export const idParam = z.string().min(1).max(64);
