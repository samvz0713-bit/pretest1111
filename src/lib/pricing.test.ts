import { describe, expect, it } from 'vitest';
import { orderTotal } from './pricing';

describe('Feminino and Masculino pricing', () => {
  it('charges R$ 45 for a Feminino ticket', () => {
    expect(orderTotal(1, 0)).toBe(45);
  });
  it('charges R$ 45 for a Masculino ticket', () => {
    expect(orderTotal(0, 1)).toBe(45);
  });
  it('has no Combo discount for a larger mixed purchase', () => {
    expect(orderTotal(6, 4)).toBe(450);
  });
});
