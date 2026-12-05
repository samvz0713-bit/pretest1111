import { createFileRoute } from '@tanstack/react-router';

// Mercado Pago payment notifications. The payload is untrusted: only the payment id
// is read, and the payment is re-fetched from Mercado Pago with the secret token.
export const Route = createFileRoute('/api/public/mercadopago-webhook')({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const url = new URL(request.url);
        let id = url.searchParams.get('data.id') ?? url.searchParams.get('id');
        try {
          const body = (await request.json()) as { data?: { id?: string | number }; type?: string };
          if (body?.data?.id != null) id = String(body.data.id);
        } catch { /* query-only notification */ }
        if (id) {
          const { fulfillFromProvider } = await import('@/lib/payments.server');
          try { await fulfillFromProvider(id); } catch (e) { console.error('Webhook fulfilment failed', e); }
        }
        return new Response('ok', { status: 200 });
      },
    },
  },
});
