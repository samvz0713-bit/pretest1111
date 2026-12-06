import { createFileRoute } from '@tanstack/react-router';
import { TicketShop } from '@/components/TicketShop';
import { availabilityOptions } from '@/lib/availability';
export const Route = createFileRoute('/carrinho')({
  loader: ({ context }) => context.queryClient.ensureQueryData(availabilityOptions),
  head: () => ({ meta: [
    { title: 'Carrinho · Esquenta Pré Carnaval' },
    { name: 'description', content: 'Confira suas entradas e pague com Pix. Reserva de 15 minutos para o Esquenta Pré Carnaval.' },
    { property: 'og:title', content: 'Carrinho · Esquenta Pré Carnaval' },
    { property: 'og:description', content: 'Seu carrinho de entradas do Esquenta Pré Carnaval.' },
    { property: 'og:type', content: 'website' },
    { name: 'twitter:card', content: 'summary' },
  ] }),
  component: () => <TicketShop checkout />,
});
