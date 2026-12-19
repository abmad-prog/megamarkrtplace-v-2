-- MEGA Marketplace — Account deletion extras, part 3 of 3.
-- Run AFTER account_deletion_02_system.sql, in a separate SQL editor run.
-- Safe to run more than once. Does not delete existing marketplace data.
--
-- Adds:
--   * legal hold (admin) that stops the purge
--   * data export for the signed-in user

-- ─── Legal hold columns ────────────────────────────────────────────────────
ALTER TABLE public.account_deletion_requests
  ADD COLUMN IF NOT EXISTS legal_hold boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS legal_hold_reason text,
  ADD COLUMN IF NOT EXISTS legal_hold_at timestamptz,
  ADD COLUMN IF NOT EXISTS legal_hold_by uuid;

-- ─── Purge: respect legal hold ─────────────────────────────────────────────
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
      AND legal_hold = false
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
        UPDATE public.account_deletion_requests
           SET status = 'COMPLETED', completed_at = now(), updated_at = now()
         WHERE id = r.id;
        v_done := v_done || r.id;
        CONTINUE;
      END IF;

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

      UPDATE public.messages
         SET media_url = NULL, media_type = NULL
       WHERE sender_id = r.user_id AND media_url IS NOT NULL;

      UPDATE public.seller_reviews SET comment = NULL WHERE buyer_id = r.user_id;

      UPDATE public.invoices SET created_by = NULL WHERE created_by = r.user_id;
      UPDATE public.legacy_user_imports SET claimed_by_auth_id = NULL WHERE claimed_by_auth_id = r.user_id;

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

-- ─── Admin: legal hold ─────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.set_account_deletion_legal_hold(
  p_request_id uuid,
  p_hold boolean,
  p_reason text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_row public.account_deletion_requests%ROWTYPE;
  v_reason text := nullif(btrim(coalesce(p_reason, '')), '');
BEGIN
  IF v_uid IS NULL OR NOT public.is_admin(v_uid) THEN
    RAISE EXCEPTION 'ADMIN_REQUIRED';
  END IF;
  IF p_hold AND v_reason IS NULL THEN
    RAISE EXCEPTION 'REASON_REQUIRED';
  END IF;
  IF NOT p_hold THEN
    v_reason := NULL;
  END IF;

  SELECT * INTO v_row
  FROM public.account_deletion_requests
  WHERE id = p_request_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'REQUEST_NOT_FOUND';
  END IF;
  IF v_row.status IN ('COMPLETED', 'CANCELLED') THEN
    RAISE EXCEPTION 'REQUEST_ALREADY_CLOSED';
  END IF;

  UPDATE public.account_deletion_requests
     SET legal_hold = p_hold,
         legal_hold_reason = v_reason,
         legal_hold_at = CASE WHEN p_hold THEN now() ELSE NULL END,
         legal_hold_by = CASE WHEN p_hold THEN v_uid ELSE NULL END,
         updated_at = now()
   WHERE id = p_request_id;

  PERFORM public.audit_account_deletion(
    p_request_id,
    v_row.user_id,
    v_uid,
    CASE WHEN p_hold THEN 'ADMIN_LEGAL_HOLD' ELSE 'ADMIN_LEGAL_HOLD_RELEASED' END,
    jsonb_build_object('reason', v_reason)
  );

  RETURN jsonb_build_object('request_id', p_request_id, 'legal_hold', p_hold);
END $$;

REVOKE ALL ON FUNCTION public.set_account_deletion_legal_hold(uuid, boolean, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_account_deletion_legal_hold(uuid, boolean, text) TO authenticated;

-- ─── User: export my data before deletion ──────────────────────────────────
CREATE OR REPLACE FUNCTION public.export_my_account_data()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_result jsonb;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'AUTH_REQUIRED';
  END IF;

  SELECT jsonb_build_object(
    'exported_at', now(),
    'profile', (
      SELECT to_jsonb(p) FROM public.profiles p WHERE p.id = v_uid
    ),
    'ads', coalesce((
      SELECT jsonb_agg(to_jsonb(a) ORDER BY a.created_at DESC)
      FROM public.ads a WHERE a.user_id = v_uid
    ), '[]'::jsonb),
    'messages_sent', coalesce((
      SELECT jsonb_agg(to_jsonb(m) ORDER BY m.created_at DESC)
      FROM (
        SELECT * FROM public.messages
        WHERE sender_id = v_uid
        ORDER BY created_at DESC
        LIMIT 5000
      ) m
    ), '[]'::jsonb),
    'reviews_written', coalesce((
      SELECT jsonb_agg(to_jsonb(r))
      FROM public.seller_reviews r WHERE r.buyer_id = v_uid
    ), '[]'::jsonb),
    'favorites', coalesce((
      SELECT jsonb_agg(to_jsonb(f))
      FROM public.favorites f WHERE f.user_id = v_uid
    ), '[]'::jsonb),
    'follows', coalesce((
      SELECT jsonb_agg(to_jsonb(f))
      FROM public.follows f
      WHERE f.follower_id = v_uid OR f.following_id = v_uid
    ), '[]'::jsonb),
    'invoices', coalesce((
      SELECT jsonb_agg(to_jsonb(i))
      FROM public.invoices i WHERE i.created_by = v_uid
    ), '[]'::jsonb),
    'businesses', coalesce((
      SELECT jsonb_agg(to_jsonb(a))
      FROM public.accounts a
      WHERE a.owner_user_id = v_uid
         OR a.id IN (SELECT m.account_id FROM public.account_members m WHERE m.user_id = v_uid)
    ), '[]'::jsonb),
    'deletion_requests', coalesce((
      SELECT jsonb_agg(to_jsonb(d) ORDER BY d.requested_at DESC)
      FROM public.account_deletion_requests d WHERE d.user_id = v_uid
    ), '[]'::jsonb)
  ) INTO v_result;

  RETURN v_result;
END $$;

REVOKE ALL ON FUNCTION public.export_my_account_data() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.export_my_account_data() TO authenticated;

-- Check the daily purge schedule (needs pg_cron):
--   SELECT cron.schedule(
--     'mega-account-deletion',
--     '15 2 * * *',
--     $cron$ SELECT public.process_pending_deletions(200); $cron$
--   );
