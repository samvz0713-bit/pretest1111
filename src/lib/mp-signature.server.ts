import { createHmac, timingSafeEqual } from 'node:crypto';

/** Verifies Mercado Pago's x-signature header (HMAC-SHA256 over the documented manifest). */
export function verifyMercadoPagoSignature(request: Request, dataId: string, secret: string) {
  const sig = request.headers.get('x-signature') ?? '';
  const requestId = request.headers.get('x-request-id') ?? '';
  const parts = Object.fromEntries(sig.split(',').map((p) => p.trim().split('=') as [string, string]));
  const ts = parts['ts']; const v1 = parts['v1'];
  if (!ts || !v1 || !/^[0-9a-f]{64}$/i.test(v1)) return false;
  const manifest = `id:${dataId.toLowerCase()};request-id:${requestId};ts:${ts};`;
  const expected = createHmac('sha256', secret).update(manifest).digest();
  return timingSafeEqual(expected, Buffer.from(v1, 'hex'));
}
