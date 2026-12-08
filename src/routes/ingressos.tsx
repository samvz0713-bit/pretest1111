import { createFileRoute } from '@tanstack/react-router';
import { TicketShop } from '@/components/TicketShop';
import { availabilityOptions } from '@/lib/availability';

export const Route = createFileRoute("/ingressos")({
  loader: ({ context }) => context.queryClient.ensureQueryData(availabilityOptions),
  head: () => ({
    meta: [
      { title: "Ingressos · Esquenta Pré Carnaval" },
      { name: "description", content: "Escolha ingressos Feminino e Masculino para o Esquenta Pré Carnaval, a R$ 45,00 cada." },
      { property: "og:title", content: "Ingressos · Esquenta Pré Carnaval" },
      { property: "og:description", content: "Ingressos Feminino e Masculino a R$ 45,00 cada." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => <TicketShop />,
});

