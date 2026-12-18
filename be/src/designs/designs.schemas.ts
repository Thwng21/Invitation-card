import { z } from 'zod';

export const idParam = z.string().regex(/^[a-z0-9]{20,32}$/, 'invalid id');

export const createDesignSchema = z.object({ templateId: idParam, title: z.string().trim().min(1).max(120).optional() });

/**
 * A save. Documents are validated against the domain schemas and the template's
 * lock rules in the service; here only the envelope is checked.
 */
export const saveDesignSchema = z
  .object({
    revision: z.number().int().positive(),
    title: z.string().trim().min(1).max(120).optional(),
    document: z.unknown().optional(),
    story: z.unknown().nullable().optional(),
    experience: z.unknown().nullable().optional(),
    /** Named checkpoint kept forever in the history. */
    checkpoint: z.string().trim().min(1).max(60).optional(),
  })
  .refine((v) => v.title || v.document !== undefined || v.story !== undefined || v.experience !== undefined || v.checkpoint, 'Không có gì để lưu');
export type SaveDesignInput = z.infer<typeof saveDesignSchema>;

export const listDesignsQuery = z.object({ status: z.enum(['DRAFT', 'FINAL', 'ARCHIVED']).optional() });
