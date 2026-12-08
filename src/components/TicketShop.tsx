import { Link, useNavigate } from "@tanstack/react-router";
import { useUser } from "@/hooks/use-session";
import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useSuspenseQuery } from '@tanstack/react-query';
import { FEMALE_PRICE, MALE_PRICE, MAX_TICKETS, orderTotal } from "@/lib/pricing";
import { checkOrder, createPixOrder } from "@/lib/orders.functions";
import { availabilityOptions } from '@/lib/availability';
import { CART_KEY, PIX_KEY, readCart, pendingPixSchema, type PendingPix } from '@/lib/cart';
import { Nav } from "@/components/Nav";
import { Button } from '@/components/ui/button';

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


const TICKET_PERKS = [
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
        <Button variant="ghost" type="button" className="drawer-head" aria-expanded={props.open} aria-controls={id} onClick={props.onToggle}>
          <span className="drawer-id">
            <span className="drawer-name">{props.name}</span>
            <span className="drawer-price">{props.priceLabel}</span>
          </span>
          <span className="drawer-right">
            {props.badge ? <span className="badge">{props.badge}</span> : null}
            <Chev />
          </span>
        </Button>
      </h2>
      <div className="drawer-body" id={id} role="region" aria-label={props.name} inert={!props.open}>
        <div>
          <div className="drawer-inner">{props.children}</div>
        </div>
      </div>
    </section>
  );
}

export function TicketShop({ checkout = false }: { checkout?: boolean }) {
  const navigate = useNavigate();
  const [ready, setReady] = useState(false);
  const { data: stock, refetch: refreshStock } = useSuspenseQuery(availabilityOptions);
  const [female, setFemale] = useState(0);
  const [male, setMale] = useState(0);
  const [open, setOpen] = useState([true, false]);
  const [cpf, setCpf] = useState("");
  const [phone, setPhone] = useState("");

  const [name, setName] = useState("");
  const [code, setCode] = useState<string | null>(null);
  const [pix, setPix] = useState<PendingPix | null>(null);
  const [now, setNow] = useState(0);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const user = useUser();
  const createFn = useServerFn(createPixOrder);
  const checkFn = useServerFn(checkOrder);

  useEffect(() => {
    try {
      const cart = readCart(localStorage.getItem(CART_KEY));
      setFemale(cart.female); setMale(cart.male);
      if (checkout) {
        const stored = sessionStorage.getItem(PIX_KEY);
        if (stored) {
          const result = pendingPixSchema.safeParse(JSON.parse(stored));
          if (result.success) { setNow(Date.now()); setPix(result.data); }
        }
      }
    } catch { /* Storage can be unavailable in private browsing. */ }
    setReady(true);
  }, [checkout]);

  useEffect(() => {
    if (!ready || !checkout || pix || code) return;
    try { localStorage.setItem(CART_KEY, JSON.stringify({ female, male })); } catch { /* Keep in memory. */ }
  }, [ready, checkout, female, male, pix, code]);

  const addToCart = () => {
    try { localStorage.setItem(CART_KEY, JSON.stringify({ female, male })); }
    catch { setErr('Não foi possível salvar o carrinho neste navegador.'); return; }
    void navigate({ to: '/carrinho' });
  };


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
        if (r.status === "paid" && r.code) {
          setCode(r.code);
          try { localStorage.removeItem(CART_KEY); sessionStorage.removeItem(PIX_KEY); } catch { /* Keep confirmation visible. */ }
        }
        else if (r.status !== "pending") { setErr(r.status === 'expired' ? 'Sua reserva de 15 minutos expirou. Selecione as entradas novamente.' : "O pagamento não foi concluído. Tente de novo."); setPix(null); try { sessionStorage.removeItem(PIX_KEY); } catch { /* No storage. */ } void refreshStock(); }
      } catch { /* tenta de novo no próximo ciclo */ }
    }, 5000);
    return () => clearInterval(t);
  }, [pix, code, checkFn, refreshStock]);

  const total = orderTotal(female, male);
  const soldOut = stock.available === 0;
  const overStock = female + male > stock.available;
  const secondsLeft = pix ? Math.max(0, Math.ceil((Date.parse(pix.expiresAt) - now) / 1000)) : 0;
  const countdown = `${Math.floor(secondsLeft / 60).toString().padStart(2, '0')}:${(secondsLeft % 60).toString().padStart(2, '0')}`;
  const toggle = (i: number) => setOpen((p) => p.map((v, j) => (j === i ? !v : v)));
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (female === 0 && male === 0) return setErr("Escolha pelo menos um ingresso.");
    if (soldOut || overStock) return setErr('Não há entradas suficientes disponíveis.');
    if (!user) return setErr('Entre na sua conta para finalizar a compra.');
    setBusy(true); setErr(null);
    try {
      const payment = await createFn({ data: { name, phone, cpf, female, male } });
      setNow(Date.now()); setPix(payment);
      try { sessionStorage.setItem(PIX_KEY, JSON.stringify(payment)); } catch { /* Payment remains on screen. */ }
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
        <h1>{checkout ? "Carrinho" : "Ingressos"}</h1>
        <p className="sub">Esquenta Pré Carnaval · 30/01/2027 · Espaço Aurora · 20h às 3h</p>
        <p className="keep" role="status">{soldOut ? <b>Ingressos esgotados no momento</b> : <b>{stock.available} entradas disponíveis</b>}</p>
        {soldOut && <p className="note">Entradas podem voltar a ficar disponíveis quando reservas não pagas expirarem.</p>}

        {!pix && !code && <>
        {checkout && <p className="sub">{female + male === 0 ? 'Seu carrinho está vazio.' : `${female + male} entrada${female + male > 1 ? 's' : ''} no carrinho`} · <Link to="/ingressos">Escolher ingressos</Link></p>}
        {[
          { name: 'Feminino', quantity: female,  price: FEMALE_PRICE, other: male, setQuantity: setFemale },
          { name: 'Masculino', quantity: male, price: MALE_PRICE, other: female, setQuantity: setMale },
        ].map((ticket, i) => (
          <Drawer key={ticket.name} i={i} name={ticket.name} priceLabel={money(ticket.price)}
            badge={ticket.quantity ? `${ticket.quantity} selecionado${ticket.quantity > 1 ? 's' : ''}` : null}
            open={Boolean(open[i])} onToggle={() => toggle(i)}>
            <p className="drawer-desc">Acesso à pista e food trucks</p>
            <ul className="perks">{TICKET_PERKS.map((perk) => <li key={perk}>{perk}</li>)}</ul>
            <div className="qty-row">
              <span>Quantidade</span>
              <div className="qty">
                <Button variant="ghost" size="icon" type="button" aria-label={`Menos ${ticket.name}`}
                  disabled={ticket.quantity === 0} onClick={() => ticket.setQuantity(Math.max(0, ticket.quantity - 1))}>−</Button>
                <span>{ticket.quantity}</span>
                <Button variant="ghost" size="icon" type="button" aria-label={`Mais ${ticket.name}`}
                  disabled={ticket.quantity >= MAX_TICKETS || female + male >= stock.available}
                  onClick={() => ticket.setQuantity(Math.min(MAX_TICKETS, stock.available - ticket.other, ticket.quantity + 1))}>+</Button>
              </div>
            </div>
          </Drawer>
        ))}

        </>}
        {!checkout ? <>
          <div className="total"><span>Total</span><b>{money(total)}</b></div>
          <Button className="btn w-full" disabled={!ready || soldOut || overStock || female + male === 0} onClick={addToCart}>Adicionar ao carrinho</Button>
          {err && <p role="alert" className="refund">{err}</p>}
        </> : code ? (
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
            <Button type="button" className="btn w-full"
              onClick={() => { navigator.clipboard.writeText(pix.qr).then(() => setCopied(true)).catch(() => setErr("Selecione e copie o código Pix acima.")); }}>
              {copied ? "Código copiado!" : "Copiar código Pix"}
            </Button>
            </>}
            {err && <p className="refund" role="alert">{err}</p>}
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
            <Button className="btn w-full" type="submit" disabled={!ready || !user || busy || soldOut || overStock || female + male === 0}>
              {busy ? "Gerando Pix…" : soldOut ? 'Ingressos esgotados' : "Pagar e gerar Pix"}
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
