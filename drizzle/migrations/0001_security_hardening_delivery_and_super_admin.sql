-- 1. Grant super_admin to owner account
INSERT INTO public.user_roles (user_id, role)
VALUES ('e6122bee-b356-4f1c-b82a-e598ab4cf345', 'super_admin')
ON CONFLICT (user_id, role) DO NOTHING;

-- 2. Harden helper functions against cross-user probing
CREATE OR REPLACE FUNCTION public.is_active_user(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT (_user_id = auth.uid() OR auth.uid() IS NULL)
    AND EXISTS (
      SELECT 1
      FROM public.profiles
      WHERE id = _user_id
        AND status = 'ACTIVE'::user_status
    )
$$;

CREATE OR REPLACE FUNCTION public.is_super_admin(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT (_user_id = auth.uid() OR auth.uid() IS NULL)
    AND EXISTS (
      SELECT 1
      FROM public.user_roles
      WHERE user_id = _user_id
        AND role = 'super_admin'::app_role
    )
$$;

CREATE OR REPLACE FUNCTION public.is_admin(_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT (_user_id = auth.uid() OR auth.uid() IS NULL)
    AND EXISTS (
      SELECT 1
      FROM public.user_roles
      WHERE user_id = _user_id
        AND role IN ('admin'::app_role, 'super_admin'::app_role)
    )
$$;

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT (_user_id = auth.uid() OR auth.uid() IS NULL)
    AND EXISTS (
      SELECT 1
      FROM public.user_roles
      WHERE user_id = _user_id
        AND role = _role
    )
$$;

CREATE OR REPLACE FUNCTION public.is_conversation_participant(_conversation_id uuid, _user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT (_user_id = auth.uid() OR auth.uid() IS NULL)
    AND EXISTS (
      SELECT 1
      FROM public.conversation_participants
      WHERE conversation_id = _conversation_id
        AND user_id = _user_id
    )
$$;

REVOKE EXECUTE ON FUNCTION public.is_active_user(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.is_active_user(uuid) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.is_super_admin(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.is_super_admin(uuid) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.is_admin(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.is_admin(uuid) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.is_conversation_participant(uuid, uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.is_conversation_participant(uuid, uuid) TO authenticated, service_role;

-- 3. Secure legacy account claiming (only when email is confirmed)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _legacy public.legacy_user_imports%ROWTYPE;
  _display_name TEXT;
BEGIN
  IF NEW.email_confirmed_at IS NOT NULL THEN
    SELECT * INTO _legacy
    FROM public.legacy_user_imports
    WHERE lower(email) = lower(NEW.email)
      AND claimed_by_auth_id IS NULL
    LIMIT 1;
  END IF;

  _display_name := COALESCE(
    _legacy.name,
    NULLIF(NEW.raw_user_meta_data ->> 'name', ''),
    NULLIF(NEW.raw_user_meta_data ->> 'full_name', ''),
    split_part(COALESCE(NEW.email, 'user'), '@', 1)
  );

  INSERT INTO public.profiles (
    id, email, name, phone, avatar, cover_image, bio, wilaya, commune, is_verified, status, legacy_user_id
  )
  VALUES (
    NEW.id,
    COALESCE(NEW.email, ''),
    _display_name,
    COALESCE(_legacy.phone, NEW.raw_user_meta_data ->> 'phone'),
    COALESCE(_legacy.avatar, NEW.raw_user_meta_data ->> 'avatar_url'),
    _legacy.cover_image,
    _legacy.bio,
    COALESCE(_legacy.wilaya, NEW.raw_user_meta_data ->> 'wilaya'),
    _legacy.commune,
    false,
    COALESCE(_legacy.status, 'ACTIVE'::user_status),
    _legacy.legacy_id
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, COALESCE(_legacy.role, 'user'::app_role))
  ON CONFLICT (user_id, role) DO NOTHING;

  IF _legacy.id IS NOT NULL THEN
    UPDATE public.legacy_user_imports
    SET claimed_by_auth_id = NEW.id, claimed_at = now()
    WHERE id = _legacy.id;
  END IF;

  RETURN NEW;
END;
$$;

-- 4. Protect privileged fields on profiles and restrict PII exposure
CREATE OR REPLACE FUNCTION public.protect_profile_privileged_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_admin(auth.uid()) THEN
    IF NEW.is_verified IS DISTINCT FROM OLD.is_verified
      OR NEW.status IS DISTINCT FROM OLD.status
      OR NEW.legacy_user_id IS DISTINCT FROM OLD.legacy_user_id THEN
      RAISE EXCEPTION 'Only administrators can modify verification or account status';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_profile_privileged_fields ON public.profiles;
CREATE TRIGGER trg_protect_profile_privileged_fields
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_profile_privileged_fields();

DROP POLICY IF EXISTS "Profiles are publicly viewable" ON public.profiles;
REVOKE SELECT ON public.profiles FROM anon;

CREATE POLICY "Users view own profile and admins view all"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id OR public.is_admin(auth.uid()));

DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
CREATE POLICY "Users can insert their own profile"
  ON public.profiles
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id AND is_verified = false AND status = 'ACTIVE'::user_status);

CREATE OR REPLACE VIEW public.public_seller_profiles AS
SELECT id, name, avatar, cover_image, bio, wilaya, commune, is_verified, created_at
FROM public.profiles
WHERE status = 'ACTIVE'::user_status;

GRANT SELECT ON public.public_seller_profiles TO anon, authenticated, service_role;

-- 5. Block banned users on ads
DROP POLICY IF EXISTS "Authenticated users can create their own ads" ON public.ads;
DROP POLICY IF EXISTS "Authenticated users read active ads, own ads, or admin all" ON public.ads;
DROP POLICY IF EXISTS "Owners and admins can delete ads" ON public.ads;
DROP POLICY IF EXISTS "Owners and admins can update ads" ON public.ads;

CREATE POLICY "Authenticated users can create their own ads"
  ON public.ads
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id AND public.is_active_user(auth.uid()));

CREATE POLICY "Authenticated users read active ads, own ads, or admin all"
  ON public.ads
  FOR SELECT
  TO authenticated
  USING (
    (status = 'ACTIVE'::ad_status AND public.is_active_user(auth.uid()))
    OR (auth.uid() = user_id AND public.is_active_user(auth.uid()))
    OR public.is_admin(auth.uid())
  );

CREATE POLICY "Owners and admins can update ads"
  ON public.ads
  FOR UPDATE
  TO authenticated
  USING ((auth.uid() = user_id AND public.is_active_user(auth.uid())) OR public.is_admin(auth.uid()))
  WITH CHECK ((auth.uid() = user_id AND public.is_active_user(auth.uid())) OR public.is_admin(auth.uid()));

CREATE POLICY "Owners and admins can delete ads"
  ON public.ads
  FOR DELETE
  TO authenticated
  USING ((auth.uid() = user_id AND public.is_active_user(auth.uid())) OR public.is_admin(auth.uid()));

-- 6. Enforce PENDING status on new reports
DROP POLICY IF EXISTS "Users can create reports" ON public.reports;
CREATE POLICY "Users can create reports"
  ON public.reports
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = reported_by_id
    AND status = 'PENDING'::report_status
    AND public.is_active_user(auth.uid())
  );

-- 7. Lock conversation creation/membership to start_or_get_conversation RPC
DROP POLICY IF EXISTS "Authenticated users can create conversations" ON public.conversations;
DROP POLICY IF EXISTS "Authenticated users can add conversation members" ON public.conversation_participants;

CREATE OR REPLACE FUNCTION public.start_or_get_conversation(_other_user_id uuid, _ad_id uuid DEFAULT NULL::uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _me UUID := auth.uid();
  _conv_id UUID;
BEGIN
  IF _me IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;
  IF NOT public.is_active_user(_me) THEN
    RAISE EXCEPTION 'Account is not active';
  END IF;
  IF _me = _other_user_id THEN
    RAISE EXCEPTION 'Cannot start a conversation with yourself';
  END IF;

  SELECT c.id INTO _conv_id
  FROM public.conversations c
  JOIN public.conversation_participants p1 ON p1.conversation_id = c.id AND p1.user_id = _me
  JOIN public.conversation_participants p2 ON p2.conversation_id = c.id AND p2.user_id = _other_user_id
  WHERE (_ad_id IS NULL AND c.ad_id IS NULL) OR c.ad_id = _ad_id
  LIMIT 1;

  IF _conv_id IS NOT NULL THEN
    RETURN _conv_id;
  END IF;

  INSERT INTO public.conversations (ad_id) VALUES (_ad_id) RETURNING id INTO _conv_id;
  INSERT INTO public.conversation_participants (conversation_id, user_id) VALUES (_conv_id, _me), (_conv_id, _other_user_id);

  RETURN _conv_id;
END;
$$;

DROP POLICY IF EXISTS "Participants can send messages" ON public.messages;
CREATE POLICY "Participants can send messages"
  ON public.messages
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = sender_id
    AND public.is_active_user(auth.uid())
    AND public.is_conversation_participant(conversation_id, auth.uid())
  );

-- 8. Lock notifications INSERT to admins + trigger for new messages
DROP POLICY IF EXISTS "Authenticated users can send notifications" ON public.notifications;
CREATE POLICY "Admins can send notifications"
  ON public.notifications
  FOR INSERT
  TO authenticated
  WITH CHECK (public.is_admin(auth.uid()));

CREATE OR REPLACE FUNCTION public.notify_on_new_message()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NEW.recipient_id IS NOT NULL AND NEW.recipient_id <> NEW.sender_id THEN
    INSERT INTO public.notifications (user_id, type, title, body, metadata)
    VALUES (
      NEW.recipient_id,
      'MESSAGE'::notification_type,
      'New message',
      COALESCE(left(NEW.content, 120), 'Sent a media attachment'),
      jsonb_build_object('conversation_id', NEW.conversation_id, 'sender_id', NEW.sender_id)
    );
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_notify_on_new_message ON public.messages;
CREATE TRIGGER trg_notify_on_new_message
  AFTER INSERT ON public.messages
  FOR EACH ROW
  EXECUTE FUNCTION public.notify_on_new_message();

-- 9. Restrict user_roles mutations to super_admin
DROP POLICY IF EXISTS "Admins can manage user roles" ON public.user_roles;
CREATE POLICY "Super admins can manage user roles"
  ON public.user_roles
  FOR ALL
  TO authenticated
  USING (public.is_super_admin(auth.uid()))
  WITH CHECK (public.is_super_admin(auth.uid()));

-- 10. Scope storage.objects policies to user folder
DROP POLICY IF EXISTS "Authenticated users can upload marketplace media" ON storage.objects;
DROP POLICY IF EXISTS "Public read access for marketplace media" ON storage.objects;

CREATE POLICY "Users can upload to their own folder"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'marketplace-media'
    AND (auth.uid())::text = (storage.foldername(name))[1]
    AND public.is_active_user(auth.uid())
  );

CREATE POLICY "Users and admins can read own marketplace media"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'marketplace-media'
    AND (
      (auth.uid())::text = (storage.foldername(name))[1]
      OR public.is_admin(auth.uid())
    )
  );

-- 11. Dynamic Algerian Delivery Companies table
CREATE TABLE IF NOT EXISTS public.delivery_companies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  name text NOT NULL,
  name_fr text NOT NULL,
  name_ar text NOT NULL,
  base_fee_dzd numeric NOT NULL DEFAULT 0,
  estimated_days text NOT NULL DEFAULT '1-3 days',
  supports_cod boolean NOT NULL DEFAULT true,
  supports_stop_desk boolean NOT NULL DEFAULT true,
  supports_home_delivery boolean NOT NULL DEFAULT true,
  website text,
  phone text,
  is_active boolean NOT NULL DEFAULT true,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.delivery_companies TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.delivery_companies TO authenticated;
GRANT ALL ON public.delivery_companies TO service_role;

ALTER TABLE public.delivery_companies ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public reads active delivery companies"
  ON public.delivery_companies
  FOR SELECT
  TO anon
  USING (is_active = true);

CREATE POLICY "Authenticated reads active delivery companies or admin all"
  ON public.delivery_companies
  FOR SELECT
  TO authenticated
  USING (is_active = true OR public.is_admin(auth.uid()));

CREATE POLICY "Super admins manage delivery companies"
  ON public.delivery_companies
  FOR ALL
  TO authenticated
  USING (public.is_super_admin(auth.uid()))
  WITH CHECK (public.is_super_admin(auth.uid()));

INSERT INTO public.delivery_companies (slug, name, name_fr, name_ar, base_fee_dzd, estimated_days, supports_cod, supports_stop_desk, supports_home_delivery, sort_order)
VALUES
  ('hand_to_hand', 'Hand-to-hand', 'Main propre', 'يد بيد', 0, 'Same day', true, false, false, 1),
  ('yalidine', 'Yalidine Express', 'Yalidine Express', 'ياليدين إكسبرس', 600, '1-3 days', true, true, true, 2),
  ('zr_express', 'ZR Express', 'ZR Express', 'زاد آر إكسبرس', 550, '1-3 days', true, true, true, 3),
  ('maystro', 'Maystro Delivery', 'Maystro Delivery', 'مايسترو للتوصيل', 550, '1-3 days', true, true, true, 4),
  ('guepex', 'Guepex Express', 'Guepex Express', 'غيبيكس إكسبرس', 600, '1-3 days', true, true, true, 5),
  ('nord_ouest', 'Nord et Ouest', 'Nord et Ouest', 'نور وويست', 500, '1-4 days', true, true, true, 6),
  ('anderson', 'Anderson Logistique', 'Anderson Logistique', 'أندرسون لوجستيك', 600, '2-4 days', true, true, true, 7),
  ('kazitour', 'Kazitour', 'Kazitour', 'كازيتور', 500, '1-3 days', true, true, true, 8),
  ('ems', 'EMS Champion Post', 'EMS Algérie Poste', 'البريد السريع EMS', 450, '2-5 days', true, true, true, 9),
  ('cod_local', 'Local Courier (COD)', 'Livreur local (COD)', 'توصيل محلي (الدفع عند الاستلام)', 400, '1-2 days', true, false, true, 10)
ON CONFLICT (slug) DO NOTHING;

-- 12. Platform Settings table (Super Admin site-wide controls)
CREATE TABLE IF NOT EXISTS public.platform_settings (
  id integer PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  site_name text NOT NULL DEFAULT 'MEGA Marketplace',
  tagline_en text NOT NULL DEFAULT 'Algeria''s Trusted Classifieds Marketplace',
  tagline_fr text NOT NULL DEFAULT 'La marketplace de confiance en Algérie',
  tagline_ar text NOT NULL DEFAULT 'السوق الجزائري الموثوق للإعلانات المبوبة',
  support_phone text,
  support_whatsapp text,
  support_email text,
  require_ad_approval boolean NOT NULL DEFAULT false,
  maintenance_mode boolean NOT NULL DEFAULT false,
  announcement_banner text,
  max_images_per_ad integer NOT NULL DEFAULT 8,
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT ON public.platform_settings TO anon;
GRANT SELECT, INSERT, UPDATE ON public.platform_settings TO authenticated;
GRANT ALL ON public.platform_settings TO service_role;

ALTER TABLE public.platform_settings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Platform settings are readable"
  ON public.platform_settings
  FOR SELECT
  TO anon, authenticated
  USING (true);

CREATE POLICY "Super admins update platform settings"
  ON public.platform_settings
  FOR ALL
  TO authenticated
  USING (public.is_super_admin(auth.uid()))
  WITH CHECK (public.is_super_admin(auth.uid()));

INSERT INTO public.platform_settings (id) VALUES (1) ON CONFLICT (id) DO NOTHING;