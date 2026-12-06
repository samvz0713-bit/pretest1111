import { createFileRoute } from '@tanstack/react-router';
import { TicketShop } from '@/components/TicketShop';
import { availabilityOptions } from '@/lib/availability';

export const Route = createFileRoute("/ingressos")({
  loader: ({ context }) => context.queryClient.ensureQueryData(availabilityOptions),
  head: () => ({
    meta: [
      { title: "Ingressos · Esquenta Pré Carnaval" },
      { name: "description", content: "Compre seu ingresso avulso ou monte um combo: quanto mais gente, menor o valor por pessoa." },
      { property: "og:title", content: "Ingressos · Esquenta Pré Carnaval" },
      { property: "og:description", content: "Avulso R$ 45,00 e combo com desconto progressivo por pessoa." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <TicketShop />,
});

