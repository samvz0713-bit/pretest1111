export const TICKET_PRICE = 45;
export const MAX_TICKETS = 40;

export function orderTotal(female: number, male: number) {
  return (female + male) * TICKET_PRICE;
}
