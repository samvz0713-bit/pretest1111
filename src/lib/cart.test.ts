import { describe, expect, it } from 'vitest';
import { readCart } from './cart';
import { orderTotal } from './pricing';
import { remainingEntries, reservationDeadline } from './inventory';

describe('Carrinho e reserva', () => {
  it('keeps one Feminino in the cart without using stock before payment', () => {
    expect(readCart('{"female":1,"male":0}')).toEqual({ female: 1, male: 0 });
    expect(orderTotal(1, 0)).toBe(45);
    expect(remainingEntries(0)).toBe(400);
  });
  it('keeps Feminino and Masculino quantities separate', () => {
    expect(readCart('{"female":2,"male":3}')).toEqual({ female: 2, male: 3 });
  });
  it('does not reclassify a legacy Avulso/Combo cart', () => {
    expect(readCart('{"avulso":2,"people":3}')).toEqual({ female: 0, male: 0 });
  });
  it('reserves one entry at payment and returns it after cancellation', () => {
    expect(remainingEntries(1)).toBe(399);
    expect(remainingEntries(0)).toBe(400);
  });
  it('sets the payment deadline exactly 15 minutes after reservation', () => {
    expect(reservationDeadline(Date.UTC(2026, 11, 5, 20, 0))).toBe('2026-12-05T20:15:00.000Z');
  });
  it('ignores invalid persisted cart quantities', () => {
    expect(readCart('{"female":-1,"male":0}')).toEqual({ female: 0, male: 0 });
    expect(readCart('broken')).toEqual({ female: 0, male: 0 });
  });
});
