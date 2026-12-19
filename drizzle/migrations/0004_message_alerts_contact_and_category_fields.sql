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