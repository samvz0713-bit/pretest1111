export const FEMALE_PRICE = 30;
export const MALE_PRICE = 35;
export const MAX_TICKETS = 40;

export function orderTotal(female: number, male: number) {
  return female * FEMALE_PRICE + male * MALE_PRICE;
}
