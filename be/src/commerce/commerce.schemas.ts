import { z } from 'zod';

export const idParam = z.string().regex(/^[a-z0-9]{20,32}$/, 'invalid id');
const code = z.string().regex(/^[a-z0-9-]{2,40}$/);

export const printSelectionSchema = z
  .object({
    PAPER: code.optional(),
    THICKNESS: code.optional(),
    SIZE: code.optional(),
    PRINT_METHOD: code.optional(),
    ENVELOPE: code.optional(),
    FINISHING: z.array(code).max(8).optional(),
  })
  .strict();

export const addCartItemSchema = z.object({
  productId: idParam,
  designId: idParam.optional(),
  quantity: z.number().int().min(1).max(5000),
  options: printSelectionSchema.optional(),
});

export const updateCartItemSchema = z
  .object({ quantity: z.number().int().min(1).max(5000).optional(), options: printSelectionSchema.optional() })
  .refine((v) => v.quantity !== undefined || v.options !== undefined, 'Không có gì để cập nhật');

export const couponSchema = z.object({ code: z.string().trim().min(2).max(40) });

export const providerSchema = z.enum(['VNPAY', 'MOMO', 'BANK_TRANSFER']);

export const checkoutSchema = z.object({
  provider: providerSchema,
  addressId: idParam.optional(),
  note: z.string().trim().max(500).optional(),
});

export const payOrderSchema = z.object({ provider: providerSchema });
export const orderCodeParam = z.string().regex(/^TM-[0-9A-Z-]{6,20}$/);

export const quoteSchema = z.object({ productId: idParam, quantity: z.number().int().min(1).max(5000), options: printSelectionSchema.optional() });
