CREATE TABLE public.ticket_inventory (
  id boolean PRIMARY KEY DEFAULT true CHECK (id),
  capacity integer NOT NULL DEFAULT 350 CHECK (capacity = 350)
);
GRANT ALL ON public.ticket_inventory TO service_role;
ALTER TABLE public.ticket_inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ADD COLUMN reservation_expires_at timestamptz;
ALTER TABLE public.orders ADD COLUMN inventory_managed boolean NOT NULL DEFAULT false;
COMMENT ON COLUMN public.orders.inventory_managed IS 'New orders participate in atomic inventory; legacy paid and pending orders are counted too.';
CREATE INDEX orders_reservation_expiry_idx ON public.orders(reservation_expires_at) WHERE status = 'pending';
CREATE OR REPLACE FUNCTION public.enforce_ticket_inventory() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = '' AS $$
DECLARE used_entries bigint; max_entries integer;
BEGIN
  INSERT INTO public.ticket_inventory(id) VALUES (true) ON CONFLICT DO NOTHING;
  SELECT capacity INTO max_entries FROM public.ticket_inventory WHERE id = true FOR UPDATE;
  IF TG_OP = 'INSERT' THEN
    NEW.inventory_managed := true;
    NEW.reservation_expires_at := clock_timestamp() + interval '15 minutes';
  END IF;
  IF NEW.inventory_managed AND (NEW.avulso_qty < 0 OR NEW.combo_people < 0 OR NEW.avulso_qty > 10 OR NEW.combo_people > 40 OR NEW.avulso_qty + NEW.combo_people < 1) THEN
    RAISE EXCEPTION 'INVALID_TICKET_QUANTITY';
  END IF;
  IF NEW.status IN ('pending', 'paid') THEN
    SELECT COALESCE(sum(avulso_qty + combo_people), 0) INTO used_entries FROM public.orders WHERE status IN ('pending', 'paid') AND id <> NEW.id;
    IF used_entries + NEW.avulso_qty + NEW.combo_people > max_entries THEN
      RAISE EXCEPTION 'TICKETS_UNAVAILABLE';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.enforce_ticket_inventory() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER enforce_ticket_inventory BEFORE INSERT OR UPDATE OF status, avulso_qty, combo_people ON public.orders FOR EACH ROW EXECUTE FUNCTION public.enforce_ticket_inventory();
CREATE OR REPLACE FUNCTION public.ticket_availability() RETURNS integer LANGUAGE sql STABLE SECURITY DEFINER SET search_path = '' AS $$
  SELECT greatest(0, 350 - COALESCE((SELECT sum(avulso_qty + combo_people) FROM public.orders WHERE status IN ('pending', 'paid')), 0))::integer;
$$;
REVOKE ALL ON FUNCTION public.ticket_availability() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.ticket_availability() TO anon, authenticated, service_role;