import { supabaseAdmin } from '@/integrations/supabase/client.server';

const MP = 'https://api.mercadopago.com/v1/payments';

const newCode = () =>
  'PR26-' + Array.from(crypto.getRandomValues(new Uint8Array(6)))
    .map((b) => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 32]).join('');

/**
 * Fulfils an order from Mercado Pago's own record of a payment, fetched with the
 * secret access token. Callers only supply an id; nothing they send is trusted.
 */
export async function fulfillFromProvider(paymentId: string) {
  const token = process.env['MERCADO_PAGO_ACCESS_TOKEN'];
  if (!token || !/^\d{1,20}$/.test(paymentId)) return;
  const res = await fetch(`${MP}/${paymentId}`, { headers: { Authorization: `Bearer ${token}` } });
  if (!res.ok) return;
  const p = (await res.json()) as {
    id?: number; status: string; external_reference?: string;
    transaction_amount?: number; currency_id?: string; payment_method_id?: string;
  };
  if (!p.external_reference || !/^[0-9a-f-]{36}$/i.test(p.external_reference)) return;
  const { data: o } = await supabaseAdmin.from('orders')
    .select('id, status, mp_payment_id, total').eq('id', p.external_reference).maybeSingle();
  if (!o || o.status !== 'pending') return;
  const matches = String(p.id) === paymentId && (!o.mp_payment_id || o.mp_payment_id === paymentId)
    && p.currency_id === 'BRL' && p.payment_method_id === 'pix'
    && Math.abs(Number(p.transaction_amount) - Number(o.total)) < 0.005;
  if (!matches) { console.error(`Mercado Pago payment mismatch for order ${o.id}`); return; }
  if (p.status === 'approved') {
    await supabaseAdmin.from('orders')
      .update({ status: 'paid', ticket_code: newCode(), paid_at: new Date().toISOString(), mp_payment_id: paymentId })
      .eq('id', o.id).eq('status', 'pending');
  } else if (['rejected', 'cancelled', 'expired'].includes(p.status)) {
    await supabaseAdmin.from('orders').update({ status: p.status }).eq('id', o.id).eq('status', 'pending');
  }
}
