import { createFileRoute } from '@tanstack/react-router';
import { authenticateCronRequest } from '@/integrations/supabase/cron-auth';
export const Route = createFileRoute('/api/public/expire-reservations')({
  server: { handlers: {
    POST: async ({ request }) => {
      const failure = await authenticateCronRequest(request);
      if (failure) return failure;
      const { reconcileExpiredReservations } = await import('@/lib/inventory.server');
      await reconcileExpiredReservations();
      return Response.json({ success: true });
    },
  } },
});
