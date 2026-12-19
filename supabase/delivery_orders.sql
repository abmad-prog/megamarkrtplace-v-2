-- MEGA Marketplace — seller delivery accounts, orders, shipments.
-- Run manually in the Supabase SQL editor. Safe to run more than once.

-- 1. Seller delivery company accounts (credentials encrypted by the server).
CREATE TABLE IF NOT EXISTS public.seller_delivery_accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  company_slug text NOT NULL,
  credentials_encrypted text,
  is_active boolean NOT NULL DEFAULT false,
  verified_at timestamptz,
  last_error text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (seller_id, company_slug)
);

CREATE INDEX IF NOT EXISTS idx_seller_delivery_accounts_seller
  ON public.seller_delivery_accounts(seller_id);
CREATE INDEX IF NOT EXISTS idx_seller_delivery_accounts_company
  ON public.seller_delivery_accounts(company_slug);

ALTER TABLE public.seller_delivery_accounts ENABLE ROW LEVEL SECURITY;

-- The seller reads only non-secret columns of their own rows. Grants below hide
-- credentials_encrypted from every browser query; only the service role reads it.
DROP POLICY IF EXISTS "Sellers read own delivery accounts" ON public.seller_delivery_accounts;
CREATE POLICY "Sellers read own delivery accounts"
  ON public.seller_delivery_accounts FOR SELECT TO authenticated
  USING (auth.uid() = seller_id);

REVOKE ALL ON public.seller_delivery_accounts FROM anon, authenticated;
GRANT SELECT (
  id, seller_id, company_slug, is_active, verified_at, last_error, created_at, updated_at
) ON public.seller_delivery_accounts TO authenticated;
GRANT ALL ON public.seller_delivery_accounts TO service_role;

-- 2. Orders.
CREATE TABLE IF NOT EXISTS public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ad_id uuid NOT NULL REFERENCES public.ads(id) ON DELETE SET NULL,
  buyer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  buyer_first_name text,
  buyer_last_name text,
  seller_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  quantity integer NOT NULL DEFAULT 1 CHECK (quantity > 0),
  unit_price_dzd integer NOT NULL DEFAULT 0,
  delivery_company_slug text NOT NULL DEFAULT 'hand_to_hand',
  delivery_type text NOT NULL DEFAULT 'hand_to_hand'
    CHECK (delivery_type IN ('hand_to_hand', 'home', 'stopdesk')),
  wilaya_code integer,
  commune_name text,
  address text,
  phone text NOT NULL,
  note text,
  stop_desk_id text,
  stop_desk_name text,
  delivery_fee_dzd integer NOT NULL DEFAULT 0,
  cod_total_dzd integer NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'new'
    CHECK (status IN ('new', 'confirmed', 'in_transit', 'delivered', 'returned', 'cancelled')),
  tracking_number text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_orders_buyer ON public.orders(buyer_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_seller ON public.orders(seller_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_ad ON public.orders(ad_id);

ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Order parties read orders" ON public.orders;
CREATE POLICY "Order parties read orders"
  ON public.orders FOR SELECT TO authenticated
  USING (
    auth.uid() = buyer_id
    OR auth.uid() = seller_id
    OR public.is_super_admin(auth.uid())
  );

REVOKE ALL ON public.orders FROM anon, authenticated;
GRANT SELECT ON public.orders TO authenticated;
GRANT ALL ON public.orders TO service_role;

-- 3. Shipments (courier parcels linked to orders).
CREATE TABLE IF NOT EXISTS public.shipments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  seller_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  courier text NOT NULL,
  tracking_number text NOT NULL,
  status text NOT NULL DEFAULT 'new',
  raw_status text,
  events jsonb NOT NULL DEFAULT '[]'::jsonb,
  last_synced_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (order_id)
);

CREATE INDEX IF NOT EXISTS idx_shipments_courier_tracking
  ON public.shipments(courier, tracking_number);

ALTER TABLE public.shipments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Order parties read shipments" ON public.shipments;
CREATE POLICY "Order parties read shipments"
  ON public.shipments FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.orders o
      WHERE o.id = shipments.order_id
        AND (o.buyer_id = auth.uid() OR o.seller_id = auth.uid() OR public.is_super_admin(auth.uid()))
    )
  );

REVOKE ALL ON public.shipments FROM anon, authenticated;
GRANT SELECT ON public.shipments TO authenticated;
GRANT ALL ON public.shipments TO service_role;

-- 4. Reference data cache (wilayas, communes, couriers, desks). Server only.
CREATE TABLE IF NOT EXISTS public.delivery_reference_cache (
  cache_key text PRIMARY KEY,
  payload jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.delivery_reference_cache ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.delivery_reference_cache FROM anon, authenticated;
GRANT ALL ON public.delivery_reference_cache TO service_role;

-- 5. Realtime for order pages (buyer and seller screens).
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'orders'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;
  END IF;
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'shipments'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.shipments;
  END IF;
END $$;

-- 6. Scheduled tracking sync (optional; needs pg_cron + pg_net and the deployed
--    sync-shipments Edge Function). Uncomment and set the project ref + secret.
--
-- SELECT cron.schedule(
--   'mega-shipments-sync',
--   '*/30 * * * *',
--   $$
--   SELECT net.http_post(
--     url := 'https://wyjgplzjhivamvwkpvji.supabase.co/functions/v1/sync-shipments',
--     headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', '<SYNC_SECRET>'),
--     body := '{}'::jsonb
--   );
--   $$
-- );
