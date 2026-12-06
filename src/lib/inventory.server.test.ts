import { beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ update: vi.fn(), rows: [{ id: 'reservation', mp_payment_id: 'payment' }] }));
vi.mock('@/integrations/supabase/client.server', () => ({
  supabaseAdmin: { from: () => ({
    select: () => ({ eq: () => ({ eq: () => ({ lte: () => ({ limit: async () => ({ data: mocks.rows }) }) }) }) }),
    update: (value: unknown) => { mocks.update(value); return { eq: () => ({ eq: async () => ({ error: null }) }) }; },
  }) },
}));
import { reconcileExpiredReservations } from './inventory.server';

describe('Expired Pix stock release', () => {
  beforeEach(() => { vi.stubEnv('MERCADO_PAGO_ACCESS_TOKEN', 'test-only'); mocks.update.mockClear(); vi.unstubAllGlobals(); });
  it('releases entries only after the unpaid Pix is confirmed cancelled', async () => {
    const request = vi.fn().mockResolvedValueOnce({ ok: true, json: async () => ({ status: 'pending' }) })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ status: 'cancelled' }) });
    vi.stubGlobal('fetch', request);
    await reconcileExpiredReservations();
    expect(request.mock.calls[1]?.[1]).toMatchObject({ method: 'PUT', body: '{"status":"cancelled"}' });
    expect(mocks.update).toHaveBeenCalledWith({ status: 'expired' });
    expect(mocks.update).toHaveBeenCalledTimes(1);
  });
  it('does not release stock for an approved payment at the deadline', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => ({ status: 'approved' }) }));
    await reconcileExpiredReservations();
    expect(mocks.update).not.toHaveBeenCalled();
  });
  it('does not release stock if cancellation cannot be confirmed', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce({ ok: true, json: async () => ({ status: 'pending' }) })
      .mockResolvedValueOnce({ ok: false }));
    await reconcileExpiredReservations();
    expect(mocks.update).not.toHaveBeenCalled();
  });
});