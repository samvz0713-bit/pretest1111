import { afterEach, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  reconcile: vi.fn(), insert: vi.fn(), update: vi.fn(), eq: vi.fn(),
  orderId: '11111111-1111-4111-8111-111111111111',
  userId: '22222222-2222-4222-8222-222222222222',
}));

vi.mock('@tanstack/react-start', () => ({
  createServerFn: () => {
    const builder = {
      middleware: () => builder,
      inputValidator: () => builder,
      handler: (fn: (args: { data: unknown; context: { userId: string } }) => unknown) =>
        (options: { data: unknown }) => fn({ data: options.data, context: { userId: mocks.userId } }),
    };
    return builder;
  },
}));
vi.mock('@tanstack/react-start/server', () => ({ getRequest: () => new Request('https://tickets.example.test') }));
vi.mock('@/integrations/supabase/auth-middleware', () => ({ requireSupabaseAuth: {} }));
vi.mock('./inventory.server', () => ({ reconcileExpiredReservations: mocks.reconcile }));
vi.mock('@/integrations/supabase/client.server', () => ({
  supabaseAdmin: { from: () => ({
    insert: (row: unknown) => {
      mocks.insert(row);
      return { select: () => ({ single: async () => ({
        data: { id: mocks.orderId, reservation_expires_at: '2026-12-08T03:00:00.000Z' }, error: null,
      }) }) };
    },
    update: (row: unknown) => {
      mocks.update(row);
      return { eq: mocks.eq.mockResolvedValue({ error: null }) };
    },
  }) },
}));

import { createPixOrder } from './orders.functions';

afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); vi.clearAllMocks(); });

it('checkout creates only its own payment without reconciling other customers reservations', async () => {
  vi.stubEnv('MERCADO_PAGO_ACCESS_TOKEN', 'test-only');
  const request = vi.fn().mockResolvedValue(new Response(JSON.stringify({
    id: 123, point_of_interaction: { transaction_data: { qr_code: 'test-pix', qr_code_base64: '' } },
  }), { status: 200 }));
  vi.stubGlobal('fetch', request);

  const result = await createPixOrder({ data: {
    name: 'Test Buyer', phone: '11912345678', cpf: '12345678901', female: 1, male: 0,
  } });

  expect(result.orderId).toBe(mocks.orderId);
  expect(mocks.reconcile).not.toHaveBeenCalled();
  expect(mocks.insert).toHaveBeenCalledWith(expect.objectContaining({ user_id: mocks.userId, total: 45 }));
  expect(request).toHaveBeenCalledTimes(1);
  expect(request).toHaveBeenCalledWith('https://api.mercadopago.com/v1/payments', expect.objectContaining({ method: 'POST' }));
  expect(mocks.update).toHaveBeenCalledTimes(1);
  expect(mocks.eq).toHaveBeenCalledWith('id', mocks.orderId);
});