-- MEGA Marketplace — Phase 2: Multi-account database & security (additive).
-- Safe to run on an existing database. Creates the accounts layer, helper
-- functions, RLS policies, and nullable account_id columns. No data is
-- deleted. Backfill lives in multi_account_phase2_backfill.sql (optional).

-- ─── accounts ───────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.accounts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  account_type text NOT NULL CHECK (account_type IN ('individual', 'store', 'agency', 'service_provider')),
  display_name text NOT NULL,
  slug text UNIQUE,
  avatar text,
  cover_image text,
  bio text,
  wilaya text,
  commune text,
  phone text,
  whatsapp text,
  delivery_options text[] NOT NULL DEFAULT '{}',
  payment_options text[] NOT NULL DEFAULT '{}',
  is_verified boolean NOT NULL DEFAULT false,
  status public.user_status NOT NULL DEFAULT 'ACTIVE',
  onboarding_completed boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS accounts_owner_idx ON public.accounts(owner_user_id);
CREATE INDEX IF NOT EXISTS accounts_type_idx ON public.accounts(account_type);
CREATE INDEX IF NOT EXISTS accounts_slug_idx ON public.accounts(slug);

GRANT SELECT ON public.accounts TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.accounts TO authenticated;
GRANT ALL ON public.accounts TO service_role;

ALTER TABLE public.accounts ENABLE ROW LEVEL SECURITY;

-- ─── account_members ────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.account_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role text NOT NULL DEFAULT 'member' CHECK (role IN ('owner', 'admin', 'member')),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (account_id, user_id)
);

CREATE INDEX IF NOT EXISTS account_members_account_idx ON public.account_members(account_id);
CREATE INDEX IF NOT EXISTS account_members_user_idx ON public.account_members(user_id);

GRANT SELECT ON public.account_members TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.account_members TO authenticated;
GRANT ALL ON public.account_members TO service_role;

ALTER TABLE public.account_members ENABLE ROW LEVEL SECURITY;

-- ─── Helper functions (depend on accounts + account_members tables) ─────────
CREATE OR REPLACE FUNCTION public.is_account_owner(_account_id uuid, _user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT (_user_id = auth.uid() OR auth.uid() IS NULL)
    AND EXISTS (
      SELECT 1
      FROM public.accounts
      WHERE id = _account_id
        AND owner_user_id = _user_id
    );
$$;

CREATE OR REPLACE FUNCTION public.is_account_member(_account_id uuid, _user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT (_user_id = auth.uid() OR auth.uid() IS NULL)
    AND EXISTS (
      SELECT 1
      FROM public.account_members
      WHERE account_id = _account_id
        AND user_id = _user_id
    );
$$;

CREATE OR REPLACE FUNCTION public.has_account_access(_account_id uuid, _user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_account_owner(_account_id, _user_id)
      OR public.is_account_member(_account_id, _user_id)
      OR public.is_admin(_user_id);
$$;

REVOKE EXECUTE ON FUNCTION public.is_account_owner(uuid, uuid) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.is_account_member(uuid, uuid) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.has_account_access(uuid, uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.is_account_owner(uuid, uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_account_member(uuid, uuid) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.has_account_access(uuid, uuid) TO authenticated, service_role;

-- ─── accounts RLS ───────────────────────────────────────────────────────────
DROP POLICY IF EXISTS "accounts_public_read_active" ON public.accounts;
CREATE POLICY "accounts_public_read_active"
  ON public.accounts FOR SELECT TO anon
  USING (status = 'ACTIVE'::public.user_status);

DROP POLICY IF EXISTS "accounts_select" ON public.accounts;
CREATE POLICY "accounts_select"
  ON public.accounts FOR SELECT TO authenticated
  USING (
    status = 'ACTIVE'::public.user_status
    OR public.is_account_owner(id, auth.uid())
    OR public.is_account_member(id, auth.uid())
    OR public.is_admin(auth.uid())
  );

DROP POLICY IF EXISTS "accounts_insert" ON public.accounts;
CREATE POLICY "accounts_insert"
  ON public.accounts FOR INSERT TO authenticated
  WITH CHECK (
    owner_user_id = auth.uid()
    AND public.is_active_user(auth.uid())
    AND (status = 'ACTIVE'::public.user_status OR public.is_admin(auth.uid()))
    AND (is_verified = false OR public.is_admin(auth.uid()))
  );

DROP POLICY IF EXISTS "accounts_update" ON public.accounts;
CREATE POLICY "accounts_update"
  ON public.accounts FOR UPDATE TO authenticated
  USING (
    public.is_account_owner(id, auth.uid())
    OR public.is_admin(auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.account_members m
      WHERE m.account_id = id
        AND m.user_id = auth.uid()
        AND m.role IN ('owner', 'admin')
    )
  )
  WITH CHECK (
    public.is_account_owner(id, auth.uid())
    OR public.is_admin(auth.uid())
    OR EXISTS (
      SELECT 1 FROM public.account_members m
      WHERE m.account_id = id
        AND m.user_id = auth.uid()
        AND m.role IN ('owner', 'admin')
    )
  );

DROP POLICY IF EXISTS "accounts_delete" ON public.accounts;
CREATE POLICY "accounts_delete"
  ON public.accounts FOR DELETE TO authenticated
  USING (
    public.is_account_owner(id, auth.uid())
    OR public.is_super_admin(auth.uid())
  );

-- ─── account_members RLS ────────────────────────────────────────────────────
DROP POLICY IF EXISTS "account_members_select" ON public.account_members;
CREATE POLICY "account_members_select"
  ON public.account_members FOR SELECT TO authenticated
  USING (
    public.is_account_owner(account_id, auth.uid())
    OR user_id = auth.uid()
    OR public.is_account_member(account_id, auth.uid())
    OR public.is_admin(auth.uid())
  );

DROP POLICY IF EXISTS "account_members_write" ON public.account_members;
CREATE POLICY "account_members_write"
  ON public.account_members FOR ALL TO authenticated
  USING (
    public.is_account_owner(account_id, auth.uid())
    OR public.is_super_admin(auth.uid())
  )
  WITH CHECK (
    public.is_account_owner(account_id, auth.uid())
    OR public.is_super_admin(auth.uid())
  );

-- ─── Type-specific extension tables (1:1 with accounts) ─────────────────────
CREATE TABLE IF NOT EXISTS public.individual_accounts (
  account_id uuid PRIMARY KEY REFERENCES public.accounts(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.stores (
  account_id uuid PRIMARY KEY REFERENCES public.accounts(id) ON DELETE CASCADE,
  store_name text NOT NULL,
  commercial_register text,
  tax_id text,
  business_sector text,
  opening_hours jsonb,
  address text,
  website text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.agencies (
  account_id uuid PRIMARY KEY REFERENCES public.accounts(id) ON DELETE CASCADE,
  agency_name text NOT NULL,
  license_number text,
  specialization text,
  team_size integer,
  service_areas text[] NOT NULL DEFAULT '{}',
  address text,
  website text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.service_providers (
  account_id uuid PRIMARY KEY REFERENCES public.accounts(id) ON DELETE CASCADE,
  profession text NOT NULL,
  skills text[] NOT NULL DEFAULT '{}',
  service_radius_km integer,
  hourly_rate numeric(12, 2),
  availability jsonb,
  portfolio_urls text[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'service_providers_radius_check') THEN
    ALTER TABLE public.service_providers
      ADD CONSTRAINT service_providers_radius_check CHECK (service_radius_km IS NULL OR service_radius_km >= 0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'service_providers_rate_check') THEN
    ALTER TABLE public.service_providers
      ADD CONSTRAINT service_providers_rate_check CHECK (hourly_rate IS NULL OR hourly_rate >= 0);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'agencies_team_size_check') THEN
    ALTER TABLE public.agencies
      ADD CONSTRAINT agencies_team_size_check CHECK (team_size IS NULL OR team_size >= 0);
  END IF;
END
$$;

GRANT SELECT ON public.individual_accounts TO anon, authenticated;
GRANT SELECT ON public.stores TO anon, authenticated;
GRANT SELECT ON public.agencies TO anon, authenticated;
GRANT SELECT ON public.service_providers TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.individual_accounts TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.stores TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.agencies TO authenticated;
GRANT INSERT, UPDATE, DELETE ON public.service_providers TO authenticated;
GRANT ALL ON public.individual_accounts TO service_role;
GRANT ALL ON public.stores TO service_role;
GRANT ALL ON public.agencies TO service_role;
GRANT ALL ON public.service_providers TO service_role;

ALTER TABLE public.individual_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.stores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.agencies ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_providers ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "individual_accounts_select" ON public.individual_accounts;
CREATE POLICY "individual_accounts_select" ON public.individual_accounts FOR SELECT TO anon, authenticated
  USING (EXISTS (
    SELECT 1 FROM public.accounts a
    WHERE a.id = account_id
      AND (a.status = 'ACTIVE'::public.user_status
           OR public.is_account_owner(a.id, auth.uid())
           OR public.is_account_member(a.id, auth.uid())
           OR public.is_admin(auth.uid()))
  ));
DROP POLICY IF EXISTS "individual_accounts_write" ON public.individual_accounts;
CREATE POLICY "individual_accounts_write" ON public.individual_accounts FOR ALL TO authenticated
  USING (public.has_account_access(account_id, auth.uid()))
  WITH CHECK (public.has_account_access(account_id, auth.uid()));

DROP POLICY IF EXISTS "stores_select" ON public.stores;
CREATE POLICY "stores_select" ON public.stores FOR SELECT TO anon, authenticated
  USING (EXISTS (
    SELECT 1 FROM public.accounts a
    WHERE a.id = account_id
      AND (a.status = 'ACTIVE'::public.user_status
           OR public.is_account_owner(a.id, auth.uid())
           OR public.is_account_member(a.id, auth.uid())
           OR public.is_admin(auth.uid()))
  ));
DROP POLICY IF EXISTS "stores_write" ON public.stores;
CREATE POLICY "stores_write" ON public.stores FOR ALL TO authenticated
  USING (public.has_account_access(account_id, auth.uid()))
  WITH CHECK (public.has_account_access(account_id, auth.uid()));

DROP POLICY IF EXISTS "agencies_select" ON public.agencies;
CREATE POLICY "agencies_select" ON public.agencies FOR SELECT TO anon, authenticated
  USING (EXISTS (
    SELECT 1 FROM public.accounts a
    WHERE a.id = account_id
      AND (a.status = 'ACTIVE'::public.user_status
           OR public.is_account_owner(a.id, auth.uid())
           OR public.is_account_member(a.id, auth.uid())
           OR public.is_admin(auth.uid()))
  ));
DROP POLICY IF EXISTS "agencies_write" ON public.agencies;
CREATE POLICY "agencies_write" ON public.agencies FOR ALL TO authenticated
  USING (public.has_account_access(account_id, auth.uid()))
  WITH CHECK (public.has_account_access(account_id, auth.uid()));

DROP POLICY IF EXISTS "service_providers_select" ON public.service_providers;
CREATE POLICY "service_providers_select" ON public.service_providers FOR SELECT TO anon, authenticated
  USING (EXISTS (
    SELECT 1 FROM public.accounts a
    WHERE a.id = account_id
      AND (a.status = 'ACTIVE'::public.user_status
           OR public.is_account_owner(a.id, auth.uid())
           OR public.is_account_member(a.id, auth.uid())
           OR public.is_admin(auth.uid()))
  ));
DROP POLICY IF EXISTS "service_providers_write" ON public.service_providers;
CREATE POLICY "service_providers_write" ON public.service_providers FOR ALL TO authenticated
  USING (public.has_account_access(account_id, auth.uid()))
  WITH CHECK (public.has_account_access(account_id, auth.uid()));

-- ─── Verification documents (owner + admin read only) ───────────────────────
CREATE TABLE IF NOT EXISTS public.account_verification_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id uuid NOT NULL REFERENCES public.accounts(id) ON DELETE CASCADE,
  document_type text NOT NULL,
  file_url text NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  reviewed_by uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  reviewed_at timestamptz,
  rejection_reason text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS avd_account_idx ON public.account_verification_documents(account_id);
CREATE INDEX IF NOT EXISTS avd_status_idx ON public.account_verification_documents(status);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.account_verification_documents TO authenticated;
GRANT ALL ON public.account_verification_documents TO service_role;

ALTER TABLE public.account_verification_documents ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "avd_select" ON public.account_verification_documents;
CREATE POLICY "avd_select" ON public.account_verification_documents FOR SELECT TO authenticated
  USING (
    public.is_account_owner(account_id, auth.uid())
    OR public.is_admin(auth.uid())
  );

DROP POLICY IF EXISTS "avd_insert" ON public.account_verification_documents;
CREATE POLICY "avd_insert" ON public.account_verification_documents FOR INSERT TO authenticated
  WITH CHECK (
    (public.is_account_owner(account_id, auth.uid())
     OR public.is_admin(auth.uid()))
    AND (status = 'pending' OR public.is_admin(auth.uid()))
  );

DROP POLICY IF EXISTS "avd_update" ON public.account_verification_documents;
CREATE POLICY "avd_update" ON public.account_verification_documents FOR UPDATE TO authenticated
  USING (
    public.is_account_owner(account_id, auth.uid())
    OR public.is_admin(auth.uid())
  )
  WITH CHECK (
    public.is_account_owner(account_id, auth.uid())
    OR public.is_admin(auth.uid())
  );

DROP POLICY IF EXISTS "avd_delete" ON public.account_verification_documents;
CREATE POLICY "avd_delete" ON public.account_verification_documents FOR DELETE TO authenticated
  USING (
    public.is_account_owner(account_id, auth.uid())
    OR public.is_admin(auth.uid())
  );

CREATE OR REPLACE FUNCTION public.avd_guard_review_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_admin(auth.uid()) THEN
    IF TG_OP = 'UPDATE' THEN
      IF NEW.status IS DISTINCT FROM OLD.status THEN
        NEW.status := OLD.status;
      END IF;
      IF NEW.reviewed_by IS DISTINCT FROM OLD.reviewed_by
         OR NEW.reviewed_at IS DISTINCT FROM OLD.reviewed_at
         OR NEW.rejection_reason IS DISTINCT FROM OLD.rejection_reason THEN
        NEW.reviewed_by := OLD.reviewed_by;
        NEW.reviewed_at := OLD.reviewed_at;
        NEW.rejection_reason := OLD.rejection_reason;
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_avd_guard_review_fields ON public.account_verification_documents;
CREATE TRIGGER trg_avd_guard_review_fields
  BEFORE UPDATE ON public.account_verification_documents
  FOR EACH ROW
  EXECUTE FUNCTION public.avd_guard_review_fields();

-- ─── Add nullable account_id to existing tables ─────────────────────────────
ALTER TABLE public.ads
  ADD COLUMN IF NOT EXISTS account_id uuid REFERENCES public.accounts(id) ON DELETE CASCADE;
CREATE INDEX IF NOT EXISTS idx_ads_account_id ON public.ads(account_id);

ALTER TABLE public.follows
  ADD COLUMN IF NOT EXISTS account_id uuid REFERENCES public.accounts(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS follows_account_id_idx ON public.follows(account_id);

ALTER TABLE public.seller_reviews
  ADD COLUMN IF NOT EXISTS seller_account_id uuid REFERENCES public.accounts(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS seller_reviews_seller_account_idx ON public.seller_reviews(seller_account_id);

ALTER TABLE public.conversations
  ADD COLUMN IF NOT EXISTS seller_account_id uuid REFERENCES public.accounts(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS conversations_seller_account_idx ON public.conversations(seller_account_id);

ALTER TABLE public.notifications
  ADD COLUMN IF NOT EXISTS account_id uuid REFERENCES public.accounts(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS notifications_account_id_idx ON public.notifications(account_id);

-- ─── Refresh ads RLS to include account ownership ───────────────────────────
DROP POLICY IF EXISTS "Authenticated users read active ads, own ads, or admin all" ON public.ads;
CREATE POLICY "Authenticated users read active ads, own ads, or admin all"
  ON public.ads FOR SELECT TO authenticated
  USING (
    (status = 'ACTIVE'::public.ad_status AND public.is_active_user(auth.uid()))
    OR auth.uid() = user_id
    OR public.is_admin(auth.uid())
    OR (account_id IS NOT NULL AND (
          public.is_account_owner(account_id, auth.uid())
          OR public.is_account_member(account_id, auth.uid())
        ))
  );

DROP POLICY IF EXISTS "Authenticated users can create their own ads" ON public.ads;
CREATE POLICY "Authenticated users can create their own ads"
  ON public.ads FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND public.is_active_user(auth.uid())
    AND is_featured = false
    AND views = 0
    AND (
      account_id IS NULL
      OR public.is_account_owner(account_id, auth.uid())
      OR public.is_account_member(account_id, auth.uid())
      OR public.is_admin(auth.uid())
    )
  );

DROP POLICY IF EXISTS "Owners and admins can update ads" ON public.ads;
CREATE POLICY "Owners and admins can update ads"
  ON public.ads FOR UPDATE TO authenticated
  USING (
    (auth.uid() = user_id AND public.is_active_user(auth.uid()))
    OR public.is_admin(auth.uid())
    OR (account_id IS NOT NULL AND (
          public.is_account_owner(account_id, auth.uid())
          OR EXISTS (
            SELECT 1 FROM public.account_members m
            WHERE m.account_id = account_id
              AND m.user_id = auth.uid()
              AND m.role IN ('owner', 'admin')
          )
        ))
  )
  WITH CHECK (
    (auth.uid() = user_id AND public.is_active_user(auth.uid()))
    OR public.is_admin(auth.uid())
    OR (account_id IS NOT NULL AND (
          public.is_account_owner(account_id, auth.uid())
          OR EXISTS (
            SELECT 1 FROM public.account_members m
            WHERE m.account_id = account_id
              AND m.user_id = auth.uid()
              AND m.role IN ('owner', 'admin')
          )
        ))
  );

DROP POLICY IF EXISTS "Owners and admins can delete ads" ON public.ads;
CREATE POLICY "Owners and admins can delete ads"
  ON public.ads FOR DELETE TO authenticated
  USING (
    (auth.uid() = user_id AND public.is_active_user(auth.uid()))
    OR public.is_admin(auth.uid())
    OR (account_id IS NOT NULL AND (
          public.is_account_owner(account_id, auth.uid())
          OR EXISTS (
            SELECT 1 FROM public.account_members m
            WHERE m.account_id = account_id
              AND m.user_id = auth.uid()
              AND m.role IN ('owner', 'admin')
          )
        ))
  );

CREATE OR REPLACE FUNCTION public.protect_ad_account_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_admin(auth.uid()) THEN
    IF NEW.account_id IS DISTINCT FROM OLD.account_id THEN
      RAISE EXCEPTION 'Only administrators can change the listing account';
    END IF;
    IF NEW.user_id IS DISTINCT FROM OLD.user_id THEN
      RAISE EXCEPTION 'Only administrators can change listing ownership';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_ad_account_fields ON public.ads;
CREATE TRIGGER trg_protect_ad_account_fields
  BEFORE UPDATE ON public.ads
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_ad_account_fields();

-- ─── follows: keep public read; writes stay follower-based ──────────────────
-- (account_id added above; follow target account resolved by app/backfill)

-- ─── seller_reviews / conversations / notifications: account context added ──
-- (RLS unchanged in this phase; participants/user-based remain)

-- Done. Run multi_account_phase2_backfill.sql to populate default accounts.
