import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Nav } from "@/components/Nav";
import { supabase } from "@/integrations/supabase/client";
import { useUser } from "@/hooks/use-session";
import { listMyOrders } from "@/lib/orders.functions";

export const Route = createFileRoute("/_authenticated/conta")({
  head: () => ({
    meta: [
      { title: "Minha conta · Esquenta Pré Carnaval" },
      { name: "description", content: "Seus ingressos e histórico de compras do Esquenta Pré Carnaval." },
      { property: "og:title", content: "Minha conta · Esquenta Pré Carnaval" },
      { property: "og:description", content: "Histórico de compras e códigos de ingresso." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Account,
});

const money = (v: number) => "R$ " + v.toFixed(2).replace(".", ",");
const STATUS: Record<string, string> = {
  paid: "Pago", pending: "Aguardando Pix", failed: "Falhou",
  rejected: "Recusado", cancelled: "Cancelado", expired: "Cancelado — prazo Pix encerrado",
};

function Account() {
  const user = useUser();
  const nav = useNavigate();
  const fn = useServerFn(listMyOrders);
  const { data, isLoading } = useQuery({ queryKey: ["my-orders"], queryFn: () => fn(), refetchInterval: 15000 });

  return (
    <>
      <Nav />
      <main className="tk">
        <h1>Minha conta</h1>
        <p className="sub">{user?.email}</p>
        <h2 style={{ marginTop: 24 }}>Histórico de compras</h2>
        {isLoading ? <p className="note">Carregando…</p> : !data?.length ? (
          <p className="note">Você ainda não comprou ingressos. <Link to="/ingressos">Comprar agora</Link></p>
        ) : (
          <ul className="orders">
            {data.map((o) => (
              <li key={o.id} className="ok">
                <div className="total">
                  <span>{new Date(o.created_at).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}</span>
                  <b>{money(Number(o.total))}</b>
                </div>
                <p>
                  {o.female_qty !== null && o.male_qty !== null ? <>
                    {o.female_qty > 0 && `${o.female_qty} feminino${o.female_qty > 1 ? "s" : ""}`}
                    {o.female_qty > 0 && o.male_qty > 0 && " + "}
                    {o.male_qty > 0 && `${o.male_qty} masculino${o.male_qty > 1 ? "s" : ""}`}
                  </> : <>
                    {o.avulso_qty > 0 && `${o.avulso_qty} avulso${o.avulso_qty > 1 ? "s" : ""}`}
                    {o.avulso_qty > 0 && o.combo_people > 0 && " + "}
                    {o.combo_people > 0 && `combo de ${o.combo_people} pessoa${o.combo_people > 1 ? "s" : ""}`}
                  </>}
                  {" · "}<b>{STATUS[o.status] ?? o.status}</b>
                </p>
                {o.ticket_code && <div className="code">{o.ticket_code}</div>}
              </li>
            ))}
          </ul>
        )}
        <button type="button" className="btn" style={{ width: "100%", marginTop: 24 }}
          onClick={async () => { await supabase.auth.signOut(); void nav({ to: "/" }); }}>
          Sair
        </button>
      </main>
    </>
  );
}
