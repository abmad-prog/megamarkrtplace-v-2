-- MEGA Marketplace — Account deletion & recovery system, part 2 of 2.
-- Run AFTER account_deletion_01_enums.sql (separate SQL editor run).
-- Safe to run more than once. Does not delete existing marketplace data.
--
-- Layers:
--   * account_deletion_requests : one row per request, with scheduled date.
--   * account_deletion_audit_log: minimal audit trail.
--   * request_account_deletion() / cancel_account_deletion(): user RPCs.
--   * process_pending_deletions(): service-role / cron only.
--   * retry_account_deletion(): admin only.
-- Server time (now()) is the only clock. The client never sends dates.

-- ─── Columns ───────────────────────────────────────────────────────────────
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS deletion_requested_at timestamptz,
  ADD COLUMN IF NOT EXISTS scheduled_deletion_at timestamptz,
  ADD COLUMN IF NOT EXISTS deletion_completed_at timestamptz;

ALTER TABLE public.ads
  ADD COLUMN IF NOT EXISTS deactivated_by_deletion boolean NOT NULL DEFAULT false;

ALTER TABLE public.accounts
  ADD COLUMN IF NOT EXISTS closed_by_owner_deletion boolean NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS profiles_scheduled_deletion_idx
  ON public.profiles(scheduled_deletion_at)
  WHERE scheduled_deletion_at IS NOT NULL;

-- ─── Deletion requests ─────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.account_deletion_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL,
  account_type text,
  reason text,
  status text NOT NULL DEFAULT 'PENDING'
    CHECK (status IN ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED', 'CANCELLED')),
  requested_at timestamptz NOT NULL DEFAULT now(),
  scheduled_deletion_at timestamptz NOT NULL,
  completed_at timestamptz,
  cancelled_at timestamptz,
  failure_reason text,
  attempts integer NOT NULL DEFAULT 0,
  last_attempt_at timestamptz,
  deleted_account_ids uuid[] NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS account_deletion_requests_user_idx
  ON public.account_deletion_requests(user_id, requested_at DESC);
CREATE INDEX IF NOT EXISTS account_deletion_requests_due_idx
  ON public.account_deletion_requests(status, scheduled_deletion_at);

-- Only one open request per user (guards double submissions and races).
CREATE UNIQUE INDEX IF NOT EXISTS account_deletion_requests_one_open_idx
  ON public.account_deletion_requests(user_id)
  WHERE status IN ('PENDING', 'PROCESSING');

ALTER TABLE public.account_deletion_requests ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read own deletion requests" ON public.account_deletion_requests;
CREATE POLICY "Users read own deletion requests"
  ON public.account_deletion_requests FOR SELECT TO authenticated
  USING (user_id = auth.uid());

DROP POLICY IF EXISTS "Admins read all deletion requests" ON public.account_deletion_requests;
CREATE POLICY "Admins read all deletion requests"
  ON public.account_deletion_requests FOR SELECT TO authenticated
  USING (public.is_admin(auth.uid()));

-- No INSERT/UPDATE/DELETE policy: only the SECURITY DEFINER functions write.

GRANT SELECT ON public.account_deletion_requests TO authenticated;
GRANT ALL ON public.account_deletion_requests TO service_role;

-- ─── Audit log ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.account_deletion_audit_log (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id uuid REFERENCES public.account_deletion_requests(id) ON DELETE SET NULL,
  user_id uuid,
  actor_id uuid,
  action text NOT NULL,
  details jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS account_deletion_audit_request_idx
  ON public.account_deletion_audit_log(request_id, created_at DESC);

ALTER TABLE public.account_deletion_audit_log ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Admins read deletion audit log" ON public.account_deletion_audit_log;
CREATE POLICY "Admins read deletion audit log"
  ON public.account_deletion_audit_log FOR SELECT TO authenticated
  USING (public.is_admin(auth.uid()));

GRANT SELECT ON public.account_deletion_audit_log TO authenticated;
GRANT ALL ON public.account_deletion_audit_log TO service_role;

-- ─── Let the deletion worker set the account status ──────────────────────
-- The existing trigger blocks status changes for non-admins. The deletion
-- functions run as the signed-in user, so they set a transaction flag that
-- only these functions set. All other clients stay blocked.
CREATE OR REPLACE FUNCTION public.protect_profile_privileged_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF coalesce(current_setting('mega.deletion_worker', true), '') = 'on' THEN
    RETURN NEW;
  END IF;
  IF coalesce(current_setting('request.jwt.claim.role', true), '') = 'service_role' THEN
    RETURN NEW;
  END IF;
  IF auth.uid() IS NOT NULL AND NOT public.is_admin(auth.uid()) THEN
    IF NEW.is_verified IS DISTINCT FROM OLD.is_verified
      OR NEW.status IS DISTINCT FROM OLD.status
      OR NEW.legacy_user_id IS DISTINCT FROM OLD.legacy_user_id THEN
      RAISE EXCEPTION 'Only administrators can modify verification or account status';
    END IF;
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS trg_protect_profile_privileged_fields ON public.profiles;
CREATE TRIGGER trg_protect_profile_privileged_fields
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_profile_privileged_fields();

-- ─── Protect deletion fields from client writes ────────────────────────────
CREATE OR REPLACE FUNCTION public.protect_account_deletion_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF coalesce(current_setting('mega.deletion_worker', true), '') = 'on' THEN
    RETURN NEW;
  END IF;
  IF coalesce(current_setting('request.jwt.claim.role', true), '') = 'service_role' THEN
    RETURN NEW;
  END IF;

  IF NEW.deletion_requested_at IS DISTINCT FROM OLD.deletion_requested_at
     OR NEW.scheduled_deletion_at IS DISTINCT FROM OLD.scheduled_deletion_at
     OR NEW.deletion_completed_at IS DISTINCT FROM OLD.deletion_completed_at
     OR NEW.status IS DISTINCT FROM OLD.status THEN
    IF public.is_admin(auth.uid())
       AND NEW.status IN ('ACTIVE'::public.user_status, 'BANNED'::public.user_status, 'PENDING'::public.user_status)
       AND NEW.deletion_requested_at IS NOT DISTINCT FROM OLD.deletion_requested_at
       AND NEW.scheduled_deletion_at IS NOT DISTINCT FROM OLD.scheduled_deletion_at
       AND NEW.deletion_completed_at IS NOT DISTINCT FROM OLD.deletion_completed_at THEN
      RETURN NEW;
    END IF;
    RAISE EXCEPTION 'ACCOUNT_DELETION_FIELDS_ARE_SERVER_MANAGED';
  END IF;
  RETURN NEW;
END $$;

DROP TRIGGER IF EXISTS protect_account_deletion_fields ON public.profiles;
CREATE TRIGGER protect_account_deletion_fields
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.protect_account_deletion_fields();

-- ─── Helpers ───────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.audit_account_deletion(
  _request_id uuid,
  _user_id uuid,
  _actor_id uuid,
  _action text,
  _details jsonb DEFAULT '{}'::jsonb
)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  INSERT INTO public.account_deletion_audit_log(request_id, user_id, actor_id, action, details)
  VALUES (_request_id, _user_id, _actor_id, _action, coalesce(_details, '{}'::jsonb));
$$;

REVOKE ALL ON FUNCTION public.audit_account_deletion(uuid, uuid, uuid, text, jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.audit_account_deletion(uuid, uuid, uuid, text, jsonb) TO service_role;

-- ─── Request deletion ──────────────────────────────────────────────────────
DROP FUNCTION IF EXISTS public.request_account_deletion();

CREATE OR REPLACE FUNCTION public.request_account_deletion(p_reason text DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_profile public.profiles%ROWTYPE;
  v_existing public.account_deletion_requests%ROWTYPE;
  v_request_id uuid;
  v_scheduled timestamptz := now() + interval '30 days';
  v_account record;
  v_other_admin uuid;
  v_has_other_member boolean;
  v_closed uuid[] := '{}';
  v_ads integer := 0;
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'AUTH_REQUIRED';
  END IF;

  -- Serialise the whole flow per user.
  PERFORM pg_advisory_xact_lock(hashtextextended('account-deletion:' || v_uid::text, 0));
  -- Allow this function (and only this transaction) to write protected fields.
  PERFORM set_config('mega.deletion_worker', 'on', true);

  SELECT * INTO v_profile FROM public.profiles WHERE id = v_uid FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'PROFILE_NOT_FOUND';
  END IF;

  IF v_profile.status = 'DELETED'::public.user_status THEN
    RAISE EXCEPTION 'ACCOUNT_ALREADY_DELETED';
  END IF;

  IF v_profile.status = 'PENDING_DELETION'::public.user_status THEN
    SELECT * INTO v_existing
    FROM public.account_deletion_requests
    WHERE user_id = v_uid AND status IN ('PENDING', 'PROCESSING')
    ORDER BY requested_at DESC LIMIT 1;
    IF FOUND THEN
      RETURN jsonb_build_object(
        'request_id', v_existing.id,
        'scheduled_deletion_at', v_existing.scheduled_deletion_at,
        'already_pending', true
      );
    END IF;
    RAISE EXCEPTION 'ACCOUNT_ALREADY_PENDING_DELETION';
  END IF;

  IF v_profile.status <> 'ACTIVE'::public.user_status THEN
    RAISE EXCEPTION 'ACCOUNT_NOT_ACTIVE';
  END IF;

  IF v_reason IS NOT NULL AND length(v_reason) > 500 THEN
    RAISE EXCEPTION 'REASON_TOO_LONG';
  END IF;

  -- Business accounts owned by this user.
  FOR v_account IN
    SELECT a.id, a.display_name
    FROM public.accounts a
    WHERE a.owner_user_id = v_uid
      AND a.status = 'ACTIVE'::public.user_status
  LOOP
    SELECT m.user_id INTO v_other_admin
    FROM public.account_members m
    WHERE m.account_id = v_account.id
      AND m.user_id <> v_uid
      AND m.role IN ('owner', 'admin')
    ORDER BY m.created_at
    LIMIT 1;

    IF v_other_admin IS NOT NULL THEN
      -- Another administrator exists: transfer ownership, keep the business.
      UPDATE public.accounts
         SET owner_user_id = v_other_admin, updated_at = now()
       WHERE id = v_account.id;
      UPDATE public.account_members
         SET role = 'owner'
       WHERE account_id = v_account.id AND user_id = v_other_admin;
    ELSE
      SELECT EXISTS (
        SELECT 1 FROM public.account_members m
        WHERE m.account_id = v_account.id AND m.user_id <> v_uid
      ) INTO v_has_other_member;

      IF v_has_other_member THEN
        -- Members exist but none can administer: the owner must transfer first.
        RAISE EXCEPTION 'OWNERSHIP_TRANSFER_REQUIRED:%', v_account.display_name;
      END IF;

      -- No other member: close the business with the personal account.
      UPDATE public.accounts
         SET status = 'PENDING_DELETION'::public.user_status,
             closed_by_owner_deletion = true,
             updated_at = now()
       WHERE id = v_account.id;
      v_closed := v_closed || v_account.id;
    END IF;

    DELETE FROM public.account_members
     WHERE account_id = v_account.id AND user_id = v_uid;
  END LOOP;

  -- Leave businesses owned by other people without touching their data.
  DELETE FROM public.account_members WHERE user_id = v_uid;

  -- Hide active listings immediately.
  UPDATE public.ads
     SET status = 'DEACTIVATED'::public.ad_status,
         deactivated_by_deletion = true,
         updated_at = now()
   WHERE status IN ('ACTIVE'::public.ad_status, 'PENDING'::public.ad_status)
     AND (user_id = v_uid OR account_id = ANY(v_closed));
  GET DIAGNOSTICS v_ads = ROW_COUNT;

  UPDATE public.profiles
     SET status = 'PENDING_DELETION'::public.user_status,
         deletion_requested_at = now(),
         scheduled_deletion_at = v_scheduled,
         updated_at = now()
   WHERE id = v_uid;

  INSERT INTO public.account_deletion_requests
    (user_id, account_type, reason, scheduled_deletion_at, deleted_account_ids)
  VALUES
    (v_uid, v_profile.account_type, v_reason, v_scheduled, v_closed)
  RETURNING id INTO v_request_id;

  INSERT INTO public.notifications(user_id, type, title, body, metadata)
  VALUES (
    v_uid,
    'ACCOUNT',
    'Account scheduled for deletion',
    'Your account is disabled and will be permanently deleted on '
      || to_char(v_scheduled, 'YYYY-MM-DD') || '. You can restore it before that date.',
    jsonb_build_object('request_id', v_request_id, 'scheduled_deletion_at', v_scheduled)
  );

  PERFORM public.audit_account_deletion(
    v_request_id, v_uid, v_uid, 'REQUESTED',
    jsonb_build_object('reason_provided', v_reason IS NOT NULL, 'ads_deactivated', v_ads)
  );

  -- Revoke active sessions. A fresh login is still possible and shows the
  -- pending-deletion screen, which can restore the account.
  BEGIN
    DELETE FROM auth.sessions WHERE user_id = v_uid;
  EXCEPTION WHEN OTHERS THEN
    NULL;
  END;

  RETURN jsonb_build_object(
    'request_id', v_request_id,
    'scheduled_deletion_at', v_scheduled,
    'already_pending', false
  );
END $$;

REVOKE ALL ON FUNCTION public.request_account_deletion(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.request_account_deletion(text) TO authenticated;

-- ─── Cancel deletion (recovery) ───────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.cancel_account_deletion()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_profile public.profiles%ROWTYPE;
  v_request public.account_deletion_requests%ROWTYPE;
  v_closed uuid[];
  v_restored_ads integer := 0;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'AUTH_REQUIRED';
  END IF;

  PERFORM pg_advisory_xact_lock(hashtextextended('account-deletion:' || v_uid::text, 0));
  PERFORM set_config('mega.deletion_worker', 'on', true);

  SELECT * INTO v_profile FROM public.profiles WHERE id = v_uid FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'PROFILE_NOT_FOUND';
  END IF;
  IF v_profile.status = 'DELETED'::public.user_status THEN
    RAISE EXCEPTION 'ACCOUNT_ALREADY_DELETED';
  END IF;
  IF v_profile.status <> 'PENDING_DELETION'::public.user_status THEN
    RAISE EXCEPTION 'NO_PENDING_DELETION';
  END IF;

  SELECT * INTO v_request
  FROM public.account_deletion_requests
  WHERE user_id = v_uid AND status IN ('PENDING', 'PROCESSING')
  ORDER BY requested_at DESC
  LIMIT 1
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'NO_PENDING_DELETION';
  END IF;
  IF v_request.status = 'PROCESSING' THEN
    RAISE EXCEPTION 'DELETION_IN_PROGRESS';
  END IF;
  IF v_request.scheduled_deletion_at <= now() THEN
    RAISE EXCEPTION 'DELETION_DEADLINE_PASSED';
  END IF;

  v_closed := v_request.deleted_account_ids;

  UPDATE public.account_deletion_requests
     SET status = 'CANCELLED', cancelled_at = now(), updated_at = now()
   WHERE id = v_request.id;

  UPDATE public.profiles
     SET status = 'ACTIVE'::public.user_status,
         deletion_requested_at = NULL,
         scheduled_deletion_at = NULL,
         deletion_completed_at = NULL,
         updated_at = now()
   WHERE id = v_uid;

  UPDATE public.ads
     SET status = 'ACTIVE'::public.ad_status,
         deactivated_by_deletion = false,
         updated_at = now()
   WHERE user_id = v_uid AND deactivated_by_deletion = true;
  GET DIAGNOSTICS v_restored_ads = ROW_COUNT;

  UPDATE public.accounts
     SET status = 'ACTIVE'::public.user_status,
         closed_by_owner_deletion = false,
         updated_at = now()
   WHERE id = ANY(v_closed) AND owner_user_id = v_uid;

  INSERT INTO public.account_members(account_id, user_id, role)
  SELECT id, v_uid, 'owner'
  FROM public.accounts
  WHERE id = ANY(v_closed) AND owner_user_id = v_uid
  ON CONFLICT (account_id, user_id) DO UPDATE SET role = 'owner';

  INSERT INTO public.notifications(user_id, type, title, body, metadata)
  VALUES (
    v_uid,
    'ACCOUNT',
    'Account restored',
    'Your deletion request was cancelled. Your account is active again.',
    jsonb_build_object('request_id', v_request.id)
  );

  PERFORM public.audit_account_deletion(
    v_request.id, v_uid, v_uid, 'CANCELLED',
    jsonb_build_object('ads_restored', v_restored_ads)
  );

  RETURN jsonb_build_object(
    'request_id', v_request.id,
    'status', 'CANCELLED',
    'ads_restored', v_restored_ads
  );
END $$;

REVOKE ALL ON FUNCTION public.cancel_account_deletion() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.cancel_account_deletion() TO authenticated;

-- ─── Permanent deletion (server / cron only) ───────────────────────────────
CREATE OR REPLACE FUNCTION public.process_pending_deletions(p_limit integer DEFAULT 50)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  r record;
  v_profile public.profiles%ROWTYPE;
  v_done uuid[] := '{}';
  v_failed integer := 0;
  v_files text[] := '{}';
  v_batch text[];
BEGIN
  IF auth.uid() IS NOT NULL
     AND coalesce(current_setting('request.jwt.claim.role', true), '') <> 'service_role' THEN
    RAISE EXCEPTION 'SERVICE_ROLE_REQUIRED';
  END IF;

  FOR r IN
    SELECT *
    FROM public.account_deletion_requests
    WHERE status = 'PENDING'
      AND scheduled_deletion_at <= now()
    ORDER BY scheduled_deletion_at
    LIMIT greatest(1, least(coalesce(p_limit, 50), 500))
    FOR UPDATE SKIP LOCKED
  LOOP
    BEGIN
      PERFORM set_config('mega.deletion_worker', 'on', true);

      UPDATE public.account_deletion_requests
         SET status = 'PROCESSING',
             attempts = attempts + 1,
             last_attempt_at = now(),
             updated_at = now()
       WHERE id = r.id;

      IF r.user_id IS NULL THEN
        RAISE EXCEPTION 'MISSING_USER';
      END IF;

      SELECT * INTO v_profile FROM public.profiles WHERE id = r.user_id FOR UPDATE;
      IF NOT FOUND THEN
        -- Already processed or unknown: close the job, no data to delete.
        UPDATE public.account_deletion_requests
           SET status = 'COMPLETED', completed_at = now(), updated_at = now()
         WHERE id = r.id;
        v_done := v_done || r.id;
        CONTINUE;
      END IF;

      -- Revalidate: a recovery may have won the race.
      IF v_profile.status <> 'PENDING_DELETION'::public.user_status THEN
        UPDATE public.account_deletion_requests
           SET status = 'CANCELLED', cancelled_at = now(), updated_at = now()
         WHERE id = r.id;
        CONTINUE;
      END IF;
      IF v_profile.scheduled_deletion_at IS NULL OR v_profile.scheduled_deletion_at > now() THEN
        UPDATE public.account_deletion_requests
           SET status = 'PENDING', updated_at = now()
         WHERE id = r.id;
        CONTINUE;
      END IF;

      -- Collect personal files (ads, chat media, avatar, cover, KYC docs).
      SELECT coalesce(array_agg(x), '{}') INTO v_batch
      FROM (
        SELECT unnest(images) AS x FROM public.ads WHERE user_id = r.user_id
        UNION
        SELECT media_url FROM public.messages WHERE sender_id = r.user_id AND media_url IS NOT NULL
        UNION
        SELECT avatar FROM public.profiles WHERE id = r.user_id AND avatar IS NOT NULL
        UNION
        SELECT cover_image FROM public.profiles WHERE id = r.user_id AND cover_image IS NOT NULL
        UNION
        SELECT d.file_url FROM public.account_verification_documents d
          JOIN public.accounts a ON a.id = d.account_id
         WHERE a.owner_user_id = r.user_id
      ) s;
      v_files := v_files || coalesce(v_batch, '{}');

      -- Advertisements and personal marketplace data.
      DELETE FROM public.ads WHERE user_id = r.user_id;
      DELETE FROM public.favorites WHERE user_id = r.user_id;
      DELETE FROM public.saved_searches WHERE user_id = r.user_id;
      DELETE FROM public.user_blocks WHERE blocker_id = r.user_id OR blocked_id = r.user_id;
      DELETE FROM public.follows WHERE follower_id = r.user_id OR following_id = r.user_id;
      DELETE FROM public.phone_verifications WHERE user_id = r.user_id;
      DELETE FROM public.ad_views WHERE viewer_id = r.user_id;
      DELETE FROM public.notifications WHERE user_id = r.user_id;
      DELETE FROM public.user_roles WHERE user_id = r.user_id;
      DELETE FROM public.account_members WHERE user_id = r.user_id;
      DELETE FROM public.account_verification_documents d
        USING public.accounts a
        WHERE d.account_id = a.id AND a.owner_user_id = r.user_id;

      -- Chat media is personal data; the messages themselves stay for others.
      UPDATE public.messages
         SET media_url = NULL, media_type = NULL
       WHERE sender_id = r.user_id AND media_url IS NOT NULL;

      -- Anonymize authored reviews, keep the rating for platform integrity.
      UPDATE public.seller_reviews SET comment = NULL WHERE buyer_id = r.user_id;

      -- Keep financial identifiers out of the tombstone.
      UPDATE public.invoices SET created_by = NULL WHERE created_by = r.user_id;
      UPDATE public.legacy_user_imports SET claimed_by_auth_id = NULL WHERE claimed_by_auth_id = r.user_id;

      -- Businesses owned by the deleted user: retain legal records, hide identity.
      UPDATE public.accounts
         SET status = 'DELETED'::public.user_status,
             display_name = 'Compte supprimé',
             avatar = NULL,
             cover_image = NULL,
             bio = NULL,
             phone = NULL,
             whatsapp = NULL,
             slug = NULL,
             updated_at = now()
       WHERE owner_user_id = r.user_id;

      -- Tombstone profile: keeps other users' conversations and reviews intact.
      UPDATE public.profiles
         SET name = 'Compte supprimé',
             email = 'deleted+' || r.id::text || '@removed.invalid',
             phone = NULL,
             whatsapp = NULL,
             avatar = NULL,
             cover_image = NULL,
             bio = NULL,
             wilaya = NULL,
             commune = NULL,
             show_phone = false,
             status = 'DELETED'::public.user_status,
             deletion_completed_at = now(),
             updated_at = now()
       WHERE id = r.user_id;

      -- Disable the auth identity permanently. The password hash is replaced
      -- with an invalid value, so no login or reset can succeed.
      BEGIN
        UPDATE auth.users
           SET email = 'deleted+' || r.id::text || '@removed.invalid',
               encrypted_password = '!',
               banned_until = 'infinity',
               updated_at = now()
         WHERE id = r.user_id;
        DELETE FROM auth.sessions WHERE user_id = r.user_id;
        DELETE FROM auth.refresh_tokens WHERE user_id = r.user_id::text;
      EXCEPTION WHEN OTHERS THEN
        NULL;
      END;

      UPDATE public.account_deletion_requests
         SET status = 'COMPLETED',
             completed_at = now(),
             failure_reason = NULL,
             updated_at = now()
       WHERE id = r.id;

      PERFORM public.audit_account_deletion(
        r.id, r.user_id, NULL, 'COMPLETED', jsonb_build_object('attempts', r.attempts + 1)
      );

      v_done := v_done || r.id;
    EXCEPTION WHEN OTHERS THEN
      UPDATE public.account_deletion_requests
         SET status = 'FAILED',
             failure_reason = left(SQLERRM, 500),
             updated_at = now()
       WHERE id = r.id;
      PERFORM public.audit_account_deletion(
        r.id, r.user_id, NULL, 'FAILED', jsonb_build_object('error', left(SQLERRM, 500))
      );
      v_failed := v_failed + 1;
    END;
  END LOOP;

  RETURN jsonb_build_object(
    'processed', coalesce(array_length(v_done, 1), 0),
    'failed', v_failed,
    'request_ids', to_jsonb(v_done),
    'files', to_jsonb(v_files)
  );
END $$;

REVOKE ALL ON FUNCTION public.process_pending_deletions(integer) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.process_pending_deletions(integer) TO service_role;

-- ─── Admin: retry a failed job ─────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.retry_account_deletion(p_request_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_row public.account_deletion_requests%ROWTYPE;
BEGIN
  IF v_uid IS NULL OR NOT public.is_admin(v_uid) THEN
    RAISE EXCEPTION 'ADMIN_REQUIRED';
  END IF;

  SELECT * INTO v_row
  FROM public.account_deletion_requests
  WHERE id = p_request_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'REQUEST_NOT_FOUND';
  END IF;
  IF v_row.status <> 'FAILED' THEN
    RAISE EXCEPTION 'ONLY_FAILED_JOBS_CAN_BE_RETRIED';
  END IF;

  UPDATE public.account_deletion_requests
     SET status = 'PENDING',
         failure_reason = NULL,
         scheduled_deletion_at = now(),
         updated_at = now()
   WHERE id = p_request_id;

  PERFORM public.audit_account_deletion(
    p_request_id, v_row.user_id, v_uid, 'ADMIN_RETRY', '{}'::jsonb
  );

  RETURN jsonb_build_object('request_id', p_request_id, 'status', 'PENDING');
END $$;

REVOKE ALL ON FUNCTION public.retry_account_deletion(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.retry_account_deletion(uuid) TO authenticated;

-- ─── Public seller view ───────────────────────────────────────────────────
-- The existing public.public_seller_profiles view is NOT recreated here.
-- It already filters status = 'ACTIVE', so PENDING_DELETION and DELETED
-- accounts never appear as active sellers. Recreating it would change its
-- column list and could break the app or dependent objects.
-- Verify once with:
--   SELECT pg_get_viewdef('public.public_seller_profiles'::regclass, true);
-- The definition must contain: WHERE (status = 'ACTIVE'::user_status)

-- ─── Schedule the daily purge (optional, needs pg_cron) ────────────────────
-- Enable pg_cron in Database -> Extensions, then run once:
--
-- SELECT cron.schedule(
--   'mega-account-deletion',
--   '15 2 * * *',
--   $cron$ SELECT public.process_pending_deletions(200); $cron$
-- );
--
-- Storage files are removed by the account-deletion-cron Edge Function.
-- See docs/account-deletion-system.md.
