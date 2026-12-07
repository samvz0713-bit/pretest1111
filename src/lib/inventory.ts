export const TICKET_CAPACITY = 400;
export const RESERVATION_MINUTES = 15;
export const RESERVATION_MS = RESERVATION_MINUTES * 60 * 1000;

export function requestedEntries(avulso: number, people: number) {
  return avulso + people;
}

export function remainingEntries(used: number) {
  return Math.max(0, TICKET_CAPACITY - used);
}

export function reservationDeadline(now: number) {
  return new Date(now + RESERVATION_MS).toISOString();
}