-- MEGA Marketplace — Phase 2 (optional backfill).
-- Creates one default account per existing profile and links legacy data.
-- Idempotent: safe to re-run. Run AFTER multi_account_phase2.sql.

-- 1. Default accounts (one per profile that has none yet).
INSERT INTO public.accounts (owner_user_id, account_type, display_name, status, onboarding_completed, created_at, updated_at)
SELECT p.id,
       CASE WHEN p.account_type = 'business' THEN 'store' ELSE 'individual' END,
       COALESCE(NULLIF(p.name, ''), split_part(COALESCE(p.email, 'user'), '@', 1)),
       COALESCE(p.status, 'ACTIVE'::public.user_status),
       COALESCE(p.onboarding_completed, false),
       now(),
       now()
FROM public.profiles p
WHERE NOT EXISTS (
  SELECT 1 FROM public.accounts a WHERE a.owner_user_id = p.id
);

-- 2. Owner membership rows.
INSERT INTO public.account_members (account_id, user_id, role)
SELECT a.id, a.owner_user_id, 'owner'
FROM public.accounts a
WHERE NOT EXISTS (
  SELECT 1 FROM public.account_members m
  WHERE m.account_id = a.id AND m.user_id = a.owner_user_id
);

-- 3. Extension rows for each account type.
INSERT INTO public.individual_accounts (account_id)
SELECT a.id FROM public.accounts a
WHERE a.account_type = 'individual'
  AND NOT EXISTS (SELECT 1 FROM public.individual_accounts i WHERE i.account_id = a.id);

INSERT INTO public.stores (account_id, store_name)
SELECT a.id, a.display_name
FROM public.accounts a
WHERE a.account_type = 'store'
  AND NOT EXISTS (SELECT 1 FROM public.stores s WHERE s.account_id = a.id);

INSERT INTO public.agencies (account_id, agency_name)
SELECT a.id, a.display_name
FROM public.accounts a
WHERE a.account_type = 'agency'
  AND NOT EXISTS (SELECT 1 FROM public.agencies g WHERE g.account_id = a.id);

INSERT INTO public.service_providers (account_id, profession)
SELECT a.id, 'Service provider'
FROM public.accounts a
WHERE a.account_type = 'service_provider'
  AND NOT EXISTS (SELECT 1 FROM public.service_providers sp WHERE sp.account_id = a.id);

-- 4. Link ads to the owner's default account.
UPDATE public.ads a
SET account_id = (
  SELECT acc.id
  FROM public.accounts acc
  WHERE acc.owner_user_id = a.user_id
  ORDER BY acc.created_at ASC
  LIMIT 1
)
WHERE a.account_id IS NULL;

-- 5. Link follows (followed seller) to that seller's default account.
UPDATE public.follows f
SET account_id = (
  SELECT acc.id
  FROM public.accounts acc
  WHERE acc.owner_user_id = f.following_id
  ORDER BY acc.created_at ASC
  LIMIT 1
)
WHERE f.account_id IS NULL;

-- 6. Link seller reviews to the seller's default account.
UPDATE public.seller_reviews r
SET seller_account_id = (
  SELECT acc.id
  FROM public.accounts acc
  WHERE acc.owner_user_id = r.seller_id
  ORDER BY acc.created_at ASC
  LIMIT 1
)
WHERE r.seller_account_id IS NULL;

-- 7. Link conversations to the ad's account (or the seller's default account).
UPDATE public.conversations c
SET seller_account_id = COALESCE(
  (SELECT a.account_id FROM public.ads a WHERE a.id = c.ad_id),
  (SELECT acc.id
     FROM public.ads a
     JOIN public.accounts acc ON acc.owner_user_id = a.user_id
     WHERE a.id = c.ad_id
     ORDER BY acc.created_at ASC
     LIMIT 1)
)
WHERE c.seller_account_id IS NULL
  AND c.ad_id IS NOT NULL;

-- notifications.account_id stays user-scoped (NULL) in this phase.
