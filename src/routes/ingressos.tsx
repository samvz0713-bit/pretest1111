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
  {
    name: "Pista",
    desc: "Acesso à pista e food trucks",
    price: 90,
    perks: [
      "Entrada na pista principal",
      "Food trucks abertos a noite toda",
      "Bar de bebidas à la carte",
      "Banheiros e guarda-volumes",
    ],
  },
  {
    name: "Premium",
    desc: "Pista + open bar + área lounge",
    price: 180,
    perks: [
      "Tudo da Pista incluído",
      "Open bar de cerveja, vodka, gin e refrigerantes",
      "Área lounge com sofás e mesas",
      "Banheiro exclusivo com fila menor",
    ],
  },
  {
    name: "VIP Camarote",
    desc: "Open bar premium, open food e vista privilegiada",
    price: 320,
    perks: [
      "Tudo do Premium incluído",
      "Camarote suspenso com vista para o palco",
      "Open bar premium e open food",
      "Entrada separada sem fila",
    ],
  },
];
const money = (v: number) => "R$ " + v.toFixed(2).replace(".", ",");
const fmtCpf = (s: string) =>
  s.replace(/\D/g, "").slice(0, 11)
    .replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d{1,2})$/, "$1-$2");

function Chev() {
  return (
    <svg className="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

function Tickets() {
  const [q, setQ] = useState([0, 0, 0]);
  const [open, setOpen] = useState([true, false, false]);
  const [cpf, setCpf] = useState("");
  const [code, setCode] = useState<string | null>(null);
  const total = q.reduce((s, n, i) => s + n * lots[i]!.price, 0);
  const toggle = (i: number) => setOpen((p) => p.map((v, j) => (j === i ? !v : v)));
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
        {lots.map((l, i) => {
          const id = "lot-" + i;
          const isOpen = !!open[i];
          return (
            <section className={"drawer" + (isOpen ? " open" : "")} key={l.name}>
              <h2 className="drawer-title">
                <button
                  type="button"
                  className="drawer-head"
                  aria-expanded={isOpen}
                  aria-controls={id}
                  onClick={() => toggle(i)}
                >
                  <span className="drawer-id">
                    <span className="drawer-name">{l.name}</span>
                    <span className="drawer-price">{money(l.price)}</span>
                  </span>
                  <span className="drawer-right">
                    {q[i] ? <span className="badge">{q[i]} selecionado{q[i]! > 1 ? "s" : ""}</span> : null}
                    <Chev />
                  </span>
                </button>
              </h2>
              <div className="drawer-body" id={id} role="region" aria-label={l.name} inert={!isOpen}>
                <div>
                  <div className="drawer-inner">
                    <p className="drawer-desc">{l.desc}</p>
                    <ul className="perks">
                      {l.perks.map((p) => <li key={p}>{p}</li>)}
                    </ul>
                    <div className="qty-row">
                      <span>Quantidade</span>
                      <div className="qty">
                        <button type="button" aria-label={`Menos ${l.name}`} onClick={() => change(i, -1)}>−</button>
                        <span>{q[i]}</span>
                        <button type="button" aria-label={`Mais ${l.name}`} onClick={() => change(i, 1)}>+</button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          );
        })}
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
