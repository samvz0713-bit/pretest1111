import { queryOptions } from '@tanstack/react-query';
import { getTicketAvailability } from './orders.functions';
export const availabilityOptions = queryOptions({
  queryKey: ['ticket-availability'], queryFn: () => getTicketAvailability(), refetchInterval: 15000,
});
