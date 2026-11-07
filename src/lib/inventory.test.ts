import { describe, expect, it } from 'vitest';
import { remainingEntries, requestedEntries, reservationDeadline } from './inventory';

describe('Ticket stock rules', () => {
  it('provides 350 shared entries and never reports negative stock', () => {
    expect(remainingEntries(0)).toBe(350);
    expect(remainingEntries(349)).toBe(1);
    expect(remainingEntries(350)).toBe(0);
    expect(remainingEntries(351)).toBe(0);
  });
  it('counts each Avulso and each Combo person as one entry', () => {
    expect(requestedEntries(2, 6)).toBe(8);
  });
  it('reserves unpaid entries for exactly 15 minutes', () => {
    const now = Date.UTC(2026, 10, 7, 6, 0);
    expect(reservationDeadline(now)).toBe('2026-11-07T06:15:00.000Z');
  });
});