import { createFileRoute } from '@tanstack/react-router';
import { TicketShop } from '@/components/TicketShop';
import { availabilityOptions } from '@/lib/availability';

export const Route = createFileRoute("/ingressos")({
  loader: ({ context }) => context.queryClient.ensureQueryData(availabilityOptions),
  head: () => ({
    meta: [
      { title: "Ingressos · Esquenta Pré Carnaval" },
      { name: "description", content: "Escolha ingressos Feminino (R$ 30,00) e Masculino (R$ 35,00) para o Esquenta Pré Carnaval." },
      { property: "og:title", content: "Ingressos · Esquenta Pré Carnaval" },
      { property: "og:description", content: "Feminino R$ 30,00 · Masculino R$ 35,00." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <TicketShop />,
});

