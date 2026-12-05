import { createFileRoute, Link } from "@tanstack/react-router";
import { useUser } from "@/hooks/use-session";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useServerFn } from "@tanstack/react-start";
import { queryOptions, useSuspenseQuery } from '@tanstack/react-query';
import { AVULSO_PRICE, MAX_AVULSO, MAX_COMBO, TIERS, nextTier, tierFor } from "@/lib/pricing";
import { checkOrder, createPixOrder, getTicketAvailability } from "@/lib/orders.functions";
import { Nav } from "@/components/Nav";
import { Button } from '@/components/ui/button';

const availabilityOptions = queryOptions({
  queryKey: ['ticket-availability'], queryFn: () => getTicketAvailability(), refetchInterval: 15000,
});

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
  component: Tickets,
});

const money = (v: number) => "R$ " + v.toFixed(2).replace(".", ",");
const fmtCpf = (s: string) =>
  s.replace(/\D/g, "").slice(0, 11)
    .replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d)/, "$1.$2").replace(/(\d{3})(\d{1,2})$/, "$1-$2");
const fmtPhone = (s: string) => {
  const d = s.replace(/\D/g, "").slice(0, 11);
  if (d.length < 3) return d;
  const rest = d.slice(2);
  return `(${d.slice(0, 2)}) ` + (rest.length > 8
    ? rest.replace(/(\d{5})(\d)/, "$1-$2")
    : rest.replace(/(\d{4})(\d)/, "$1-$2"));
};


const AVULSO_PERKS = [
  "Entrada na pista principal",
  "Food trucks abertos a noite toda",
  "Bar de bebidas à la carte",
  "Banheiros e guarda-volumes",
];

function Chev() {
  return (
    <svg className="chev" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4"
      strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

function Drawer(props: {
  i: number; name: string; priceLabel: string; badge: string | null;
  open: boolean; onToggle: () => void; children: ReactNode;
}) {
  const id = "lot-" + props.i;
  return (
    <section className={"drawer" + (props.open ? " open" : "")}>
      <h2 className="drawer-title">
        <button type="button" className="drawer-head" aria-expanded={props.open} aria-controls={id} onClick={props.onToggle}>
          <span className="drawer-id">
            <span className="drawer-name">{props.name}</span>
            <span className="drawer-price">{props.priceLabel}</span>
          </span>
          <span className="drawer-right">
            {props.badge ? <span className="badge">{props.badge}</span> : null}
            <Chev />
          </span>
        </button>
      </h2>
      <div className="drawer-body" id={id} role="region" aria-label={props.name} inert={!props.open}>
        <div>
          <div className="drawer-inner">{props.children}</div>
        </div>
      </div>
    </section>
  );
}

function Tickets() {
  const { data: stock, refetch: refreshStock } = useSuspenseQuery(availabilityOptions);
  const [q, setQ] = useState(0);
  const [people, setPeople] = useState(0);
  const [open, setOpen] = useState([true, false]);
  const [cpf, setCpf] = useState("");
  const [phone, setPhone] = useState("");

  const [name, setName] = useState("");
  const [code, setCode] = useState<string | null>(null);
  const [pix, setPix] = useState<{ orderId: string; accessToken: string; total: number; qr: string; qrBase64: string; expiresAt: string } | null>(null);
  const [now, setNow] = useState(0);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const user = useUser();
  const createFn = useServerFn(createPixOrder);
  const checkFn = useServerFn(checkOrder);

  useEffect(() => {
    if (!pix) return;
    setNow(Date.now());
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [pix]);

  useEffect(() => {
    if (!pix || code) return;
    const t = setInterval(async () => {
      try {
        const r = await checkFn({ data: { orderId: pix.orderId, accessToken: pix.accessToken } });
        if (r.status === "paid" && r.code) setCode(r.code);
        else if (r.status !== "pending") { setErr(r.status === 'expired' ? 'Sua reserva de 15 minutos expirou. Selecione as entradas novamente.' : "O pagamento não foi concluído. Tente de novo."); setPix(null); void refreshStock(); }
      } catch { /* tenta de novo no próximo ciclo */ }
    }, 5000);
    return () => clearInterval(t);
  }, [pix, code, checkFn, refreshStock]);

  const basePrice = TIERS[0]?.price ?? AVULSO_PRICE;
  const unit = people > 0 ? tierFor(people).price : basePrice;
  const comboTotal = people * unit;
  const total = q * AVULSO_PRICE + comboTotal;
  const saved = people * (basePrice - unit);
  const soldOut = stock.available === 0;
  const overStock = q + people > stock.available;
  const secondsLeft = pix ? Math.max(0, Math.ceil((Date.parse(pix.expiresAt) - now) / 1000)) : 0;
  const countdown = `${Math.floor(secondsLeft / 60).toString().padStart(2, '0')}:${(secondsLeft % 60).toString().padStart(2, '0')}`;
  const next = nextTier(people);
  const missing = next ? next.min - people : 0;

  const toggle = (i: number) => setOpen((p) => p.map((v, j) => (j === i ? !v : v)));
  const setPeopleTo = (n: number) => setPeople(Math.max(0, Math.min(MAX_COMBO, stock.available - q, n)));
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (q === 0 && people === 0) return setErr("Escolha pelo menos um ingresso.");
    if (soldOut || overStock) return setErr('Não há entradas suficientes disponíveis.');
    if (!user) return setErr('Entre na sua conta para finalizar a compra.');
    setBusy(true); setErr(null);
    try {
      setPix(await createFn({ data: { name, phone, cpf, avulso: q, people } }));
      void refreshStock();
    } catch (e2) {
      setErr(e2 instanceof Error ? e2.message : "Não foi possível gerar o Pix.");
      void refreshStock();
    } finally { setBusy(false); }
  };

  return (
    <>
      <Nav />
      <main className="tk">
        <h1>Ingressos</h1>
        <p className="sub">Esquenta Pré Carnaval · 30/01/2027 · Espaço Aurora · 20h às 3h</p>
        <p className="keep" role="status">{soldOut ? <b>Ingressos esgotados no momento</b> : <b>{stock.available} entradas disponíveis</b>}</p>
        {soldOut && <p className="note">Entradas podem voltar a ficar disponíveis quando reservas não pagas expirarem.</p>}

        <Drawer
          i={0}
          name="Avulso"
          priceLabel={money(AVULSO_PRICE)}
          badge={q ? `${q} selecionado${q > 1 ? "s" : ""}` : null}
          open={!!open[0]}
          onToggle={() => toggle(0)}
        >
          <p className="drawer-desc">Acesso à pista e food trucks</p>
          <ul className="perks">{AVULSO_PERKS.map((p) => <li key={p}>{p}</li>)}</ul>
          <div className="qty-row">
            <span>Quantidade</span>
            <div className="qty">
              <button type="button" aria-label="Menos Avulso" onClick={() => setQ(Math.max(0, q - 1))}>−</button>
              <span>{q}</span>
              <Button variant="ghost" size="icon" type="button" aria-label="Mais Avulso" disabled={!!pix || !!code || q >= MAX_AVULSO || q + people >= stock.available} onClick={() => setQ(Math.min(MAX_AVULSO, stock.available - people, q + 1))}>+</Button>
            </div>
          </div>
        </Drawer>

        <Drawer
          i={1}
          name="Combo"
          priceLabel={people > 0 ? `${money(unit)} por pessoa` : "Quanto mais gente, menos por pessoa"}
          badge={people ? `${people} pessoa${people > 1 ? "s" : ""}` : null}
          open={!!open[1]}
          onToggle={() => toggle(1)}
        >
          <p className="drawer-desc">
            Junte a turma: adicione quantas pessoas quiser e o valor por pessoa cai a cada grupo maior.
          </p>
          <ul className="tiers">
            {TIERS.map((t) => {
              const active = people > 0 && tierFor(people).min === t.min;
              return (
                <li key={t.label} className={active ? "active" : ""}>
                  <span>{t.label}</span>
                  <b>{money(t.price)} <small>cada</small></b>
                </li>
              );
            })}
          </ul>
          <div className="qty-row">
            <span>Pessoas no combo</span>
            <div className="qty">
              <button type="button" aria-label="Menos pessoas no combo" onClick={() => setPeopleTo(people - 1)}>−</button>
              <span>{people}</span>
              <Button variant="ghost" size="icon" type="button" aria-label="Mais pessoas no combo" disabled={!!pix || !!code || people >= MAX_COMBO || q + people >= stock.available} onClick={() => setPeopleTo(people + 1)}>+</Button>
            </div>
          </div>
          {people > 0 && (
            <div className="combo-read">
              <p className="line">
                {money(unit)} <span>por pessoa · {money(comboTotal)} no total</span>
              </p>
              {saved > 0 && <p className="save">Você economiza {money(saved)} em relação ao valor de {money(basePrice)} por pessoa.</p>}
              {next && (
                <button type="button" className="hint" disabled={!!pix || !!code || next.min + q > stock.available} onClick={() => setPeopleTo(next.min)}>
                  Faltam {missing} {missing === 1 ? "pessoa" : "pessoas"} para cada uma sair por {money(next.price)} — toque para fechar {next.min}.
                </button>
              )}
            </div>
          )}
        </Drawer>

        {code ? (
          <div className="ok">
            <h2>Compra confirmada! 🎆</h2>
            <p>Seu código de ingresso:</p>
            <div className="code">{code}</div>
            <p className="keep">
              <span aria-hidden="true">🎫</span>
              <span><b>Guarde este código</b>, pois ele é a sua entrada para 2027.</span>
            </p>
            <p className="note">Enviaremos os detalhes para o seu telefone. Nos vemos na virada!</p>
          </div>
        ) : pix ? (
          <div className="ok pix">
            <h2>Pague com Pix</h2>
            <p>Total: <b>{money(pix.total)}</b></p>
            <p className="keep" role="status">{secondsLeft > 0 ? <>Entradas reservadas por <b>{countdown}</b></> : <b>Prazo encerrado. Verificando o pagamento…</b>}</p>
            {secondsLeft > 0 && <>
            {pix.qrBase64 && <img className="pix-qr" src={`data:image/png;base64,${pix.qrBase64}`} alt="QR Code Pix" />}
            <p>Ou copie o código Pix:</p>
            <textarea className="pix-code" readOnly value={pix.qr} rows={3} />
            <button type="button" className="btn" style={{ width: "100%" }}
              onClick={() => { void navigator.clipboard.writeText(pix.qr); setCopied(true); }}>
              {copied ? "Código copiado!" : "Copiar código Pix"}
            </button>
            </>}
            <p className="note">Aguardando pagamento… esta tela muda sozinha assim que o Pix for confirmado.</p>
          </div>
        ) : (
          <form onSubmit={submit}>
            <label htmlFor="nm">Nome completo</label>
            <input id="nm" required autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
            <label htmlFor="tel">Telefone</label>
            <input id="tel" type="tel" required inputMode="tel" autoComplete="tel" maxLength={15}
              placeholder="(11) 91234-5678" value={phone} onChange={(e) => setPhone(fmtPhone(e.target.value))} />

            <label htmlFor="cp">CPF</label>
            <input id="cp" required inputMode="numeric" maxLength={14} placeholder="000.000.000-00" value={cpf} onChange={(e) => setCpf(fmtCpf(e.target.value))} />
            <div className="total"><span>Total</span><b>{money(total)}</b></div>
            {err && <p className="refund" role="alert"><span>{err}</span></p>}
            {!user && <p className="note">Para comprar, <Link to="/auth">entre ou crie sua conta</Link>. O ingresso fica salvo em "Minha conta".</p>}
            {overStock && !soldOut && <p className="note" role="alert">Restam apenas {stock.available} entradas. Reduza a quantidade selecionada.</p>}
            <Button className="btn w-full" type="submit" disabled={busy || soldOut || overStock || q + people === 0}>
              {busy ? "Gerando Pix…" : soldOut ? 'Ingressos esgotados' : "Finalizar compra"}
            </Button>
            <p className="refund">
              <span aria-hidden="true">⚠️</span>
              <span><b>Não aceitamos reembolso.</b> Depois de finalizar a compra, o valor pago não é devolvido.</span>
            </p>
            <p className="note">Pagamento via Pix processado pelo Mercado Pago.</p>
          </form>
        )}
      </main>
    </>
  );
}
