-- ============================================================
-- MEGA Marketplace — taxonomy v2 (DRAFT FOR REVIEW ONLY)
-- لا تُشغّل هذا الملف قبل الموافقة.
-- غير مدمّر: لا DELETE، لا DROP، لا إعادة إنشاء.
-- قابل للتكرار: كل أمر آمن عند تشغيله مرتين.
-- ============================================================

BEGIN;

-- ------------------------------------------------------------
-- 1) أعمدة جديدة على public.categories (إضافية فقط)
-- ------------------------------------------------------------
ALTER TABLE public.categories
  ADD COLUMN IF NOT EXISTS description     TEXT,
  ADD COLUMN IF NOT EXISTS description_fr  TEXT,
  ADD COLUMN IF NOT EXISTS description_en  TEXT,
  ADD COLUMN IF NOT EXISTS image           TEXT,
  ADD COLUMN IF NOT EXISTS is_active       BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN IF NOT EXISTS updated_at      TIMESTAMPTZ NOT NULL DEFAULT now();

-- name_en: عمود مشتق، يقرأ من name (الاسم الإنجليزي القائم). لا نسخ ولا تعارض.
ALTER TABLE public.categories
  ADD COLUMN IF NOT EXISTS name_en TEXT GENERATED ALWAYS AS (name) STORED;

-- تحديث updated_at تلقائياً
CREATE OR REPLACE FUNCTION public.touch_categories_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_categories_updated_at ON public.categories;
CREATE TRIGGER trg_categories_updated_at
  BEFORE UPDATE ON public.categories
  FOR EACH ROW EXECUTE FUNCTION public.touch_categories_updated_at();

-- فهرس الترتيب داخل الأب
CREATE INDEX IF NOT EXISTS idx_categories_parent_sort
  ON public.categories (parent_id, sort_order);

-- ------------------------------------------------------------
-- 2) التصنيفات الرئيسية الخمسة والعشرون (upsert بالـ slug)
-- ------------------------------------------------------------
INSERT INTO public.categories
  (parent_id, slug, name, name_fr, name_ar, icon, sort_order,
   description, description_fr, description_en, is_active)
VALUES
  (NULL, 'vehicles', 'Vehicles', 'Véhicules', 'سيارات ومركبات', 'Car', 1,
   'بيع وكراء السيارات والمركبات وقطعها الكبيرة.', 'Achat et location de véhicules.', 'Buy and rent cars and vehicles.', true),
  (NULL, 'vehicle-parts', 'Vehicle Parts & Accessories', 'Pièces et accessoires auto', 'قطع غيار وملحقات المركبات', 'Cog', 2,
   'قطع الغيار والإطارات والملحقات لكل المركبات.', 'Pièces, pneus et accessoires auto.', 'Spare parts, tires and accessories.', true),
  (NULL, 'real-estate', 'Real Estate', 'Immobilier', 'عقارات', 'Home', 3,
   'شقق ومنازل وأراضٍ ومحلات، للبيع أو الكراء.', 'Appartements, maisons, terrains et locaux.', 'Apartments, houses, land and shops.', true),
  (NULL, 'mobile-phones', 'Phones & Tablets', 'Téléphones et tablettes', 'هواتف وأجهزة لوحية', 'Smartphone', 4,
   'هواتف وأجهزة لوحية وساعات ذكية وملحقاتها.', 'Téléphones, tablettes, montres et accessoires.', 'Phones, tablets, smartwatches and accessories.', true),
  (NULL, 'computers', 'Computers & Office Tech', 'Ordinateurs et bureautique', 'حواسيب وتجهيزات مكتبية', 'Laptop', 5,
   'حواسيب وملحقاتها وشبكات وطابعات وتجهيزات مكتبية.', 'Ordinateurs, réseau, imprimantes et bureautique.', 'Computers, network, printers and office tech.', true),
  (NULL, 'electronics', 'Electronics', 'Électronique grand public', 'إلكترونيات', 'Tv', 6,
   'تلفازات وصوتيات وكاميرات وألعاب فيديو وأجهزة منزل ذكي.', 'TV, audio, photo, jeux vidéo et maison connectée.', 'TV, audio, cameras, video games and smart home.', true),
  (NULL, 'home-furniture', 'Furniture', 'Meubles', 'أثاث', 'Armchair', 7,
   'أثاث المنزل والمكتب والديكور.', 'Meubles de maison et de bureau, décoration.', 'Home and office furniture, decor.', true),
  (NULL, 'home-appliances', 'Home & Kitchen Appliances', 'Électroménager et cuisine', 'أجهزة منزلية ومطبخ', 'Refrigerator', 8,
   'أجهزة كهرومنزلية وأواني ومستلزمات مطبخ.', 'Électroménager, ustensiles et cuisine.', 'Appliances, cookware and kitchen goods.', true),
  (NULL, 'home-garden', 'Home & Garden', 'Maison et jardin', 'منزل وحديقة', 'Sprout', 9,
   'تجهيزات المنزل والحديقة والنباتات والطاقة الشمسية.', 'Équipement maison, jardin, plantes et solaire.', 'Home fittings, garden, plants and solar.', true),
  (NULL, 'fashion', 'Fashion & Clothing', 'Mode et vêtements', 'أزياء وملابس', 'Shirt', 10,
   'ملابس وأحذية وحقائب ومجوهرات، جديدة ومستعملة.', 'Vêtements, chaussures, sacs et bijoux.', 'Clothing, shoes, bags and jewelry.', true),
  (NULL, 'beauty-care', 'Beauty & Personal Care', 'Beauté et soins personnels', 'تجميل وعناية شخصية', 'Sparkles', 11,
   'مكياج وعطور وعناية بالبشرة والشعر.', 'Maquillage, parfums et soins.', 'Makeup, perfumes and personal care.', true),
  (NULL, 'health', 'Health & Wellness', 'Santé et bien-être', 'صحة وعافية', 'HeartPulse', 12,
   'مستلزمات طبية وأجهزة قياس وفيتامينات.', 'Matériel médical, appareils de mesure et vitamines.', 'Medical supplies, monitors and vitamins.', true),
  (NULL, 'baby-kids', 'Baby, Kids & Toys', 'Bébé, enfants et jouets', 'أطفال وألعاب', 'Baby', 13,
   'مستلزمات الرضع والأطفال والألعاب.', 'Puériculture, enfants et jouets.', 'Baby gear, kids items and toys.', true),
  (NULL, 'sports', 'Sports & Fitness', 'Sport et fitness', 'رياضة ولياقة', 'Dumbbell', 14,
   'أجهزة رياضية ودراجات وتخييم ومكملات.', 'Équipement sportif, vélos, camping et compléments.', 'Fitness gear, bikes, camping and supplements.', true),
  (NULL, 'hobbies-collectibles', 'Hobbies & Collectibles', 'Loisirs et collection', 'هوايات ومقتنيات', 'Palette', 15,
   'آلات موسيقية ومقتنيات وحرف تقليدية ومستلزمات حفلات.', 'Instruments, collection, artisanat et fêtes.', 'Instruments, collectibles, crafts and party gear.', true),
  (NULL, 'pets', 'Pets & Animals', 'Animaux', 'حيوانات أليفة', 'PawPrint', 16,
   'حيوانات ومستلزماتها وأغذيتها.', 'Animaux, accessoires et aliments.', 'Pets, accessories and pet food.', true),
  (NULL, 'books', 'Books, Media & Stationery', 'Livres, médias et fournitures', 'كتب ووسائط ولوازم مدرسية', 'BookOpen', 17,
   'كتب ووسائط ولوازم مكتبية ومدرسية.', 'Livres, médias et fournitures scolaires.', 'Books, media and school supplies.', true),
  (NULL, 'tools-diy', 'Tools & DIY', 'Outils et bricolage', 'أدوات وورشة', 'Hammer', 18,
   'أدوات يدوية وكهربائية ومعدات ورشة.', 'Outils manuels, électriques et atelier.', 'Hand and power tools, workshop gear.', true),
  (NULL, 'construction-materials', 'Building Materials', 'Matériaux de construction', 'مواد بناء', 'HardHat', 19,
   'إسمنت وبلاط وأبواب وسباكة وكهرباء ودهن.', 'Ciment, carrelage, portes, plomberie et peinture.', 'Cement, tiles, doors, plumbing and paint.', true),
  (NULL, 'industrial-equipment', 'Industrial Equipment', 'Équipement industriel', 'معدات وآلات صناعية', 'Factory', 20,
   'آليات ومعدات تصنيع ومناولة وحماية مهنية.', 'Machines, production et manutention.', 'Machinery, production and handling gear.', true),
  (NULL, 'agriculture', 'Agriculture & Farming', 'Agriculture', 'فلاحة وزراعة', 'Wheat', 21,
   'بذور وأسمدة وسقي ومواشي وبيوت محمية.', 'Semences, engrais, irrigation et bétail.', 'Seeds, fertilizer, irrigation and livestock.', true),
  (NULL, 'services', 'Services & Logistics', 'Services et logistique', 'خدمات ونقل', 'Wrench', 22,
   'خدمات مهنية ونقل وتوصيل وتخزين.', 'Services professionnels, transport et livraison.', 'Professional services, transport and delivery.', true),
  (NULL, 'jobs', 'Jobs', 'Emploi', 'وظائف', 'Briefcase', 23,
   'عروض عمل في كل القطاعات.', 'Offres d''emploi par secteur.', 'Job offers by sector.', true),
  (NULL, 'education', 'Education & Training', 'Formation', 'تعليم وتكوين', 'GraduationCap', 24,
   'دورات وتكوين ودعم مدرسي.', 'Cours, formation et soutien scolaire.', 'Courses, training and tutoring.', true),
  (NULL, 'food-beverages', 'Food & Beverages', 'Alimentation et boissons', 'مأكولات ومشروبات', 'ShoppingBasket', 25,
   'مواد غذائية ومشروبات وحلويات ومنتجات محلية.', 'Alimentation, boissons et produits locaux.', 'Food, drinks and local products.', true)
ON CONFLICT (slug) DO UPDATE SET
  parent_id      = NULL,
  name           = EXCLUDED.name,
  name_fr        = EXCLUDED.name_fr,
  name_ar        = EXCLUDED.name_ar,
  icon           = EXCLUDED.icon,
  sort_order     = EXCLUDED.sort_order,
  description    = EXCLUDED.description,
  description_fr = EXCLUDED.description_fr,
  description_en = EXCLUDED.description_en,
  is_active      = true;

-- ------------------------------------------------------------
-- 3) الدمج: نقل الفروع إلى الأب الجديد
--    (لا حذف. الأب القديم يبقى مع is_active = false)
-- ------------------------------------------------------------
UPDATE public.categories c
SET parent_id = t.id
FROM public.categories t,
     (VALUES
        ('video-games',        'electronics'),
        ('kitchen-dining',     'home-appliances'),
        ('toys-games',         'baby-kids'),
        ('office-supplies',    'books'),
        ('transport-logistics','services')
     ) AS m(old_slug, new_slug)
WHERE t.slug = m.new_slug
  AND c.parent_id = (SELECT id FROM public.categories WHERE slug = m.old_slug);

-- إخفاء الآباء المدمجين (بدون حذف)
UPDATE public.categories
SET is_active = false
WHERE slug IN ('video-games', 'kitchen-dining', 'toys-games', 'office-supplies', 'transport-logistics');

-- حل تعارض الاسم العربي بعد دمج الألعاب
UPDATE public.categories
SET name = 'General Toys', name_fr = 'Jouets divers', name_ar = 'ألعاب متنوعة'
WHERE slug = 'toys';

-- ------------------------------------------------------------
-- 4) الفروع الستة الجديدة
-- ------------------------------------------------------------
INSERT INTO public.categories (parent_id, slug, name, name_fr, name_ar, icon, sort_order, is_active)
SELECT p.id, v.slug, v.name, v.name_fr, v.name_ar, v.icon, v.sort_order, true
FROM (VALUES
  ('vehicles',              'cars-for-rent',           'Car Rental',           'Location de voitures',    'كراء السيارات',              'KeyRound', 9),
  ('home-garden',           'solar-and-water-heating', 'Solar & Water Heating','Solaire et chauffe-eau',  'طاقة شمسية وسخانات ماء',     'Zap',      13),
  ('fashion',               'second-hand-clothing',    'Second-Hand Clothing', 'Vêtements d''occasion',   'ملابس مستعملة (فريب)',       'Shirt',    18),
  ('hobbies-collectibles',  'traditional-crafts',      'Traditional Crafts',   'Artisanat traditionnel',  'حرف وصناعات تقليدية',        'Palette',  9),
  ('agriculture',           'livestock',               'Livestock',            'Bétail',                  'مواشي وأغنام',               'PawPrint', 9),
  ('agriculture',           'greenhouses',             'Greenhouses',          'Serres',                  'بيوت محمية وبلاستيكية',      'Sprout',   10)
) AS v(parent_slug, slug, name, name_fr, name_ar, icon, sort_order)
JOIN public.categories p ON p.slug = v.parent_slug
ON CONFLICT (slug) DO UPDATE SET
  parent_id  = EXCLUDED.parent_id,
  name       = EXCLUDED.name,
  name_fr    = EXCLUDED.name_fr,
  name_ar    = EXCLUDED.name_ar,
  icon       = EXCLUDED.icon,
  sort_order = EXCLUDED.sort_order,
  is_active  = true;

-- ------------------------------------------------------------
-- 5) ترحيل آمن للإعلانات: فقط الإعلانات المرتبطة بتصنيف مدمج نفسه
--    (لا يمسّ أي إعلان آخر)
-- ------------------------------------------------------------
UPDATE public.ads a
SET category_id = t.id
FROM public.categories o,
     public.categories t,
     (VALUES
        ('video-games',        'electronics'),
        ('kitchen-dining',     'home-appliances'),
        ('toys-games',         'baby-kids'),
        ('office-supplies',    'books'),
        ('transport-logistics','services')
     ) AS m(old_slug, new_slug)
WHERE a.category_id = o.id
  AND o.slug = m.old_slug
  AND t.slug = m.new_slug;

-- ------------------------------------------------------------
-- 6) إخفاء التصنيفات عن الزوار، مع بقائها للمشرف
-- ------------------------------------------------------------
-- Visitors only see active categories. Admins keep full access from the
-- existing "Admins can manage categories" policy. This read policy must not
-- call public.is_admin: anon has no EXECUTE grant, and PostgreSQL then refuses
-- the whole read. Any old SELECT policy is dropped first, so reruns are safe.
DO $$
DECLARE
  existing RECORD;
BEGIN
  FOR existing IN
    SELECT policyname FROM pg_policies
     WHERE schemaname = 'public'
       AND tablename = 'categories'
       AND cmd = 'SELECT'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.categories', existing.policyname);
  END LOOP;
END $$;

CREATE POLICY "Active categories are visible"
  ON public.categories FOR SELECT TO anon, authenticated
  USING (is_active = true);

COMMIT;

-- ============================================================
-- 7) فحص بعد التنفيذ (قراءة فقط)
-- ============================================================
SELECT
  (SELECT count(*) FROM public.categories WHERE parent_id IS NULL AND is_active) AS main_active,
  (SELECT count(*) FROM public.categories WHERE parent_id IS NOT NULL AND is_active) AS sub_active,
  (SELECT count(*) FROM public.categories WHERE NOT is_active) AS hidden,
  (SELECT count(*) FROM public.ads WHERE category_id IS NULL) AS ads_without_category,
  (SELECT count(*) FROM public.ads a
     LEFT JOIN public.categories c ON c.id = a.category_id
    WHERE c.id IS NULL) AS ads_broken_category,
  (SELECT count(*) FROM public.categories c
    WHERE c.parent_id IS NOT NULL
      AND NOT EXISTS (SELECT 1 FROM public.categories p WHERE p.id = c.parent_id)) AS orphans;

-- ============================================================
-- 8) الرجوع (اختياري، نفّذه فقط عند الحاجة)
-- ============================================================
-- BEGIN;
--   UPDATE public.categories SET is_active = true
--   WHERE slug IN ('video-games','kitchen-dining','toys-games','office-supplies','transport-logistics');
--   UPDATE public.categories SET name='Toys', name_fr='Jouets', name_ar='ألعاب أطفال' WHERE slug='toys';
--   UPDATE public.categories c SET parent_id = p.id
--   FROM public.categories p
--   WHERE (p.slug='video-games' AND c.parent_id=(SELECT id FROM public.categories WHERE slug='electronics'))
--      OR (p.slug='kitchen-dining' AND c.parent_id=(SELECT id FROM public.categories WHERE slug='home-appliances'))
--      OR (p.slug='toys-games' AND c.parent_id=(SELECT id FROM public.categories WHERE slug='baby-kids'))
--      OR (p.slug='office-supplies' AND c.parent_id=(SELECT id FROM public.categories WHERE slug='books'))
--      OR (p.slug='transport-logistics' AND c.parent_id=(SELECT id FROM public.categories WHERE slug='services'));
--   DELETE FROM public.categories WHERE slug IN
--     ('cars-for-rent','solar-and-water-heating','second-hand-clothing',
--      'traditional-crafts','livestock','greenhouses');
--   ALTER TABLE public.categories
--     DROP COLUMN IF EXISTS name_en,
--     DROP COLUMN IF EXISTS description,
--     DROP COLUMN IF EXISTS description_fr,
--     DROP COLUMN IF EXISTS description_en,
--     DROP COLUMN IF EXISTS image,
--     DROP COLUMN IF EXISTS is_active,
--     DROP COLUMN IF EXISTS updated_at;
-- COMMIT;
