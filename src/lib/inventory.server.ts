import { supabaseAdmin } from '@/integrations/supabase/client.server';

const MP = 'https://api.mercadopago.com/v1/payments';
const terminal = ['rejected', 'cancelled', 'expired'];

export async function reconcileExpiredReservations() {
  const token = process.env['MERCADO_PAGO_ACCESS_TOKEN'];
  if (!token) return;
  const { data } = await supabaseAdmin.from('orders')
    .select('id, mp_payment_id')
    .eq('status', 'pending').eq('inventory_managed', true)
    .lte('reservation_expires_at', new Date().toISOString()).limit(50);
  await Promise.all((data ?? []).map(async (order) => {
    try {
      const headers = { Authorization: `Bearer ${token}` };
      let paymentId = order.mp_payment_id;
      if (!paymentId) {
        // Recover payments whose creation response or database save was interrupted.
        const search = await fetch(`${MP}/search?external_reference=${encodeURIComponent(order.id)}`, { headers });
        if (!search.ok) return;
        const found = await search.json() as { results?: { id: number }[] };
        const recovered = found.results?.[0];
        if (!recovered) return; // Absence is not proof that the provider never created it.
        paymentId = String(recovered.id);
        await supabaseAdmin.from('orders').update({ mp_payment_id: paymentId }).eq('id', order.id);
      }
      const response = await fetch(`${MP}/${paymentId}`, { headers });
      if (!response.ok) return;
      let payment = await response.json() as { status: string };
      if (payment.status === 'pending') {
        const cancel = await fetch(`${MP}/${paymentId}`, {
          method: 'PUT', headers: { ...headers, 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: 'cancelled' }),
        });
        if (!cancel.ok) return;
        payment = await cancel.json() as { status: string };
      }
      if (payment.status === 'approved') {
        const { fulfillFromProvider } = await import('./payments.server');
        await fulfillFromProvider(paymentId);
        return;
      }
      if (terminal.includes(payment.status)) {
        await supabaseAdmin.from('orders').update({ status: 'expired' })
          .eq('id', order.id).eq('status', 'pending');
      }
    } catch { /* Keep stock reserved when provider confirmation is unavailable. */ }
  }));
}