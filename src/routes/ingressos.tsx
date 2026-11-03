import { createFileRoute } from "@tanstack/react-router";
import { useState, type FormEvent } from "react";
import { Nav } from "@/components/Nav";

export const Route = createFileRoute("/ingressos")({
  head: () => ({
    meta: [
      { title: "Ingressos · Pré Réveillon 2026" },
      { name: "description", content: "Compre seus ingressos Pista, Premium ou VIP Camarote para o Pré Reveillon 2026." },
      { property: "og:title", content: "Ingressos · Pré Réveillon 2026" },
      { property: "og:description", content: "Pista R$ 90, Premium R$ 180, VIP Camarote R$ 320." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Tickets,
});

const lots = [
  { name: "Pista", desc: "Acesso à pista e food trucks", price: 90 },
  { name: "Premium", desc: "Pista + open bar + área lounge", price: 180 },
  { name: "VIP Camarote", desc: "Open bar premium, open food e vista privilegiada", price: 320 },
];
const money = (v: number) => "R$ " + v.toFixed(2).replace(".", ",");
const fmtCpf = (s: string) =>
  s.replace(/\D/g, "").slice(0, 11)
    .replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d{1,2})$/, "$1-$2");

function Tickets() {
  const [q, setQ] = useState([0, 0, 0]);
  const [cpf, setCpf] = useState("");
  const [code, setCode] = useState<string | null>(null);
  const total = q.reduce((s, n, i) => s + n * lots[i]!.price, 0);
  const change = (i: number, d: number) =>
    setQ((p) => p.map((n, j) => (j === i ? Math.max(0, Math.min(10, n + d)) : n)));
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!q.some((n) => n > 0)) return alert("Escolha pelo menos um ingresso.");
    setCode("PR26-" + Math.random().toString(36).slice(2, 8).toUpperCase());
  };

  return (
    <>
      <Nav />
      <main className="tk">
        <h1>Ingressos</h1>
        <p className="sub">Pré Reveillon · 30/12/2026 · Espaço Aurora · 22h</p>
        {lots.map((l, i) => (
          <div className="card lot" key={l.name}>
            <div><h3>{l.name}</h3><small>{l.desc}</small><div className="price">{money(l.price)}</div></div>
            <div className="qty">
              <button type="button" aria-label={`Menos ${l.name}`} onClick={() => change(i, -1)}>−</button>
              <span>{q[i]}</span>
              <button type="button" aria-label={`Mais ${l.name}`} onClick={() => change(i, 1)}>+</button>
            </div>
          </div>
        ))}
        {code ? (
          <div className="ok">
            <h2>Compra confirmada! 🎆</h2>
            <p>Seu código de ingresso:</p>
            <div className="code">{code}</div>
            <p className="note">Enviaremos os detalhes para o seu e-mail. Nos vemos na virada!</p>
          </div>
        ) : (
          <form onSubmit={submit}>
            <label htmlFor="nm">Nome completo</label><input id="nm" required autoComplete="name" />
            <label htmlFor="em">E-mail</label><input id="em" type="email" required autoComplete="email" />
            <label htmlFor="cp">CPF</label>
            <input id="cp" required inputMode="numeric" maxLength={14} placeholder="000.000.000-00" value={cpf} onChange={(e) => setCpf(fmtCpf(e.target.value))} />
            <div className="total"><span>Total</span><b>{money(total)}</b></div>
            <button className="btn" type="submit" style={{ width: "100%" }}>Finalizar compra</button>
            <p className="note">Demonstração: nenhum pagamento real é processado nesta página.</p>
          </form>
        )}
      </main>
    </>
  );
}
