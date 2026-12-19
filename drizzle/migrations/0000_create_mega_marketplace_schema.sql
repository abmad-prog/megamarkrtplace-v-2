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
