import { describe, expect, it } from 'vitest';
import { orderTotal } from './pricing';

describe('Feminino and Masculino pricing', () => {
  it('charges R$ 30 for a Feminino ticket', () => {
    expect(orderTotal(1, 0)).toBe(30);
  });
  it('charges R$ 35 for a Masculino ticket', () => {
    expect(orderTotal(0, 1)).toBe(35);
  });
  it('adds each category at its own price', () => {
    expect(orderTotal(6, 4)).toBe(320);
  });
});
