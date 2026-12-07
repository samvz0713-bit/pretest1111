CREATE OR REPLACE FUNCTION public.ticket_availability()
RETURNS integer
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT greatest(
    0,
    COALESCE((SELECT capacity FROM public.ticket_inventory WHERE id = true), 0)
    - COALESCE((SELECT sum(avulso_qty + combo_people) FROM public.orders WHERE status IN ('pending','paid')), 0)
  )::integer;
$$;