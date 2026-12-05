import { createFileRoute } from '@tanstack/react-router';

// Mercado Pago payment notifications. The caller is verified with the x-signature HMAC,
// then the payment is re-fetched from Mercado Pago with the secret token.
export const Route = createFileRoute('/api/public/mercadopago-webhook')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const secret = process.env['MERCADO_PAGO_WEBHOOK_SECRET'];
        if (!secret) return new Response('not configured', { status: 503 });
        const url = new URL(request.url);
        const id = url.searchParams.get('data.id') ?? url.searchParams.get('id');
        if (!id || !/^\d{1,20}$/.test(id)) return new Response('ok', { status: 200 });
        const { verifyMercadoPagoSignature } = await import('@/lib/mp-signature.server');
        if (!verifyMercadoPagoSignature(request, id, secret)) return new Response('invalid signature', { status: 401 });
        const { fulfillFromProvider } = await import('@/lib/payments.server');
        try { await fulfillFromProvider(id); } catch (e) { console.error('Webhook fulfilment failed', e); }
        return new Response('ok', { status: 200 });
      },
    },
  },
});
