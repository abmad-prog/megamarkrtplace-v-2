-- MEGA Marketplace — all migrations in one script.
-- Run in Supabase SQL Editor on a fresh project, top to bottom, in a single Run.

-- ============================================================
-- FILE: drizzle/migrations/0000_create_mega_marketplace_schema.sql
-- ============================================================
-- ─── Enums ──────────────────────────────────────────────────────────────────
CREATE TYPE public.app_role AS ENUM ('user', 'admin', 'super_admin');
CREATE TYPE public.user_status AS ENUM ('ACTIVE', 'BANNED', 'PENDING');
CREATE TYPE public.ad_condition AS ENUM ('NEW', 'USED', 'REFURBISHED');
CREATE TYPE public.ad_status AS ENUM ('ACTIVE', 'SOLD', 'DEACTIVATED', 'PENDING');
CREATE TYPE public.media_type AS ENUM ('IMAGE', 'VIDEO', 'AUDIO', 'VOICE_NOTE');
CREATE TYPE public.notification_type AS ENUM ('MESSAGE', 'FAVORITE', 'LISTING_UPDATE', 'ADMIN_ANNOUNCEMENT');
CREATE TYPE public.report_reason AS ENUM ('SPAM', 'FRAUD', 'INAPPROPRIATE', 'FAKE_LISTING', 'HARASSMENT', 'OTHER');
CREATE TYPE public.report_status AS ENUM ('PENDING', 'UNDER_REVIEW', 'RESOLVED', 'DISMISSED');
CREATE TYPE public.report_priority AS ENUM ('LOW', 'MEDIUM', 'HIGH');

-- ─── Profiles ───────────────────────────────────────────────────────────────
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  name TEXT NOT NULL,
  phone TEXT,
  whatsapp TEXT,
  avatar TEXT,
  cover_image TEXT,
  bio TEXT,
  wilaya TEXT,
  commune TEXT,
  is_verified BOOLEAN NOT NULL DEFAULT false,
  status public.user_status NOT NULL DEFAULT 'ACTIVE',
  legacy_user_id TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT ON public.profiles TO anon;
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- ─── User Roles (Separate table for security) ───────────────────────────────
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role public.app_role NOT NULL DEFAULT 'user',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

REVOKE EXECUTE ON FUNCTION public.has_role(UUID, public.app_role) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_role(UUID, public.app_role) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.is_admin(_user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role IN ('admin', 'super_admin')
  )
$$;

REVOKE EXECUTE ON FUNCTION public.is_admin(UUID) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.is_admin(UUID) TO authenticated, service_role;

-- Policies on user_roles
CREATE POLICY "Users can view their own roles"
  ON public.user_roles FOR SELECT TO authenticated
  USING (auth.uid() = user_id OR public.is_admin(auth.uid()));

CREATE POLICY "Admins can manage user roles"
  ON public.user_roles FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- Policies on profiles
CREATE POLICY "Profiles are publicly viewable"
  ON public.profiles FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY "Users can insert their own profile"
  ON public.profiles FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
  ON public.profiles FOR UPDATE TO authenticated
  USING (auth.uid() = id OR public.is_admin(auth.uid()))
  WITH CHECK (auth.uid() = id OR public.is_admin(auth.uid()));

-- ─── Legacy User Imports (for migrating existing accounts safely) ───────────
CREATE TABLE public.legacy_user_imports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  legacy_id TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  phone TEXT,
  avatar TEXT,
  cover_image TEXT,
  bio TEXT,
  wilaya TEXT,
  commune TEXT,
  role public.app_role NOT NULL DEFAULT 'user',
  status public.user_status NOT NULL DEFAULT 'ACTIVE',
  claimed_by_auth_id UUID UNIQUE,
  claimed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT ALL ON public.legacy_user_imports TO service_role;
ALTER TABLE public.legacy_user_imports ENABLE ROW LEVEL SECURITY;

-- ─── Categories ─────────────────────────────────────────────────────────────
CREATE TABLE public.categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  name_fr TEXT NOT NULL,
  name_ar TEXT NOT NULL,
  icon TEXT NOT NULL DEFAULT 'Tag',
  slug TEXT NOT NULL UNIQUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT SELECT ON public.categories TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.categories TO authenticated;
GRANT ALL ON public.categories TO service_role;

ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Categories are publicly readable"
  ON public.categories FOR SELECT TO anon, authenticated
  USING (true);

CREATE POLICY "Admins can manage categories"
  ON public.categories FOR ALL TO authenticated
  USING (public.is_admin(auth.uid()))
  WITH CHECK (public.is_admin(auth.uid()));

-- Seed default categories
INSERT INTO public.categories (name, name_fr, name_ar, icon, slug, sort_order) VALUES
  ('Vehicles', 'Véhicules', 'سيارات ومركبات', 'Car', 'vehicles', 1),
  ('Real Estate', 'Immobilier', 'عقارات', 'Home', 'real-estate', 2),
  ('Mobile Phones', 'Téléphones', 'هواتف نقالة', 'Smartphone', 'mobile-phones', 3),
  ('Electronics', 'Électronique', 'إلكترونيات', 'Laptop', 'electronics', 4),
  ('Home & Furniture', 'Maison & Meubles', 'أثاث ومنزل', 'Armchair', 'home-furniture', 5),
  ('Fashion', 'Mode & Vêtements', 'أزياء وملابس', 'Shirt', 'fashion', 6),
  ('Jobs', 'Emploi', 'وظائف', 'Briefcase', 'jobs', 7),
  ('Services', 'Services', 'خدمات', 'Wrench', 'services', 8),
  ('Pets', 'Animaux', 'حيوانات', 'PawPrint', 'pets', 9),
  ('Education', 'Formation & Cours', 'تعليم ودورات', 'GraduationCap', 'education', 10),
  ('Sports', 'Sport & Loisirs', 'رياضة وترفيه', 'Dumbbell', 'sports', 11),
  ('Books', 'Livres', 'كتب', 'BookOpen', 'books', 12)
ON CONFLICT (slug) DO NOTHING;

-- ─── Ads (Listings) ─────────────────────────────────────────────────────────
CREATE TABLE public.ads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  price NUMERIC(12, 2) NOT NULL DEFAULT 0,
  negotiable BOOLEAN NOT NULL DEFAULT false,
  condition public.ad_condition NOT NULL DEFAULT 'USED',
  status public.ad_status NOT NULL DEFAULT 'ACTIVE',
  is_featured BOOLEAN NOT NULL DEFAULT false,
  views INTEGER NOT NULL DEFAULT 0,
  images TEXT[] NOT NULL DEFAULT '{}',
  wilaya TEXT NOT NULL,
  commune TEXT NOT NULL DEFAULT '',
  phone TEXT,
  whatsapp TEXT,
  delivery_options TEXT[] NOT NULL DEFAULT '{}',
  payment_options TEXT[] NOT NULL DEFAULT '{}',
  category_id UUID NOT NULL REFERENCES public.categories(id) ON DELETE RESTRICT,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  legacy_id TEXT UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_ads_user_id ON public.ads(user_id);
CREATE INDEX idx_ads_category_id ON public.ads(category_id);
CREATE INDEX idx_ads_status ON public.ads(status);
CREATE INDEX idx_ads_wilaya ON public.ads(wilaya);
CREATE INDEX idx_ads_is_featured ON public.ads(is_featured);
CREATE INDEX idx_ads_created_at ON public.ads(created_at DESC);

GRANT SELECT ON public.ads TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ads TO authenticated;
GRANT ALL ON public.ads TO service_role;

ALTER TABLE public.ads ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Active ads are publicly readable"
  ON public.ads FOR SELECT TO anon
  USING (status = 'ACTIVE');

CREATE POLICY "Authenticated users read active ads, own ads, or admin all"
  ON public.ads FOR SELECT TO authenticated
  USING (status = 'ACTIVE' OR auth.uid() = user_id OR public.is_admin(auth.uid()));

CREATE POLICY "Authenticated users can create their own ads"
  ON public.ads FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Owners and admins can update ads"
  ON public.ads FOR UPDATE TO authenticated
  USING (auth.uid() = user_id OR public.is_admin(auth.uid()))
  WITH CHECK (auth.uid() = user_id OR public.is_admin(auth.uid()));

CREATE POLICY "Owners and admins can delete ads"
  ON public.ads FOR DELETE TO authenticated
  USING (auth.uid() = user_id OR public.is_admin(auth.uid()));

-- RPC to increment ad views safely
CREATE OR REPLACE FUNCTION public.increment_ad_views(_ad_id UUID)
RETURNS VOID
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE public.ads
  SET views = views + 1
  WHERE id = _ad_id AND status = 'ACTIVE';
$$;

GRANT EXECUTE ON FUNCTION public.increment_ad_views(UUID) TO anon, authenticated, service_role;

-- ─── Favorites ──────────────────────────────────────────────────────────────
CREATE TABLE public.favorites (
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  ad_id UUID NOT NULL REFERENCES public.ads(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, ad_id)
);

CREATE INDEX idx_favorites_user_id ON public.favorites(user_id);
CREATE INDEX idx_favorites_ad_id ON public.favorites(ad_id);

GRANT SELECT, INSERT, DELETE ON public.favorites TO authenticated;
GRANT ALL ON public.favorites TO service_role;

ALTER TABLE public.favorites ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read their own favorites"
  ON public.favorites FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can add their own favorites"
  ON public.favorites FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can remove their own favorites"
  ON public.favorites FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- ─── Saved Searches ─────────────────────────────────────────────────────────
CREATE TABLE public.saved_searches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  query TEXT DEFAULT '',
  category_slug TEXT DEFAULT '',
  wilaya TEXT DEFAULT '',
  commune TEXT DEFAULT '',
  min_price NUMERIC(12, 2),
  max_price NUMERIC(12, 2),
  condition TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_saved_searches_user_id ON public.saved_searches(user_id);

GRANT SELECT, INSERT, DELETE ON public.saved_searches TO authenticated;
GRANT ALL ON public.saved_searches TO service_role;

ALTER TABLE public.saved_searches ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage their own saved searches"
  ON public.saved_searches FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- ─── Conversations & Messages ───────────────────────────────────────────────
CREATE TABLE public.conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ad_id UUID REFERENCES public.ads(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.conversation_participants (
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  PRIMARY KEY (conversation_id, user_id)
);

CREATE INDEX idx_conv_participants_user ON public.conversation_participants(user_id);

CREATE OR REPLACE FUNCTION public.is_conversation_participant(_conversation_id UUID, _user_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.conversation_participants
    WHERE conversation_id = _conversation_id
      AND user_id = _user_id
  )
$$;

REVOKE EXECUTE ON FUNCTION public.is_conversation_participant(UUID, UUID) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.is_conversation_participant(UUID, UUID) TO authenticated, service_role;

GRANT SELECT, INSERT, UPDATE ON public.conversations TO authenticated;
GRANT ALL ON public.conversations TO service_role;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Participants can view conversations"
  ON public.conversations FOR SELECT TO authenticated
  USING (public.is_conversation_participant(id, auth.uid()));

CREATE POLICY "Authenticated users can create conversations"
  ON public.conversations FOR INSERT TO authenticated
  WITH CHECK (true);

CREATE POLICY "Participants can update conversations"
  ON public.conversations FOR UPDATE TO authenticated
  USING (public.is_conversation_participant(id, auth.uid()));

GRANT SELECT, INSERT ON public.conversation_participants TO authenticated;
GRANT ALL ON public.conversation_participants TO service_role;
ALTER TABLE public.conversation_participants ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Participants can view conversation members"
  ON public.conversation_participants FOR SELECT TO authenticated
  USING (public.is_conversation_participant(conversation_id, auth.uid()));

CREATE POLICY "Authenticated users can add conversation members"
  ON public.conversation_participants FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id OR public.is_conversation_participant(conversation_id, auth.uid()));

CREATE TABLE public.messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  conversation_id UUID NOT NULL REFERENCES public.conversations(id) ON DELETE CASCADE,
  sender_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  recipient_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  content TEXT,
  media_url TEXT,
  media_type public.media_type,
  is_read BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_messages_conversation_id ON public.messages(conversation_id, created_at);
CREATE INDEX idx_messages_sender_id ON public.messages(sender_id);
CREATE INDEX idx_messages_recipient_unread ON public.messages(recipient_id, is_read);

GRANT SELECT, INSERT, UPDATE ON public.messages TO authenticated;
GRANT ALL ON public.messages TO service_role;

ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Participants can read conversation messages"
  ON public.messages FOR SELECT TO authenticated
  USING (public.is_conversation_participant(conversation_id, auth.uid()));

CREATE POLICY "Participants can send messages"
  ON public.messages FOR INSERT TO authenticated
  WITH CHECK (
    auth.uid() = sender_id
    AND public.is_conversation_participant(conversation_id, auth.uid())
  );

CREATE POLICY "Recipients can mark messages read"
  ON public.messages FOR UPDATE TO authenticated
  USING (public.is_conversation_participant(conversation_id, auth.uid()));

-- Helper RPC to start or find a 1-on-1 conversation between current user and another user (optionally for an ad)
CREATE OR REPLACE FUNCTION public.start_or_get_conversation(_other_user_id UUID, _ad_id UUID DEFAULT NULL)
RETURNS UUID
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

REVOKE EXECUTE ON FUNCTION public.start_or_get_conversation(UUID, UUID) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.start_or_get_conversation(UUID, UUID) TO authenticated, service_role;

-- ─── Notifications ──────────────────────────────────────────────────────────
CREATE TABLE public.notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  type public.notification_type NOT NULL DEFAULT 'LISTING_UPDATE',
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  is_read BOOLEAN NOT NULL DEFAULT false,
  metadata JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_notifications_user_id ON public.notifications(user_id, created_at DESC);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.notifications TO authenticated;
GRANT ALL ON public.notifications TO service_role;

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users read their own notifications"
  ON public.notifications FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users update their own notifications"
  ON public.notifications FOR UPDATE TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users delete their own notifications"
  ON public.notifications FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Authenticated users can send notifications"
  ON public.notifications FOR INSERT TO authenticated
  WITH CHECK (true);

-- ─── Reports ────────────────────────────────────────────────────────────────
CREATE TABLE public.reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  reason public.report_reason NOT NULL,
  description TEXT,
  status public.report_status NOT NULL DEFAULT 'PENDING',
  priority public.report_priority NOT NULL DEFAULT 'MEDIUM',
  reported_by_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  ad_id UUID REFERENCES public.ads(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_reports_status ON public.reports(status);
CREATE INDEX idx_reports_ad_id ON public.reports(ad_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.reports TO authenticated;
GRANT ALL ON public.reports TO service_role;

ALTER TABLE public.reports ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can create reports"
  ON public.reports FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = reported_by_id);

CREATE POLICY "Users see own reports and admins see all"
  ON public.reports FOR SELECT TO authenticated
  USING (auth.uid() = reported_by_id OR public.is_admin(auth.uid()));

CREATE POLICY "Admins can update reports"
  ON public.reports FOR UPDATE TO authenticated
  USING (public.is_admin(auth.uid()));

CREATE POLICY "Admins can delete reports"
  ON public.reports FOR DELETE TO authenticated
  USING (public.is_admin(auth.uid()));

-- ─── Contact Messages ───────────────────────────────────────────────────────
CREATE TABLE public.contact_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

GRANT INSERT ON public.contact_messages TO anon, authenticated;
GRANT SELECT ON public.contact_messages TO authenticated;
GRANT ALL ON public.contact_messages TO service_role;

ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can submit a contact message"
  ON public.contact_messages FOR INSERT TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Admins can read contact messages"
  ON public.contact_messages FOR SELECT TO authenticated
  USING (public.is_admin(auth.uid()));

-- ─── Auth Signup Trigger (auto-creates profile + default role + legacy claim) ──
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _legacy public.legacy_user_imports%ROWTYPE;
  _display_name TEXT;
BEGIN
  SELECT * INTO _legacy
  FROM public.legacy_user_imports
  WHERE lower(email) = lower(NEW.email)
    AND claimed_by_auth_id IS NULL
  LIMIT 1;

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
    NEW.email_confirmed_at IS NOT NULL,
    COALESCE(_legacy.status, 'ACTIVE'),
    _legacy.legacy_id
  )
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, COALESCE(_legacy.role, 'user'))
  ON CONFLICT (user_id, role) DO NOTHING;

  IF _legacy.id IS NOT NULL THEN
    UPDATE public.legacy_user_imports
    SET claimed_by_auth_id = NEW.id, claimed_at = now()
    WHERE id = _legacy.id;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ─── Realtime ───────────────────────────────────────────────────────────────
ALTER PUBLICATION supabase_realtime ADD TABLE public.messages;
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;

-- ─── Storage RLS Policies for marketplace-media bucket ──────────────────────
CREATE POLICY "Public read access for marketplace media"
  ON storage.objects FOR SELECT TO anon, authenticated
  USING (bucket_id = 'marketplace-media');

CREATE POLICY "Authenticated users can upload marketplace media"
  ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'marketplace-media' AND auth.uid() IS NOT NULL);

CREATE POLICY "Users can update their own marketplace media"
  ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'marketplace-media' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can delete their own marketplace media"
  ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'marketplace-media' AND auth.uid()::text = (storage.foldername(name))[1]);

-- ============================================================
-- FILE: drizzle/migrations/0001_security_hardening_delivery_and_super_admin.sql
-- ============================================================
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
-- ============================================================
-- FILE: drizzle/migrations/0002_decouple_message_notifications.sql
-- ============================================================
DROP TRIGGER IF EXISTS trg_notify_on_new_message ON public.messages;
DROP FUNCTION IF EXISTS public.notify_on_new_message();
-- ============================================================
-- FILE: drizzle/migrations/0003_harden_security_rls_and_rpcs.sql
-- ============================================================
-- 1. Require active account status in is_admin and is_super_admin
CREATE OR REPLACE FUNCTION public.is_admin(_user_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT (_user_id = auth.uid() OR auth.uid() IS NULL)
    AND public.is_active_user(_user_id)
    AND EXISTS (
      SELECT 1
      FROM public.user_roles
      WHERE user_id = _user_id
        AND role IN ('admin'::app_role, 'super_admin'::app_role)
    )
$function$;

CREATE OR REPLACE FUNCTION public.is_super_admin(_user_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT (_user_id = auth.uid() OR auth.uid() IS NULL)
    AND public.is_active_user(_user_id)
    AND EXISTS (
      SELECT 1
      FROM public.user_roles
      WHERE user_id = _user_id
        AND role = 'super_admin'::app_role
    )
$function$;

-- Restrict execution of auth helper functions to authenticated and service_role
REVOKE EXECUTE ON FUNCTION public.is_admin(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin(uuid) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.is_super_admin(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_super_admin(uuid) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.has_role(uuid, public.app_role) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.is_active_user(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_active_user(uuid) TO authenticated, service_role;

REVOKE EXECUTE ON FUNCTION public.is_conversation_participant(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_conversation_participant(uuid, uuid) TO authenticated, service_role;

-- 2. Prevent sellers from featuring their own ads or tampering with views/ownership
DROP POLICY IF EXISTS "Authenticated users can create their own ads" ON public.ads;
CREATE POLICY "Authenticated users can create their own ads"
ON public.ads
FOR INSERT
TO authenticated
WITH CHECK (
  (
    auth.uid() = user_id
    AND public.is_active_user(auth.uid())
    AND is_featured = false
    AND views = 0
  )
  OR public.is_admin(auth.uid())
);

CREATE OR REPLACE FUNCTION public.protect_ad_privileged_fields()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_admin(auth.uid()) THEN
    IF NEW.is_featured IS DISTINCT FROM OLD.is_featured
      OR NEW.user_id IS DISTINCT FROM OLD.user_id THEN
      RAISE EXCEPTION 'Only administrators can modify featured status or listing ownership';
    END IF;
    IF NEW.views IS DISTINCT FROM OLD.views
      AND current_setting('app.internal_view_increment', true) IS DISTINCT FROM '1' THEN
      RAISE EXCEPTION 'Only the system can update listing view counts';
    END IF;
  END IF;
  RETURN NEW;
END;
$function$;

DROP TRIGGER IF EXISTS trg_protect_ad_privileged_fields ON public.ads;
CREATE TRIGGER trg_protect_ad_privileged_fields
BEFORE UPDATE ON public.ads
FOR EACH ROW
EXECUTE FUNCTION public.protect_ad_privileged_fields();

-- 3. Deduplicate listing views per signed-in non-owner user
CREATE TABLE IF NOT EXISTS public.ad_views (
  ad_id uuid NOT NULL REFERENCES public.ads(id) ON DELETE CASCADE,
  viewer_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  viewed_at timestamp with time zone NOT NULL DEFAULT now(),
  PRIMARY KEY (ad_id, viewer_id)
);

GRANT ALL ON public.ad_views TO service_role;
ALTER TABLE public.ad_views ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.increment_ad_views(_ad_id uuid)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _viewer_id uuid := auth.uid();
  _owner_id uuid;
BEGIN
  IF _viewer_id IS NULL OR NOT public.is_active_user(_viewer_id) THEN
    RETURN;
  END IF;

  SELECT user_id INTO _owner_id
  FROM public.ads
  WHERE id = _ad_id AND status = 'ACTIVE'::ad_status;

  IF _owner_id IS NULL OR _owner_id = _viewer_id THEN
    RETURN;
  END IF;

  INSERT INTO public.ad_views (ad_id, viewer_id)
  VALUES (_ad_id, _viewer_id)
  ON CONFLICT (ad_id, viewer_id) DO NOTHING;

  IF FOUND THEN
    PERFORM set_config('app.internal_view_increment', '1', true);
    UPDATE public.ads
    SET views = views + 1
    WHERE id = _ad_id AND status = 'ACTIVE'::ad_status;
  END IF;
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.increment_ad_views(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.increment_ad_views(uuid) TO authenticated, service_role;

-- 4. Require active listing owned by target seller in start_or_get_conversation
CREATE OR REPLACE FUNCTION public.start_or_get_conversation(_other_user_id uuid, _ad_id uuid DEFAULT NULL::uuid)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE
  _me uuid := auth.uid();
  _conv_id uuid;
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
  IF _ad_id IS NULL THEN
    RAISE EXCEPTION 'A listing is required to start a conversation';
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM public.ads a
    JOIN public.profiles p ON p.id = a.user_id
    WHERE a.id = _ad_id
      AND a.user_id = _other_user_id
      AND a.status = 'ACTIVE'::ad_status
      AND p.status = 'ACTIVE'::user_status
  ) THEN
    RAISE EXCEPTION 'Conversations can only be started with the active seller of an active listing';
  END IF;

  SELECT c.id INTO _conv_id
  FROM public.conversations c
  JOIN public.conversation_participants p1 ON p1.conversation_id = c.id AND p1.user_id = _me
  JOIN public.conversation_participants p2 ON p2.conversation_id = c.id AND p2.user_id = _other_user_id
  WHERE c.ad_id = _ad_id
  LIMIT 1;

  IF _conv_id IS NOT NULL THEN
    RETURN _conv_id;
  END IF;

  INSERT INTO public.conversations (ad_id) VALUES (_ad_id) RETURNING id INTO _conv_id;
  INSERT INTO public.conversation_participants (conversation_id, user_id) VALUES (_conv_id, _me), (_conv_id, _other_user_id);

  RETURN _conv_id;
END;
$function$;

REVOKE EXECUTE ON FUNCTION public.start_or_get_conversation(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.start_or_get_conversation(uuid, uuid) TO authenticated, service_role;

-- 5. Restrict platform_settings table to admins and expose non-sensitive fields via RPC
DROP POLICY IF EXISTS "Platform settings are readable" ON public.platform_settings;
REVOKE SELECT ON public.platform_settings FROM anon;

CREATE POLICY "Admins can read platform settings"
ON public.platform_settings
FOR SELECT
TO authenticated
USING (public.is_admin(auth.uid()));

CREATE OR REPLACE FUNCTION public.get_public_platform_settings()
 RETURNS TABLE (
   id integer,
   site_name text,
   tagline_en text,
   tagline_fr text,
   tagline_ar text,
   require_ad_approval boolean,
   maintenance_mode boolean,
   announcement_banner text,
   max_images_per_ad integer,
   updated_at timestamp with time zone
 )
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT
    ps.id,
    ps.site_name,
    ps.tagline_en,
    ps.tagline_fr,
    ps.tagline_ar,
    ps.require_ad_approval,
    ps.maintenance_mode,
    ps.announcement_banner,
    ps.max_images_per_ad,
    ps.updated_at
  FROM public.platform_settings ps
  WHERE ps.id = 1
  LIMIT 1;
$function$;

REVOKE EXECUTE ON FUNCTION public.get_public_platform_settings() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_public_platform_settings() TO anon, authenticated, service_role;

-- 6. Remove direct public INSERT policy on contact_messages (submissions use validated server function)
DROP POLICY IF EXISTS "Anyone can submit a contact message" ON public.contact_messages;
REVOKE INSERT ON public.contact_messages FROM anon, authenticated;
-- ============================================================
-- FILE: drizzle/migrations/0004_message_alerts_contact_and_category_fields.sql
-- ============================================================
CREATE TABLE public.category_fields (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 category_id uuid NOT NULL REFERENCES public.categories(id) ON DELETE CASCADE,
 key text NOT NULL CHECK (key ~ '^[a-z][a-z0-9_]{0,49}$'),
 name text NOT NULL CHECK (length(name) BETWEEN 1 AND 120),
 name_fr text NOT NULL,
 name_ar text NOT NULL,
 field_type text NOT NULL CHECK (field_type IN ('number','select','text')),
 options text[] NOT NULL DEFAULT '{}',
 min_value numeric,
 max_value numeric,
 is_active boolean NOT NULL DEFAULT true,
 sort_order integer NOT NULL DEFAULT 0,
 UNIQUE(category_id,key)
);
GRANT SELECT ON public.category_fields TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.category_fields TO authenticated;
GRANT ALL ON public.category_fields TO service_role;
ALTER TABLE public.category_fields ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public reads active category fields" ON public.category_fields FOR SELECT TO anon USING (is_active);
CREATE POLICY "Users read active fields or super admin all" ON public.category_fields FOR SELECT TO authenticated USING (is_active OR (public.is_super_admin(auth.uid()) AND public.is_active_user(auth.uid())));
CREATE POLICY "Super admin manages category fields" ON public.category_fields FOR ALL TO authenticated USING (public.is_super_admin(auth.uid()) AND public.is_active_user(auth.uid())) WITH CHECK (public.is_super_admin(auth.uid()) AND public.is_active_user(auth.uid()));
INSERT INTO public.category_fields(category_id,key,name,name_fr,name_ar,field_type,options,min_value,max_value,sort_order)
SELECT c.id,v.key,v.name,v.name_fr,v.name_ar,v.field_type,v.options,v.min_value,v.max_value,v.sort_order
FROM public.categories c CROSS JOIN (VALUES
 ('mileage','Mileage (km)','Kilométrage (km)','المسافة المقطوعة (كم)','number',ARRAY[]::text[],0::numeric,NULL::numeric,1),
 ('year','Year of manufacture','Année de fabrication','سنة الصنع','number',ARRAY[]::text[],1886::numeric,NULL::numeric,2),
 ('fuel','Fuel','Carburant','الوقود','select',ARRAY['Petrol','Diesel','LPG','Hybrid','Electric'],NULL::numeric,NULL::numeric,3),
 ('gearbox','Transmission','Boîte de vitesses','علبة السرعة','select',ARRAY['Manual','Automatic'],NULL::numeric,NULL::numeric,4)
) v(key,name,name_fr,name_ar,field_type,options,min_value,max_value,sort_order) WHERE c.slug='vehicles';
ALTER TABLE public.ads ADD COLUMN attributes jsonb NOT NULL DEFAULT '{}'::jsonb;
CREATE FUNCTION public.validate_ad_attributes() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE f record; val jsonb;
BEGIN
 IF jsonb_typeof(NEW.attributes) <> 'object' THEN RAISE EXCEPTION 'Specifications must be an object'; END IF;
 FOR f IN SELECT * FROM public.category_fields WHERE category_id=NEW.category_id AND is_active LOOP
  val := NEW.attributes -> f.key;
  IF val IS NULL OR val='null'::jsonb OR val='""'::jsonb THEN CONTINUE; END IF;
  IF f.field_type='number' THEN
   IF jsonb_typeof(val) <> 'number' THEN RAISE EXCEPTION 'Invalid numeric specification: %',f.key; END IF;
   IF (f.min_value IS NOT NULL AND (val#>>'{}')::numeric<f.min_value) OR (f.max_value IS NOT NULL AND (val#>>'{}')::numeric>f.max_value) THEN RAISE EXCEPTION 'Specification out of range: %',f.key; END IF;
  ELSE
   IF jsonb_typeof(val)<>'string' OR length(val#>>'{}')>500 THEN RAISE EXCEPTION 'Invalid specification: %',f.key; END IF;
   IF f.field_type='select' AND NOT ((val#>>'{}')=ANY(f.options)) THEN RAISE EXCEPTION 'Invalid option: %',f.key; END IF;
  END IF;
 END LOOP;
 RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.validate_ad_attributes() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER validate_ad_attributes BEFORE INSERT OR UPDATE OF attributes, category_id ON public.ads FOR EACH ROW EXECUTE FUNCTION public.validate_ad_attributes();
CREATE FUNCTION public.resolve_message_recipient() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE peer uuid; participant_count integer;
BEGIN
 IF NOT EXISTS (SELECT 1 FROM public.conversation_participants WHERE conversation_id=NEW.conversation_id AND user_id=NEW.sender_id) THEN RAISE EXCEPTION 'Sender is not a participant'; END IF;
 SELECT count(*) INTO participant_count FROM public.conversation_participants WHERE conversation_id=NEW.conversation_id;
 SELECT user_id INTO peer FROM public.conversation_participants WHERE conversation_id=NEW.conversation_id AND user_id<>NEW.sender_id LIMIT 1;
 IF participant_count<>2 OR peer IS NULL THEN RAISE EXCEPTION 'Conversation requires two participants'; END IF;
 NEW.recipient_id:=peer;
 NEW.is_read:=false;
 RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.resolve_message_recipient() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER resolve_message_recipient BEFORE INSERT ON public.messages FOR EACH ROW EXECUTE FUNCTION public.resolve_message_recipient();
UPDATE public.messages m SET recipient_id=(SELECT p.user_id FROM public.conversation_participants p WHERE p.conversation_id=m.conversation_id AND p.user_id<>m.sender_id LIMIT 1) WHERE m.recipient_id IS NULL AND (SELECT count(*) FROM public.conversation_participants p WHERE p.conversation_id=m.conversation_id)=2;
CREATE FUNCTION public.notify_listing_favorite() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE owner_id uuid; listing_title text;
BEGIN
 SELECT user_id,title INTO owner_id,listing_title FROM public.ads WHERE id=NEW.ad_id AND status='ACTIVE';
 IF owner_id IS NOT NULL AND owner_id<>NEW.user_id AND public.is_active_user(NEW.user_id) AND public.is_active_user(owner_id) THEN
  IF NOT EXISTS (SELECT 1 FROM public.notifications WHERE user_id=owner_id AND type='FAVORITE' AND metadata->>'ad_id'=NEW.ad_id::text AND metadata->>'actor_id'=NEW.user_id::text) THEN
   INSERT INTO public.notifications(user_id,type,title,body,metadata) VALUES(owner_id,'FAVORITE','New favorite','A user saved your listing: '||listing_title,jsonb_build_object('ad_id',NEW.ad_id,'actor_id',NEW.user_id));
  END IF;
 END IF;
 RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.notify_listing_favorite() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER notify_listing_favorite AFTER INSERT ON public.favorites FOR EACH ROW EXECUTE FUNCTION public.notify_listing_favorite();
CREATE OR REPLACE FUNCTION public.start_or_get_conversation(_other_user_id uuid,_ad_id uuid DEFAULT NULL) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE me uuid:=auth.uid(); conv_id uuid;
BEGIN
 IF me IS NULL OR NOT public.is_active_user(me) THEN RAISE EXCEPTION 'Not authenticated or inactive account'; END IF;
 IF me=_other_user_id THEN RAISE EXCEPTION 'Cannot chat with yourself'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.ads a JOIN public.profiles p ON p.id=a.user_id WHERE a.id=_ad_id AND a.user_id=_other_user_id AND a.status='ACTIVE' AND p.status='ACTIVE') THEN RAISE EXCEPTION 'An active listing and seller are required'; END IF;
 PERFORM pg_advisory_xact_lock(hashtextextended(least(me::text,_other_user_id::text)||greatest(me::text,_other_user_id::text),0));
 SELECT c.id INTO conv_id FROM public.conversations c JOIN public.conversation_participants p1 ON p1.conversation_id=c.id AND p1.user_id=me JOIN public.conversation_participants p2 ON p2.conversation_id=c.id AND p2.user_id=_other_user_id WHERE (SELECT count(*) FROM public.conversation_participants p WHERE p.conversation_id=c.id)=2 ORDER BY c.updated_at DESC,c.id LIMIT 1;
 IF conv_id IS NOT NULL THEN UPDATE public.conversations SET ad_id=_ad_id,updated_at=now() WHERE id=conv_id; RETURN conv_id; END IF;
 INSERT INTO public.conversations(ad_id) VALUES(_ad_id) RETURNING id INTO conv_id;
 INSERT INTO public.conversation_participants(conversation_id,user_id) VALUES(conv_id,me),(conv_id,_other_user_id);
 RETURN conv_id;
END $$;
REVOKE EXECUTE ON FUNCTION public.start_or_get_conversation(uuid,uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.start_or_get_conversation(uuid,uuid) TO authenticated,service_role;
DROP POLICY IF EXISTS "Admins can read contact messages" ON public.contact_messages;
CREATE POLICY "Super admins read contact inbox" ON public.contact_messages FOR SELECT TO authenticated USING (public.is_super_admin(auth.uid()) AND public.is_active_user(auth.uid()));
-- ============================================================
-- FILE: drizzle/migrations/0005_delivery_admin_broadcast.sql
-- ============================================================
ALTER TABLE public.delivery_companies ADD COLUMN IF NOT EXISTS commission_notes text;

CREATE OR REPLACE FUNCTION public.broadcast_platform_announcement(_title text, _body text, _metadata jsonb DEFAULT '{}'::jsonb)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE n integer;
BEGIN
  IF auth.uid() IS NULL OR NOT public.is_super_admin(auth.uid()) THEN
    RAISE EXCEPTION 'Super Admin access required';
  END IF;
  IF length(coalesce(_title,'')) = 0 OR length(_title) > 200 OR length(coalesce(_body,'')) > 2000 THEN
    RAISE EXCEPTION 'Invalid announcement';
  END IF;
  INSERT INTO public.notifications(user_id, type, title, body, metadata)
  SELECT p.id, 'ADMIN_ANNOUNCEMENT', _title, coalesce(_body,''), coalesce(_metadata,'{}'::jsonb)
  FROM public.profiles p WHERE p.status = 'ACTIVE';
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n;
END $$;

REVOKE EXECUTE ON FUNCTION public.broadcast_platform_announcement(text, text, jsonb) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.broadcast_platform_announcement(text, text, jsonb) TO authenticated, service_role;
-- ============================================================
-- BUCKET: marketplace-media (public, 10 MB, images only)
-- The migrations above add RLS policies for this bucket but do not create it.
-- ============================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'marketplace-media',
  'marketplace-media',
  true,
  10485760,
  array['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif', 'image/avif']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- ============================================================
-- FILE: drizzle/migrations/0006_drop_category_fields_and_attribute_validation.sql
-- ============================================================

DROP TRIGGER IF EXISTS validate_ad_attributes ON public.ads;
DROP FUNCTION IF EXISTS public.validate_ad_attributes();
DROP TABLE IF EXISTS public.category_fields;

-- ============================================================
-- FILE: drizzle/migrations/0007_chat_presence_last_seen.sql
-- ============================================================

-- Chat presence and read state.
-- The public seller view must run with the view owner's rights so anon can read
-- only its public columns, because anon has no SELECT grant on public.profiles.
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS last_seen_at timestamptz;

CREATE OR REPLACE VIEW public.public_seller_profiles AS
SELECT id, name, avatar, cover_image, bio, wilaya, commune, is_verified, created_at
FROM public.profiles
WHERE status = 'ACTIVE'::user_status;

ALTER VIEW public.public_seller_profiles SET (security_invoker = false);
GRANT SELECT ON public.public_seller_profiles TO anon, authenticated, service_role;

-- Return the other user's last seen time only to users who share a conversation.
CREATE OR REPLACE FUNCTION public.get_chat_peer_last_seen(_peer_id uuid)
RETURNS timestamptz
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p.last_seen_at
  FROM public.profiles p
  WHERE p.id = _peer_id
    AND auth.uid() IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.conversation_participants mine
      JOIN public.conversation_participants theirs
        ON theirs.conversation_id = mine.conversation_id
      WHERE mine.user_id = auth.uid()
        AND theirs.user_id = _peer_id
    );
$$;

REVOKE EXECUTE ON FUNCTION public.get_chat_peer_last_seen(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_chat_peer_last_seen(uuid) TO authenticated, service_role;

-- ============================================================
-- FILE: drizzle/migrations/0008_private_chat_realtime_topics.sql
-- ============================================================

-- Private Realtime channels for chat presence and typing.
-- Only the two users of a pair, or the participants of a conversation, may join.
CREATE OR REPLACE FUNCTION public.can_join_chat_topic(_topic text)
RETURNS boolean
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  parts text[];
  first_id uuid;
  second_id uuid;
  me uuid := auth.uid();
BEGIN
  IF me IS NULL THEN
    RETURN false;
  END IF;

  IF _topic LIKE 'chat-typing:%' THEN
    BEGIN
      first_id := substring(_topic from 13)::uuid;
    EXCEPTION WHEN others THEN
      RETURN false;
    END;
    RETURN EXISTS (
      SELECT 1
      FROM public.conversation_participants
      WHERE conversation_id = first_id AND user_id = me
    );
  END IF;

  IF _topic LIKE 'chat-presence:%' THEN
    parts := string_to_array(_topic, ':');
    IF coalesce(array_length(parts, 1), 0) <> 3 THEN
      RETURN false;
    END IF;
    BEGIN
      first_id := parts[2]::uuid;
      second_id := parts[3]::uuid;
    EXCEPTION WHEN others THEN
      RETURN false;
    END;
    IF me NOT IN (first_id, second_id) THEN
      RETURN false;
    END IF;
    RETURN EXISTS (
      SELECT 1
      FROM public.conversation_participants mine
      JOIN public.conversation_participants theirs
        ON theirs.conversation_id = mine.conversation_id
      WHERE mine.user_id = me
        AND theirs.user_id = CASE WHEN first_id = me THEN second_id ELSE first_id END
    );
  END IF;

  RETURN false;
END $$;

REVOKE EXECUTE ON FUNCTION public.can_join_chat_topic(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_join_chat_topic(text) TO authenticated, service_role;

DROP POLICY IF EXISTS "Chat partners read chat topics" ON realtime.messages;
CREATE POLICY "Chat partners read chat topics"
ON realtime.messages
FOR SELECT
TO authenticated
USING (public.can_join_chat_topic(realtime.topic()));

DROP POLICY IF EXISTS "Chat partners write chat topics" ON realtime.messages;
CREATE POLICY "Chat partners write chat topics"
ON realtime.messages
FOR INSERT
TO authenticated
WITH CHECK (public.can_join_chat_topic(realtime.topic()));

-- ============================================================
-- FILE: drizzle/migrations/0009_public_seller_profile_access.sql
-- ============================================================

-- The public seller view can be switched to security_invoker=on by an
-- external ALTER VIEW as postgres (seen 3 times in pg_stat_statements), which
-- makes anon lose access. Give anon the public profile columns of active
-- sellers only, so the view works with security_invoker on or off.
-- Keep this column list in sync with the view definition.
DROP POLICY IF EXISTS "Public reads active seller profiles" ON public.profiles;
CREATE POLICY "Public reads active seller profiles"
ON public.profiles
FOR SELECT
TO anon
USING (status = 'ACTIVE'::user_status);

GRANT SELECT (id, name, avatar, cover_image, bio, wilaya, commune, is_verified, created_at, status)
ON public.profiles
TO anon;

-- ============================================================
-- FILE: drizzle/migrations/0010_favorites_id_primary_key.sql
-- ============================================================

-- Give favorites its own id key, and keep one row per user and ad.
ALTER TABLE public.favorites
ADD COLUMN IF NOT EXISTS id uuid NOT NULL DEFAULT gen_random_uuid();

ALTER TABLE public.favorites DROP CONSTRAINT IF EXISTS favorites_pkey;
ALTER TABLE public.favorites ADD CONSTRAINT favorites_pkey PRIMARY KEY (id);

ALTER TABLE public.favorites DROP CONSTRAINT IF EXISTS favorites_user_id_ad_id_key;
ALTER TABLE public.favorites ADD CONSTRAINT favorites_user_id_ad_id_key UNIQUE (user_id, ad_id);


-- 0011_follows_and_follow_notifications
-- Public follow graph. One row per follower and followed seller.
CREATE TABLE IF NOT EXISTS public.follows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  follower_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  following_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT follows_no_self CHECK (follower_id <> following_id),
  CONSTRAINT follows_follower_following_key UNIQUE (follower_id, following_id)
);

CREATE INDEX IF NOT EXISTS follows_following_id_idx ON public.follows (following_id);
CREATE INDEX IF NOT EXISTS follows_follower_id_idx ON public.follows (follower_id);

ALTER TABLE public.follows ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Follows are public" ON public.follows;
CREATE POLICY "Follows are public"
ON public.follows FOR SELECT
TO anon, authenticated
USING (true);

DROP POLICY IF EXISTS "Users follow as themselves" ON public.follows;
CREATE POLICY "Users follow as themselves"
ON public.follows FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = follower_id);

DROP POLICY IF EXISTS "Users unfollow themselves" ON public.follows;
CREATE POLICY "Users unfollow themselves"
ON public.follows FOR DELETE
TO authenticated
USING (auth.uid() = follower_id);

GRANT SELECT ON public.follows TO anon, authenticated;
GRANT INSERT, DELETE ON public.follows TO authenticated;
GRANT ALL ON public.follows TO service_role;

ALTER TYPE public.notification_type ADD VALUE IF NOT EXISTS 'FOLLOW';

CREATE OR REPLACE FUNCTION public.notify_new_follower()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  follower_name text;
BEGIN
  SELECT name INTO follower_name FROM public.profiles WHERE id = NEW.follower_id;
  INSERT INTO public.notifications (user_id, type, title, body, metadata)
  VALUES (
    NEW.following_id,
    'FOLLOW',
    'New follower',
    coalesce(follower_name, 'A seller') || ' started following you.',
    jsonb_build_object('follower_id', NEW.follower_id, 'follower_name', follower_name)
  );
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS follows_notify ON public.follows;
CREATE TRIGGER follows_notify
AFTER INSERT ON public.follows
FOR EACH ROW EXECUTE FUNCTION public.notify_new_follower();


-- 0012_unique_views_and_like_counts
-- Count each ad view once per visitor, for signed-in users and guests.
ALTER TABLE public.ad_views ADD COLUMN IF NOT EXISTS id uuid NOT NULL DEFAULT gen_random_uuid();
ALTER TABLE public.ad_views ADD COLUMN IF NOT EXISTS visitor_key text;
ALTER TABLE public.ad_views DROP CONSTRAINT IF EXISTS ad_views_pkey;
ALTER TABLE public.ad_views ALTER COLUMN viewer_id DROP NOT NULL;
UPDATE public.ad_views SET visitor_key = 'u:' || viewer_id::text WHERE visitor_key IS NULL AND viewer_id IS NOT NULL;
ALTER TABLE public.ad_views ALTER COLUMN visitor_key SET NOT NULL;
ALTER TABLE public.ad_views ADD CONSTRAINT ad_views_pkey PRIMARY KEY (id);
CREATE UNIQUE INDEX IF NOT EXISTS ad_views_ad_visitor_key ON public.ad_views (ad_id, visitor_key);

DROP FUNCTION IF EXISTS public.increment_ad_views(uuid);

CREATE OR REPLACE FUNCTION public.increment_ad_views(_ad_id uuid, _visitor_key text DEFAULT NULL)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _uid uuid := auth.uid();
  _owner_id uuid;
  _key text;
BEGIN
  IF _uid IS NOT NULL THEN
    IF NOT public.is_active_user(_uid) THEN
      RETURN;
    END IF;
    _key := 'u:' || _uid::text;
  ELSE
    IF _visitor_key IS NULL OR _visitor_key !~ '^[A-Za-z0-9-]{8,64}$' THEN
      RETURN;
    END IF;
    _key := 'g:' || _visitor_key;
  END IF;

  SELECT user_id INTO _owner_id
  FROM public.ads
  WHERE id = _ad_id AND status = 'ACTIVE'::ad_status;

  IF _owner_id IS NULL OR _owner_id = _uid THEN
    RETURN;
  END IF;

  INSERT INTO public.ad_views (ad_id, viewer_id, visitor_key)
  VALUES (_ad_id, _uid, _key)
  ON CONFLICT (ad_id, visitor_key) DO NOTHING;

  IF FOUND THEN
    PERFORM set_config('app.internal_view_increment', '1', true);
    UPDATE public.ads
    SET views = views + 1
    WHERE id = _ad_id AND status = 'ACTIVE'::ad_status;
  END IF;
END;
$$;

GRANT EXECUTE ON FUNCTION public.increment_ad_views(uuid, text) TO anon, authenticated;

-- Like counter on each ad, kept in sync by a trigger on favorites.
ALTER TABLE public.ads ADD COLUMN IF NOT EXISTS likes_count integer NOT NULL DEFAULT 0;

UPDATE public.ads a
SET likes_count = f.c
FROM (SELECT ad_id, count(*)::int AS c FROM public.favorites GROUP BY ad_id) f
WHERE f.ad_id = a.id;

CREATE OR REPLACE FUNCTION public.sync_ad_likes_count()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  PERFORM set_config('app.internal_likes_update', '1', true);
  IF TG_OP = 'INSERT' THEN
    UPDATE public.ads SET likes_count = likes_count + 1 WHERE id = NEW.ad_id;
    RETURN NEW;
  END IF;
  UPDATE public.ads SET likes_count = GREATEST(likes_count - 1, 0) WHERE id = OLD.ad_id;
  RETURN OLD;
END;
$$;

DROP TRIGGER IF EXISTS favorites_sync_likes ON public.favorites;
CREATE TRIGGER favorites_sync_likes
AFTER INSERT OR DELETE ON public.favorites
FOR EACH ROW EXECUTE FUNCTION public.sync_ad_likes_count();

-- Only the system may change counters.
CREATE OR REPLACE FUNCTION public.protect_ad_privileged_fields()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT public.is_admin(auth.uid()) THEN
    IF NEW.is_featured IS DISTINCT FROM OLD.is_featured
      OR NEW.user_id IS DISTINCT FROM OLD.user_id THEN
      RAISE EXCEPTION 'Only administrators can modify featured status or listing ownership';
    END IF;
    IF NEW.views IS DISTINCT FROM OLD.views
      AND current_setting('app.internal_view_increment', true) IS DISTINCT FROM '1' THEN
      RAISE EXCEPTION 'Only the system can update listing view counts';
    END IF;
    IF NEW.likes_count IS DISTINCT FROM OLD.likes_count
      AND current_setting('app.internal_likes_update', true) IS DISTINCT FROM '1' THEN
      RAISE EXCEPTION 'Only the system can update listing like counts';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;


-- 0013_public_seller_profiles_rpc
-- The view relies on profile rights, and a signed-in user can read only their
-- own profile row. This function returns the same public fields to everyone,
-- and keeps phone and email private.
CREATE OR REPLACE FUNCTION public.get_public_seller_profiles(_ids uuid[])
RETURNS TABLE (
  id uuid,
  name text,
  avatar text,
  is_verified boolean,
  wilaya text,
  commune text,
  created_at timestamp with time zone,
  bio text,
  cover_image text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p.id, p.name, p.avatar, p.is_verified, p.wilaya, p.commune,
         p.created_at, p.bio, p.cover_image
  FROM public.profiles p
  WHERE p.id = ANY(_ids) AND p.status = 'ACTIVE'::user_status;
$$;

GRANT EXECUTE ON FUNCTION public.get_public_seller_profiles(uuid[]) TO anon, authenticated, service_role;


-- 0014_chat_clear_block_report
-- 1. Clear a chat for one participant only. The other side keeps its history.
ALTER TABLE public.conversation_participants
  ADD COLUMN IF NOT EXISTS cleared_at timestamp with time zone;

DROP POLICY IF EXISTS "Participants can clear their own thread" ON public.conversation_participants;
CREATE POLICY "Participants can clear their own thread"
ON public.conversation_participants FOR UPDATE
TO authenticated
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

GRANT UPDATE ON public.conversation_participants TO authenticated;

-- 2. Blocks between users.
CREATE TABLE IF NOT EXISTS public.user_blocks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  blocker_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  blocked_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  CONSTRAINT user_blocks_no_self CHECK (blocker_id <> blocked_id),
  CONSTRAINT user_blocks_pair_key UNIQUE (blocker_id, blocked_id)
);

CREATE INDEX IF NOT EXISTS user_blocks_blocker_idx ON public.user_blocks (blocker_id);
CREATE INDEX IF NOT EXISTS user_blocks_blocked_idx ON public.user_blocks (blocked_id);

ALTER TABLE public.user_blocks ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users read their own blocks" ON public.user_blocks;
CREATE POLICY "Users read their own blocks"
ON public.user_blocks FOR SELECT
TO authenticated
USING (auth.uid() = blocker_id);

DROP POLICY IF EXISTS "Users block as themselves" ON public.user_blocks;
CREATE POLICY "Users block as themselves"
ON public.user_blocks FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = blocker_id);

DROP POLICY IF EXISTS "Users unblock themselves" ON public.user_blocks;
CREATE POLICY "Users unblock themselves"
ON public.user_blocks FOR DELETE
TO authenticated
USING (auth.uid() = blocker_id);

GRANT SELECT, INSERT, DELETE ON public.user_blocks TO authenticated;
GRANT ALL ON public.user_blocks TO service_role;

CREATE OR REPLACE FUNCTION public.is_blocked_pair(_a uuid, _b uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_blocks
    WHERE (blocker_id = _a AND blocked_id = _b)
       OR (blocker_id = _b AND blocked_id = _a)
  );
$$;

CREATE OR REPLACE FUNCTION public.has_blocked(_blocker uuid, _blocked uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_blocks
    WHERE blocker_id = _blocker AND blocked_id = _blocked
  );
$$;

GRANT EXECUTE ON FUNCTION public.is_blocked_pair(uuid, uuid) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.has_blocked(uuid, uuid) TO authenticated, service_role;

-- No messages move between two users when one of them blocked the other.
DROP POLICY IF EXISTS "Participants can send messages" ON public.messages;
CREATE POLICY "Participants can send messages"
ON public.messages FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = sender_id
  AND is_active_user(auth.uid())
  AND is_conversation_participant(conversation_id, auth.uid())
  AND (recipient_id IS NULL OR NOT is_blocked_pair(auth.uid(), recipient_id))
);

-- A blocked user's messages stay hidden from the person who blocked them.
DROP POLICY IF EXISTS "Participants can read conversation messages" ON public.messages;
CREATE POLICY "Participants can read conversation messages"
ON public.messages FOR SELECT
TO authenticated
USING (
  is_conversation_participant(conversation_id, auth.uid())
  AND NOT public.has_blocked(auth.uid(), sender_id)
);

-- 3. Reports can point at the reported user, for chat reports.
ALTER TABLE public.reports
  ADD COLUMN IF NOT EXISTS reported_user_id uuid REFERENCES public.profiles(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS idx_reports_reported_user_id ON public.reports(reported_user_id);

-- 0015: seller reviews and seller stats.
-- Seller reviews and seller stats.
-- Followers reuse the existing public.follows table, so the app keeps one source
-- of truth for follows and follow notifications.

CREATE OR REPLACE FUNCTION public.has_conversation_with(_other_user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.conversation_participants mine
    JOIN public.conversation_participants theirs
      ON theirs.conversation_id = mine.conversation_id
    WHERE mine.user_id = auth.uid()
      AND theirs.user_id = _other_user_id
  );
$$;

REVOKE EXECUTE ON FUNCTION public.has_conversation_with(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.has_conversation_with(uuid) TO authenticated, service_role;

CREATE TABLE IF NOT EXISTS public.seller_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  buyer_id uuid NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  ad_id uuid REFERENCES public.ads (id) ON DELETE SET NULL,
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  comment text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT seller_reviews_no_self CHECK (buyer_id <> seller_id)
);

CREATE UNIQUE INDEX IF NOT EXISTS seller_reviews_buyer_seller_ad_key
  ON public.seller_reviews (
    buyer_id,
    seller_id,
    (COALESCE(ad_id, '00000000-0000-0000-0000-000000000000'::uuid))
  );

CREATE INDEX IF NOT EXISTS seller_reviews_seller_idx
  ON public.seller_reviews (seller_id, created_at DESC);

ALTER TABLE public.seller_reviews ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Reviews are public" ON public.seller_reviews;
CREATE POLICY "Reviews are public"
  ON public.seller_reviews FOR SELECT
  USING (true);

DROP POLICY IF EXISTS "Buyers with a conversation can review" ON public.seller_reviews;
CREATE POLICY "Buyers with a conversation can review"
  ON public.seller_reviews FOR INSERT TO authenticated
  WITH CHECK (
    buyer_id = auth.uid()
    AND seller_id <> auth.uid()
    AND public.has_conversation_with(seller_id)
  );

DROP POLICY IF EXISTS "Buyers update their own review" ON public.seller_reviews;
CREATE POLICY "Buyers update their own review"
  ON public.seller_reviews FOR UPDATE TO authenticated
  USING (buyer_id = auth.uid())
  WITH CHECK (buyer_id = auth.uid() AND seller_id <> auth.uid());

GRANT SELECT ON public.seller_reviews TO anon, authenticated;
GRANT INSERT, UPDATE ON public.seller_reviews TO authenticated;
GRANT ALL ON public.seller_reviews TO service_role;

CREATE OR REPLACE FUNCTION public.get_seller_stats(p_seller_id uuid)
RETURNS TABLE (
  listings_count bigint,
  reviews_count bigint,
  avg_rating numeric,
  response_rate integer,
  followers_count bigint,
  is_following boolean
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    (
      SELECT count(*)
      FROM public.ads a
      WHERE a.user_id = p_seller_id AND a.status = 'ACTIVE'
    ) AS listings_count,
    (
      SELECT count(*)
      FROM public.seller_reviews r
      WHERE r.seller_id = p_seller_id
    ) AS reviews_count,
    (
      SELECT round(avg(r.rating)::numeric, 2)
      FROM public.seller_reviews r
      WHERE r.seller_id = p_seller_id
    ) AS avg_rating,
    COALESCE((
      SELECT CASE
          WHEN count(*) = 0 THEN 0
          ELSE round(100.0 * count(*) FILTER (WHERE replied) / count(*))::integer
        END
      FROM (
        SELECT EXISTS (
          SELECT 1
          FROM public.messages m
          WHERE m.conversation_id = c.id AND m.sender_id = p_seller_id
        ) AS replied
        FROM public.conversations c
        JOIN public.conversation_participants p
          ON p.conversation_id = c.id AND p.user_id = p_seller_id
      ) threads
    ), 0) AS response_rate,
    (
      SELECT count(*)
      FROM public.follows f
      WHERE f.following_id = p_seller_id
    ) AS followers_count,
    (
      SELECT EXISTS (
        SELECT 1
        FROM public.follows f
        WHERE f.following_id = p_seller_id AND f.follower_id = auth.uid()
      )
    ) AS is_following;
$$;

REVOKE EXECUTE ON FUNCTION public.get_seller_stats(uuid) FROM public;
GRANT EXECUTE ON FUNCTION public.get_seller_stats(uuid) TO anon, authenticated, service_role;


-- 0017: drop the seller_followers mirror and add phone visibility.
-- Remove the duplicate seller_followers table.
-- Follow counts and is_following already read public.follows directly, so the
-- mirror table and its trigger add nothing.

DROP TRIGGER IF EXISTS follows_mirror_seller_followers ON public.follows;
DROP FUNCTION IF EXISTS public.sync_seller_follower();
DROP TABLE IF EXISTS public.seller_followers;

-- Sellers choose if their phone number is public on their profile page.
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS show_phone boolean NOT NULL DEFAULT false;

CREATE OR REPLACE VIEW public.public_seller_profiles AS
SELECT id, name, avatar, cover_image, bio, wilaya, commune, is_verified, created_at,
       CASE WHEN show_phone THEN phone ELSE NULL END AS phone
FROM public.profiles
WHERE status = 'ACTIVE'::user_status;

ALTER VIEW public.public_seller_profiles SET (security_invoker = false);
GRANT SELECT ON public.public_seller_profiles TO anon, authenticated, service_role;

DROP FUNCTION IF EXISTS public.get_public_seller_profiles(uuid[]);

CREATE OR REPLACE FUNCTION public.get_public_seller_profiles(_ids uuid[])
RETURNS TABLE (
  id uuid,
  name text,
  avatar text,
  is_verified boolean,
  wilaya text,
  commune text,
  created_at timestamp with time zone,
  bio text,
  cover_image text,
  phone text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p.id, p.name, p.avatar, p.is_verified, p.wilaya, p.commune,
         p.created_at, p.bio, p.cover_image,
         CASE WHEN p.show_phone THEN p.phone ELSE NULL END
  FROM public.profiles p
  WHERE p.id = ANY(_ids) AND p.status = 'ACTIVE'::user_status;
$$;

GRANT EXECUTE ON FUNCTION public.get_public_seller_profiles(uuid[]) TO anon, authenticated, service_role;

-- 0018: delivery and payment methods on the seller profile.
-- Delivery and payment methods belong to the seller profile.
-- Sellers pick them once in their profile, and the public seller page shows them.

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS delivery_options text[] NOT NULL DEFAULT '{}',
  ADD COLUMN IF NOT EXISTS payment_options text[] NOT NULL DEFAULT '{}';

CREATE OR REPLACE VIEW public.public_seller_profiles AS
SELECT id, name, avatar, cover_image, bio, wilaya, commune, is_verified, created_at,
       CASE WHEN show_phone THEN phone ELSE NULL END AS phone,
       delivery_options, payment_options
FROM public.profiles
WHERE status = 'ACTIVE'::user_status;

ALTER VIEW public.public_seller_profiles SET (security_invoker = false);
GRANT SELECT ON public.public_seller_profiles TO anon, authenticated, service_role;

DROP FUNCTION IF EXISTS public.get_public_seller_profiles(uuid[]);

CREATE OR REPLACE FUNCTION public.get_public_seller_profiles(_ids uuid[])
RETURNS TABLE (
  id uuid,
  name text,
  avatar text,
  is_verified boolean,
  wilaya text,
  commune text,
  created_at timestamp with time zone,
  bio text,
  cover_image text,
  phone text,
  delivery_options text[],
  payment_options text[]
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p.id, p.name, p.avatar, p.is_verified, p.wilaya, p.commune,
         p.created_at, p.bio, p.cover_image,
         CASE WHEN p.show_phone THEN p.phone ELSE NULL END,
         p.delivery_options, p.payment_options
  FROM public.profiles p
  WHERE p.id = ANY(_ids) AND p.status = 'ACTIVE'::user_status;
$$;

GRANT EXECUTE ON FUNCTION public.get_public_seller_profiles(uuid[]) TO anon, authenticated, service_role;

-- Keep existing sellers filled: copy the options their ads already use.
UPDATE public.profiles p
SET delivery_options = d.options
FROM (
  SELECT user_id, array_agg(DISTINCT opt) AS options
  FROM public.ads, unnest(delivery_options) AS opt
  GROUP BY user_id
) d
WHERE d.user_id = p.id AND p.delivery_options = '{}';

UPDATE public.profiles p
SET payment_options = d.options
FROM (
  SELECT user_id, array_agg(DISTINCT opt) AS options
  FROM public.ads, unnest(payment_options) AS opt
  GROUP BY user_id
) d
WHERE d.user_id = p.id AND p.payment_options = '{}';

-- 0019_onboarding_account_type
-- First-run onboarding: account type, completion flag and favorite categories.

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS account_type text,
  ADD COLUMN IF NOT EXISTS onboarding_completed boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS favorite_categories text[] NOT NULL DEFAULT '{}';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'profiles_account_type_check'
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT profiles_account_type_check
      CHECK (account_type IS NULL OR account_type IN ('individual', 'business'));
  END IF;
END
$$;

CREATE OR REPLACE VIEW public.public_seller_profiles AS
SELECT id, name, avatar, cover_image, bio, wilaya, commune, is_verified, created_at,
       CASE WHEN show_phone THEN phone ELSE NULL END AS phone,
       delivery_options, payment_options,
       account_type, onboarding_completed
FROM public.profiles
WHERE status = 'ACTIVE'::user_status;

ALTER VIEW public.public_seller_profiles SET (security_invoker = false);
GRANT SELECT ON public.public_seller_profiles TO anon, authenticated, service_role;

DROP FUNCTION IF EXISTS public.get_public_seller_profiles(uuid[]);

CREATE OR REPLACE FUNCTION public.get_public_seller_profiles(_ids uuid[])
RETURNS TABLE (
  id uuid,
  name text,
  avatar text,
  is_verified boolean,
  wilaya text,
  commune text,
  created_at timestamp with time zone,
  bio text,
  cover_image text,
  phone text,
  delivery_options text[],
  payment_options text[],
  account_type text,
  onboarding_completed boolean
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p.id, p.name, p.avatar, p.is_verified, p.wilaya, p.commune,
         p.created_at, p.bio, p.cover_image,
         CASE WHEN p.show_phone THEN p.phone ELSE NULL END,
         p.delivery_options, p.payment_options,
         p.account_type, p.onboarding_completed
  FROM public.profiles p
  WHERE p.id = ANY(_ids) AND p.status = 'ACTIVE'::user_status;
$$;

GRANT EXECUTE ON FUNCTION public.get_public_seller_profiles(uuid[]) TO anon, authenticated, service_role;

-- Accounts that already exist keep working without the welcome flow.
UPDATE public.profiles
SET onboarding_completed = true
WHERE onboarding_completed = false;

-- Dual verification: email + Algerian phone, with OTP storage and trust flags.

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS email_verified boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS email_verified_at timestamp with time zone,
  ADD COLUMN IF NOT EXISTS phone_verified boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS phone_verified_at timestamp with time zone;

-- Accounts that already confirmed their email keep that credit.
UPDATE public.profiles p
SET email_verified = true,
    email_verified_at = u.email_confirmed_at
FROM auth.users u
WHERE u.id = p.id
  AND u.email_confirmed_at IS NOT NULL
  AND p.email_verified = false;

-- OTP rows live only on the server. RLS stays on and no policy is created.
CREATE TABLE IF NOT EXISTS public.phone_verifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  phone text NOT NULL,
  otp_code text NOT NULL,
  attempts integer NOT NULL DEFAULT 0,
  expires_at timestamp with time zone NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS phone_verifications_user_created_idx
  ON public.phone_verifications (user_id, created_at DESC);

ALTER TABLE public.phone_verifications ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.phone_verifications FROM anon, authenticated;
GRANT ALL ON TABLE public.phone_verifications TO service_role;

-- Users may edit their profile, but never set the trust flags.
-- A new phone number always loses its verification.
CREATE OR REPLACE FUNCTION public.profiles_guard_verification_flags()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF auth.uid() IS NOT NULL THEN
      NEW.phone_verified := false;
      NEW.phone_verified_at := NULL;
      NEW.email_verified := false;
      NEW.email_verified_at := NULL;
    END IF;
    RETURN NEW;
  END IF;

  -- The phone changed without a proof: drop the old proof.
  IF NEW.phone IS DISTINCT FROM OLD.phone
     AND NEW.phone_verified IS NOT DISTINCT FROM OLD.phone_verified THEN
    NEW.phone_verified := false;
    NEW.phone_verified_at := NULL;
  END IF;

  -- Only the Auth trigger may change the email credit.
  IF NEW.email_verified IS DISTINCT FROM OLD.email_verified AND auth.uid() IS NOT NULL THEN
    NEW.email_verified := OLD.email_verified;
    NEW.email_verified_at := OLD.email_verified_at;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS profiles_guard_verification_flags ON public.profiles;
CREATE TRIGGER profiles_guard_verification_flags
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.profiles_guard_verification_flags();

-- Users cannot write the trust columns directly with the anon key.
REVOKE UPDATE ON public.profiles FROM authenticated;
GRANT UPDATE (account_type, avatar, bio, commune, cover_image, delivery_options, email,
              favorite_categories, is_verified, last_seen_at, legacy_user_id, name,
              onboarding_completed, payment_options, phone, show_phone, status, updated_at,
              whatsapp, wilaya)
  ON public.profiles TO authenticated;

-- Called only from the sendPhoneOtp server function. The table stays locked.
CREATE OR REPLACE FUNCTION public.request_phone_otp(_phone text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _uid uuid := auth.uid();
  _recent timestamptz;
  _code text;
BEGIN
  IF _uid IS NULL THEN
    RETURN jsonb_build_object('error', 'unauthorized');
  END IF;
  IF _phone !~ '^\+213[5-7][0-9]{8}$' THEN
    RETURN jsonb_build_object('error', 'invalid_phone');
  END IF;

  SELECT created_at INTO _recent
  FROM public.phone_verifications
  WHERE user_id = _uid AND phone = _phone
  ORDER BY created_at DESC
  LIMIT 1;

  IF _recent IS NOT NULL AND _recent > now() - interval '60 seconds' THEN
    RETURN jsonb_build_object(
      'error', 'rate_limited',
      'retry_after', GREATEST(1, 60 - EXTRACT(EPOCH FROM (now() - _recent))::int)
    );
  END IF;

  DELETE FROM public.phone_verifications WHERE user_id = _uid;
  _code := lpad((floor(random() * 900000) + 100000)::text, 6, '0');
  INSERT INTO public.phone_verifications (user_id, phone, otp_code, expires_at)
  VALUES (_uid, _phone, _code, now() + interval '5 minutes');

  RETURN jsonb_build_object('ok', true, 'code', _code);
END;
$$;

REVOKE ALL ON FUNCTION public.request_phone_otp(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.request_phone_otp(text) TO authenticated;

-- Called only from the verifyPhoneOtp server function.
-- The code is checked here, so a direct call cannot skip the OTP.
CREATE OR REPLACE FUNCTION public.verify_phone_otp(_phone text, _code text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  _uid uuid := auth.uid();
  _row public.phone_verifications;
BEGIN
  IF _uid IS NULL THEN
    RETURN 'unauthorized';
  END IF;

  SELECT * INTO _row
  FROM public.phone_verifications
  WHERE user_id = _uid AND phone = _phone
  ORDER BY created_at DESC
  LIMIT 1;

  IF NOT FOUND THEN
    RETURN 'expired';
  END IF;
  IF _row.expires_at < now() THEN
    DELETE FROM public.phone_verifications WHERE id = _row.id;
    RETURN 'expired';
  END IF;
  IF _row.attempts >= 5 THEN
    DELETE FROM public.phone_verifications WHERE id = _row.id;
    RETURN 'too_many_attempts';
  END IF;
  IF _row.otp_code <> _code THEN
    UPDATE public.phone_verifications SET attempts = attempts + 1 WHERE id = _row.id;
    RETURN 'invalid_code';
  END IF;

  UPDATE public.profiles
  SET phone = _phone,
      phone_verified = true,
      phone_verified_at = now(),
      updated_at = now()
  WHERE id = _uid;

  DELETE FROM public.phone_verifications WHERE user_id = _uid;
  RETURN 'ok';
END;
$$;

REVOKE ALL ON FUNCTION public.verify_phone_otp(text, text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.verify_phone_otp(text, text) TO authenticated;

-- Keep the email credit in step with Supabase Auth.
CREATE OR REPLACE FUNCTION public.sync_auth_email_verified()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  IF NEW.email_confirmed_at IS DISTINCT FROM OLD.email_confirmed_at THEN
    PERFORM set_config('mega.email_verify', 'on', true);
    UPDATE public.profiles
    SET email_verified = NEW.email_confirmed_at IS NOT NULL,
        email_verified_at = NEW.email_confirmed_at
    WHERE id = NEW.id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_email_verified ON auth.users;
CREATE TRIGGER on_auth_user_email_verified
  AFTER UPDATE OF email_confirmed_at ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.sync_auth_email_verified();

CREATE OR REPLACE VIEW public.public_seller_profiles AS
SELECT id, name, avatar, cover_image, bio, wilaya, commune, is_verified, created_at,
       CASE WHEN show_phone THEN phone ELSE NULL END AS phone,
       delivery_options, payment_options,
       account_type, onboarding_completed,
       email_verified, phone_verified
FROM public.profiles
WHERE status = 'ACTIVE'::user_status;

ALTER VIEW public.public_seller_profiles SET (security_invoker = false);
GRANT SELECT ON public.public_seller_profiles TO anon, authenticated, service_role;

DROP FUNCTION IF EXISTS public.get_public_seller_profiles(uuid[]);

CREATE OR REPLACE FUNCTION public.get_public_seller_profiles(_ids uuid[])
RETURNS TABLE (
  id uuid,
  name text,
  avatar text,
  is_verified boolean,
  wilaya text,
  commune text,
  created_at timestamp with time zone,
  bio text,
  cover_image text,
  phone text,
  delivery_options text[],
  payment_options text[],
  account_type text,
  onboarding_completed boolean,
  email_verified boolean,
  phone_verified boolean
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p.id, p.name, p.avatar, p.is_verified, p.wilaya, p.commune,
         p.created_at, p.bio, p.cover_image,
         CASE WHEN p.show_phone THEN p.phone ELSE NULL END,
         p.delivery_options, p.payment_options,
         p.account_type, p.onboarding_completed,
         p.email_verified, p.phone_verified
  FROM public.profiles p
  WHERE p.id = ANY(_ids) AND p.status = 'ACTIVE'::user_status;
$$;

GRANT EXECUTE ON FUNCTION public.get_public_seller_profiles(uuid[]) TO anon, authenticated, service_role;
