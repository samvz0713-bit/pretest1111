import { createServerFn } from "@tanstack/react-start";
import { getRequestHeader } from "@tanstack/react-start/server";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { MAX_AVULSO, MAX_COMBO, orderTotal } from "./pricing";

const MP = "https://api.mercadopago.com/v1/payments";

function mpToken() {
  const t = process.env["MERCADO_PAGO_ACCESS_TOKEN"];
  if (!t) throw new Error("Pagamento indisponível no momento. Tente mais tarde.");
  return t;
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
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const total = orderTotal(data.avulso, data.people);
    const cpf = data.cpf.replace(/\D/g, "");
    let userId: string | null = null;
    const bearer = getRequestHeader("authorization")?.replace(/^Bearer /i, "");
    if (bearer) userId = (await supabaseAdmin.auth.getUser(bearer)).data.user?.id ?? null;

    const { data: order, error } = await supabaseAdmin.from("orders").insert({
      name: data.name, phone: data.phone.replace(/\D/g, ""), cpf,
      avulso_qty: data.avulso, combo_people: data.people, total, user_id: userId,
    }).select("id").single();
    if (error || !order) throw new Error("Não foi possível criar o pedido.");

    const [first, ...rest] = data.name.split(" ");
    const res = await fetch(MP, {
      method: "POST",
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "X-Idempotency-Key": order.id },
      body: JSON.stringify({
        transaction_amount: total,
        description: "Pré Réveillon 2026 - Ingressos",
        payment_method_id: "pix",
        external_reference: order.id,
        payer: {
          email: `pedido-${order.id.slice(0, 8)}@prereveillon2026.com.br`,
          first_name: first, last_name: rest.join(" ") || first,
          identification: { type: "CPF", number: cpf },
        },
      }),
    });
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

    return { orderId: order.id, total, qr: td.qr_code ?? "", qrBase64: td.qr_code_base64 ?? "" };
  });

export const checkOrder = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ orderId: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: o } = await supabaseAdmin.from("orders")
      .select("status, mp_payment_id, ticket_code").eq("id", data.orderId).single();
    if (!o) throw new Error("Pedido não encontrado.");
    if (o.status === "paid") return { status: "paid" as const, code: o.ticket_code };
    if (!o.mp_payment_id) return { status: o.status, code: null };

    const res = await fetch(`${MP}/${o.mp_payment_id}`, { headers: { Authorization: `Bearer ${mpToken()}` } });
    if (!res.ok) return { status: o.status, code: null };
    const p = (await res.json()) as { status: string };
    if (p.status === "approved") {
      const code = newCode();
      await supabaseAdmin.from("orders").update({ status: "paid", ticket_code: code, paid_at: new Date().toISOString() })
        .eq("id", data.orderId).neq("status", "paid");
      const { data: fresh } = await supabaseAdmin.from("orders").select("ticket_code").eq("id", data.orderId).single();
      return { status: "paid" as const, code: fresh?.ticket_code ?? code };
    }
    if (["rejected", "cancelled", "expired"].includes(p.status)) {
      await supabaseAdmin.from("orders").update({ status: p.status }).eq("id", data.orderId);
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
