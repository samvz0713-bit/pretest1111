import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { MAX_AVULSO, MAX_COMBO, orderTotal } from "./pricing";
import { reservationDeadline } from './inventory';

const MP = "https://api.mercadopago.com/v1/payments";

function mpToken() {
  const t = process.env["MERCADO_PAGO_ACCESS_TOKEN"];
  if (!t) throw new Error("Pagamento indisponível no momento. Tente mais tarde.");
  return t;
}

async function orderAccessToken(orderId: string) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode("order-access:" + mpToken()), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(orderId)));
  return Array.from(sig, (b) => b.toString(16).padStart(2, "0")).join("");
}

const newCode = () =>
  "PR26-" + Array.from(crypto.getRandomValues(new Uint8Array(6)))
    .map((b) => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[b % 32]).join("");

export const createPixOrder = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z.object({
      name: z.string().trim().min(3).max(120),
      phone: z.string().regex(/^\D*(\d\D*){10,11}$/),
      cpf: z.string().regex(/^\D*(\d\D*){11}$/),
      avulso: z.number().int().min(0).max(MAX_AVULSO),
      people: z.number().int().min(0).max(MAX_COMBO),
    }).refine((v) => v.avulso + v.people > 0).parse(d),
  )
  .handler(async ({ data }) => {
    const token = mpToken();
    const { reconcileExpiredReservations } = await import('./inventory.server');
    await reconcileExpiredReservations();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const total = orderTotal(data.avulso, data.people);
    const cpf = data.cpf.replace(/\D/g, "");
    let userId: string | null = null;
    const bearer = getRequestHeader("authorization")?.replace(/^Bearer /i, "");
    if (bearer) userId = (await supabaseAdmin.auth.getUser(bearer)).data.user?.id ?? null;

    const { data: order, error } = await supabaseAdmin.from("orders").insert({
      name: data.name, phone: data.phone.replace(/\D/g, ""), cpf,
      avulso_qty: data.avulso, combo_people: data.people, total, user_id: userId,
    }).select("id, reservation_expires_at").single();
    if (error?.message.includes('TICKETS_UNAVAILABLE')) throw new Error('Não há entradas suficientes disponíveis. Reduza a quantidade ou aguarde uma reserva expirar.');
    if (error || !order) throw new Error("Não foi possível criar o pedido.");
    const expiresAt = order.reservation_expires_at ?? reservationDeadline(Date.now());

    const [first, ...rest] = data.name.split(" ");
    let res: Response;
    try { res = await fetch(MP, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "X-Idempotency-Key": order.id },
      body: JSON.stringify({
        transaction_amount: total,
        description: "Esquenta para o Carnaval - Ingressos",
        payment_method_id: "pix",
        external_reference: order.id,
        payer: {
          email: `pedido-${order.id.slice(0, 8)}@prereveillon2026.com.br`,
          first_name: first, last_name: rest.join(" ") || first,
          identification: { type: "CPF", number: cpf },
        },
      }),
    }); } catch {
      // A timeout may still have created a payment: retain stock rather than oversell.
      throw new Error('Não foi possível confirmar a criação do Pix. Sua reserva expira em 15 minutos.');
    }
    if (!res.ok) {
      console.error(`Mercado Pago [${res.status}]: ${await res.text()}`);
      await supabaseAdmin.from("orders").update({ status: "failed" }).eq("id", order.id);
      throw new Error("O Mercado Pago recusou o pagamento. Confira o CPF e tente de novo.");
    }
    const p = (await res.json()) as {
      id: number;
      point_of_interaction?: { transaction_data?: { qr_code?: string; qr_code_base64?: string } };
    };
    const td = p.point_of_interaction?.transaction_data ?? {};
    await supabaseAdmin.from("orders").update({
      mp_payment_id: String(p.id), pix_qr: td.qr_code ?? null, pix_qr_base64: td.qr_code_base64 ?? null,
    }).eq("id", order.id);

    return { orderId: order.id, accessToken: await orderAccessToken(order.id), total, qr: td.qr_code ?? "", qrBase64: td.qr_code_base64 ?? "", expiresAt };
  });

export const checkOrder = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ orderId: z.string().uuid(), accessToken: z.string().regex(/^[0-9a-f]{64}$/) }).parse(d))
  .handler(async ({ data }) => {
    const expected = await orderAccessToken(data.orderId);
    let diff = 0;
    for (let i = 0; i < 64; i++) diff |= expected.charCodeAt(i) ^ data.accessToken.charCodeAt(i);
    if (diff !== 0) throw new Error("Pedido não encontrado.");
    const { reconcileExpiredReservations } = await import('./inventory.server');
    await reconcileExpiredReservations();
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: o } = await supabaseAdmin.from("orders")
      .select("status, mp_payment_id, ticket_code, total").eq("id", data.orderId).single();
    if (!o) throw new Error("Pedido não encontrado.");
    if (o.status === "paid") return { status: "paid" as const, code: o.ticket_code };
    if (!o.mp_payment_id) return { status: o.status, code: null };

    const res = await fetch(`${MP}/${o.mp_payment_id}`, { headers: { Authorization: `Bearer ${mpToken()}` } });
    if (!res.ok) return { status: o.status, code: null };
    const p = (await res.json()) as {
      id?: number; status: string; external_reference?: string;
      transaction_amount?: number; currency_id?: string; payment_method_id?: string;
    };
    // Only trust the provider record if it is exactly the Pix created for this order.
    const matches = String(p.id) === o.mp_payment_id && p.external_reference === data.orderId
      && p.currency_id === "BRL" && p.payment_method_id === "pix"
      && Math.abs(Number(p.transaction_amount) - Number(o.total)) < 0.005;
    if (!matches) {
      console.error(`Mercado Pago payment mismatch for order ${data.orderId}`);
      return { status: o.status, code: null };
    }
    if (p.status === "approved") {
      const code = newCode();
      const { error: paidError } = await supabaseAdmin.from("orders").update({ status: "paid", ticket_code: code, paid_at: new Date().toISOString() })
        .eq("id", data.orderId).eq("status", "pending");
      if (paidError) throw new Error('Não foi possível confirmar seu ingresso. Tente novamente.');
      const { data: fresh } = await supabaseAdmin.from("orders").select("status, ticket_code").eq("id", data.orderId).single();
      return { status: fresh?.status ?? o.status, code: fresh?.status === 'paid' ? fresh.ticket_code : null };
    }
    if (["rejected", "cancelled", "expired"].includes(p.status)) {
      await supabaseAdmin.from("orders").update({ status: p.status }).eq("id", data.orderId).eq('status', 'pending');
      return { status: p.status, code: null };
    }
    return { status: "pending", code: null };
  });

export const listMyOrders = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.from("orders")
      .select("id, created_at, total, status, avulso_qty, combo_people, ticket_code")
      .eq("user_id", context.userId).order("created_at", { ascending: false });
    if (error) throw new Error("Não foi possível carregar o histórico.");
    return data;
  });

export const getTicketAvailability = createServerFn({ method: 'GET' }).handler(async () => {
  const { reconcileExpiredReservations } = await import('./inventory.server');
  await reconcileExpiredReservations();
  const { createClient } = await import('@supabase/supabase-js');
  const key = process.env['SUPABASE_PUBLISHABLE_KEY'];
  const url = process.env['SUPABASE_URL'];
  if (!key || !url) throw new Error('Não foi possível consultar os ingressos.');
  const client = createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { fetch: (input, init) => {
      const headers = new Headers(init?.headers);
      if (key.startsWith('sb_') && headers.get('Authorization') === `Bearer ${key}`) headers.delete('Authorization');
      headers.set('apikey', key);
      return fetch(input, { ...init, headers });
    } },
  });
  const { data, error } = await client.rpc('ticket_availability');
  if (error) throw new Error('Não foi possível consultar os ingressos.');
  return { available: Number(data) };
});
