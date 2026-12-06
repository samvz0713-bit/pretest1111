import { describe, expect, it } from 'vitest';
import { readCart } from './cart';
import { orderTotal } from './pricing';
import { remainingEntries, reservationDeadline } from './inventory';

describe('Carrinho e reserva', () => {
  it('keeps one Avulso in the cart without using stock before payment', () => {
    expect(readCart('{"avulso":1,"people":0}')).toEqual({ avulso: 1, people: 0 });
    expect(orderTotal(1, 0)).toBe(45);
    expect(remainingEntries(0)).toBe(350);
  });
  it('reserves one entry at payment and returns it after cancellation', () => {
    expect(remainingEntries(1)).toBe(349);
    expect(remainingEntries(0)).toBe(350);
  });
  it('sets the payment deadline exactly 15 minutes after reservation', () => {
    expect(reservationDeadline(Date.UTC(2026, 11, 5, 20, 0))).toBe('2026-12-05T20:15:00.000Z');
  });
  it('ignores invalid persisted cart quantities', () => {
    expect(readCart('{"avulso":-1,"people":0}')).toEqual({ avulso: 0, people: 0 });
    expect(readCart('broken')).toEqual({ avulso: 0, people: 0 });
  });
});
