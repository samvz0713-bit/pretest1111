<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->
- Orders live in `public.orders`; checkout requires sign-in (createPixOrder uses requireSupabaseAuth) so every order is tied to a verified account; privileged checkout writes use server functions and account reads use owner-scoped RLS. Prices are recomputed server-side from `src/lib/pricing.ts` so the browser cannot change totals.
- Mercado Pago Pix fulfilment runs only server-side (`src/lib/payments.server.ts`) from the `/api/public/mercadopago-webhook` notification or reservation reconciliation, re-fetching the payment with the secret token; `checkOrder` polling is read-only so callers cannot trigger fulfilment.
- Inventory is enforced by a database trigger with a shared row lock; pending and paid orders consume entries, and expired reservations release stock only after Mercado Pago confirms cancellation or another terminal unpaid status, preventing late-payment overselling.
- Public availability exposes only an aggregate via a restricted security-definer function; inventory rules live in `src/lib/inventory.ts` and provider reconciliation in a server-only helper.

- Reuse the shared Mask component for carnival mask artwork in navigation and the home title to keep the brand illustration consistent.

- Ticket selection and cart checkout share TicketShop; only checkout creates orders, while browser cart storage holds quantities and never reserves stock.
- Expired Pix reservations are reconciled only by the authenticated managed HTTP job every minute, never by checkout or browser-callable server functions; release stock only after provider-confirmed cancellation so shoppers cannot trigger changes to other customers' orders.
- Current checkout stores category quantities in female_qty/male_qty and their sum in avulso_qty with combo_people=0 so existing inventory enforcement stays authoritative; NULL category quantities identify historical orders and must retain their original labels. Cart storage uses a distinct key to avoid silently reclassifying old selections.
