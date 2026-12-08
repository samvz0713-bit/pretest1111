import { z } from 'zod';
import { MAX_TICKETS } from './pricing';

export const CART_KEY = 'carnaval-gender-ticket-cart';
export const cartSchema = z.object({
  female: z.number().int().min(0).max(MAX_TICKETS),
  male: z.number().int().min(0).max(MAX_TICKETS),
});
export const pendingPixSchema = z.object({
  orderId: z.string().uuid(), accessToken: z.string().regex(/^[0-9a-f]{64}$/),
  total: z.number().nonnegative(), qr: z.string(), qrBase64: z.string(), expiresAt: z.string().datetime(),
});
export type PendingPix = z.infer<typeof pendingPixSchema>;
export const PIX_KEY = 'carnaval-pending-pix';
export function readCart(value: string | null) {
  try { return cartSchema.parse(JSON.parse(value ?? '{}')); }
  catch { return { female: 0, male: 0 }; }
}
