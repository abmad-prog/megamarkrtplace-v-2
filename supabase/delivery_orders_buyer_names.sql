-- MEGA Marketplace — buyer first and last name on orders.
-- Run manually in the Supabase SQL editor. Safe to run more than once.

ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS buyer_first_name text,
  ADD COLUMN IF NOT EXISTS buyer_last_name text;
