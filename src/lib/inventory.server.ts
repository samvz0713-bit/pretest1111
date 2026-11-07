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
    // A missing provider id might mean creation is still in flight. Never release blindly.
    if (!order.mp_payment_id) return;
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const response = await fetch(`${MP}/${order.mp_payment_id}`, { headers });
      if (!response.ok) return;
      let payment = await response.json() as { status: string };
      if (payment.status === 'pending') {
        const cancel = await fetch(`${MP}/${order.mp_payment_id}`, {
          method: 'PUT', headers: { ...headers, 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: 'cancelled' }),
        });
        if (!cancel.ok) return;
        payment = await cancel.json() as { status: string };
      }
      // Approved payments stay reserved until checkOrder issues their ticket.
      if (terminal.includes(payment.status)) {
        await supabaseAdmin.from('orders').update({ status: 'expired' })
          .eq('id', order.id).eq('status', 'pending');
      }
    } catch { /* Keep stock reserved when provider confirmation is unavailable. */ }
  }));
}