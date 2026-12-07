ALTER TABLE public.ticket_inventory DROP CONSTRAINT ticket_inventory_capacity_check;
UPDATE public.ticket_inventory SET capacity = 400 WHERE id = true;
ALTER TABLE public.ticket_inventory ADD CONSTRAINT ticket_inventory_capacity_check CHECK (capacity = 400);