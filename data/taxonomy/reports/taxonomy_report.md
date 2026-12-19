# تقرير التصنيفات الموحّد — MEGA Marketplace

**المرحلة:** 1 — البحث والتطبيع وتجهيز البيانات
**النطاق:** `data/taxonomy/` فقط
**التاريخ:** 2026-12-12
**الإصدار:** 1.0.0

---

## 1. الملخص التنفيذي

أُنشئت شجرة تصنيفات معيارية من مستويين فوق مصادر مفتوحة حقيقية:

| المقياس | القيمة |
| --- | --- |
| فئات المستوى 1 (رئيسية) | 30 |
| فئات المستوى 2 (فرعية) | 294 |
| المجموع | 324 |
| اللغات | الإنجليزية، الفرنسية، العربية (RTL) |
| مراجع Google Product Taxonomy | 216 مرجعاً (نطاقات معرفات حقيقية) |
| مراجع Schema.org | 108 مرجعاً |
| أيقونات Lucide مستخدمة | 163 أيقونة، كلها موجودة في `lucide-react@0.575.0` |
| البيانات الوهمية | صفر — كل اسم مصدره معيار منشور أو ترجمة مباشرة له |

الملفات الناتجة:

```
data/taxonomy/
├── sources/
│   ├── README.md
│   ├── build_taxonomy.py
│   └── google-product-taxonomy-2021-09-21.txt   (نسخة رسمية، 482 KB)
├── normalized/categories.json                   (شجرة كاملة، 3 لغات)
├── import-ready/categories_seed.json            (324 صفاً جاهزاً للاستيراد)
└── reports/taxonomy_report.md                   (هذا الملف)
```

---

## 2. الالتزام بالقيود

| القيد | الحالة |
| --- | --- |
| لا تعديل على قاعدة البيانات ولا migrations | ملتزم — لم يُنفَّذ أي SQL |
| لا تعديل على الواجهة أو المسارات أو كود المنصة | ملتزم — لا ملف خارج `data/taxonomy/` تغيّر |
| لا حذف أو مساس بالإعلانات والفئات الحالية | ملتزم — الجداول والبيانات كما هي |
| لا بيانات وهمية | ملتزم — المصادر الرسمية فقط |
| العمل داخل `data/taxonomy/` حصراً | ملتزم |

عملية التحقق الوحيدة التي استُخدمت خارج المجلد هي قراءة نسخة `lucide-react` المثبتة في المشروع للتحقق من أسماء الأيقونات، وقراءة جدول `categories` من ملف الـ schema الحالي للمقارنة. لم يُعدَّل أي ملف منها.

---

## 3. المصادر والتراخيص

| المصدر | الإصدار | الترخيص | الاستخدام |
| --- | --- | --- | --- |
| Google Product Taxonomy | 2021-09-21 | CC BY 4.0 | المنتجات والسلع الاستهلاكية |
| Schema.org | Living standard | CC BY-SA 3.0 | العقارات، الخدمات، الوظائف، التكوين، النقل |

التفاصيل والروابط في `sources/README.md`. النسخة الخام من ملف Google محفوظة محلياً حتى تعمل إعادة البناء دون إنترنت.

---

## 4. الإحصائيات حسب القطاع

| الفئة الرئيسية | slug | فرعية | exact | nearest | equivalent |
| --- | --- | --- | --- | --- | --- |
| Vehicles | `vehicles` | 8 | 7 | 1 | 0 |
| Vehicle Parts & Accessories | `vehicle-parts` | 13 | 7 | 6 | 0 |
| Real Estate | `real-estate` | 13 | 0 | 0 | 13 |
| Mobile Phones & Tablets | `mobile-phones` | 10 | 1 | 9 | 0 |
| Computers & Office Tech | `computers` | 11 | 5 | 6 | 0 |
| Consumer Electronics | `electronics` | 11 | 4 | 7 | 0 |
| Video Games & Consoles | `video-games` | 6 | 1 | 5 | 0 |
| Furniture | `home-furniture` | 12 | 9 | 3 | 0 |
| Household Appliances | `home-appliances` | 11 | 3 | 8 | 0 |
| Kitchen & Dining | `kitchen-dining` | 7 | 6 | 1 | 0 |
| Home & Garden | `home-garden` | 12 | 4 | 8 | 0 |
| Fashion & Clothing | `fashion` | 17 | 7 | 10 | 0 |
| Beauty & Personal Care | `beauty-care` | 9 | 3 | 6 | 0 |
| Health & Wellness | `health` | 7 | 3 | 4 | 0 |
| Baby & Kids | `baby-kids` | 9 | 5 | 4 | 0 |
| Sports & Fitness | `sports` | 12 | 4 | 8 | 0 |
| Hobbies & Collectibles | `hobbies-collectibles` | 8 | 4 | 4 | 0 |
| Pets & Animals | `pets` | 9 | 6 | 3 | 0 |
| Toys & Games | `toys-games` | 9 | 8 | 1 | 0 |
| Books & Media | `books` | 8 | 5 | 3 | 0 |
| Office & School Supplies | `office-supplies` | 7 | 3 | 4 | 0 |
| Tools & DIY | `tools-diy` | 9 | 3 | 6 | 0 |
| Building Materials | `construction-materials` | 13 | 5 | 8 | 0 |
| Industrial Equipment & Machinery | `industrial-equipment` | 9 | 5 | 4 | 0 |
| Agriculture & Farming | `agriculture` | 8 | 0 | 8 | 0 |
| Transport & Logistics | `transport-logistics` | 6 | 0 | 0 | 6 |
| Professional Services | `services` | 13 | 0 | 0 | 13 |
| Jobs & Employment | `jobs` | 12 | 0 | 0 | 12 |
| Education & Training | `education` | 7 | 0 | 0 | 7 |
| Food & Beverages | `food-beverages` | 8 | 0 | 8 | 0 |
| **المجموع** | | **294** | **116** | **152** | **56** |

`exact` = الاسم الإنجليزي يطابق عقدة Google حرفياً.
`nearest` = اسم تجاري عربي/فرنسي مأخوذ من أقرب عقدة في نفس الفرع (مثل «إطارات وعجلات» مقابل `Motor Vehicle Wheel Systems`).
`equivalent` = نوع Schema.org يطابق المعنى.

---

## 5. تغطية المجالات الثمانية المطلوبة

| المجال المطلوب | الفئات المغطية | الحالة |
| --- | --- | --- |
| المركبات والدراجات والشاحنات وقطع الغيار | `vehicles` + `vehicle-parts` (21 فرعية) | مغطى |
| العقارات (بيع، إيجار، تجاري، أراضي، مزارع) | `real-estate` (13 فرعية) | مغطى |
| الهواتف والحواسيب والتكنولوجيا | `mobile-phones`, `computers`, `electronics`, `video-games` (38) | مغطى |
| الأثاث والديكور والكهرومنزلي | `home-furniture`, `home-appliances`, `kitchen-dining`, `home-garden` (42) | مغطى |
| الأزياء والتجميل والعناية | `fashion`, `beauty-care`, `health`, `baby-kids` (42) | مغطى |
| المعدات الصناعية ومواد البناء والفلاحة | `industrial-equipment`, `construction-materials`, `agriculture`, `tools-diy` (39) | مغطى |
| الهوايات والرياضة والألعاب والحيوانات | `sports`, `hobbies-collectibles`, `toys-games`, `pets`, `books` (46) | مغطى |
| الخدمات المهنية والنقل والحرف والوظائف | `services`, `transport-logistics`, `jobs`, `education` (38) | مغطى |

فئات إضافية مقصودة: `office-supplies` (لوازم مكتبية ومدرسية) و`food-beverages` (مواد غذائية) لأن السوق المحلي يعرضها فعلاً.

---

## 6. المقارنة مع الفئات الحالية في MEGA

الفئات الحالية 12، مسطّحة، وبلا أب (`categories.parent_id` غير موجود في المخطط الحالي).

| الفئة الحالية | slug الحالي | الموقع في الشجرة الجديدة | ملاحظة |
| --- | --- | --- | --- |
| Vehicles | `vehicles` | `vehicles` (مستوى 1) | نفس الـ slug — لا كسر للروابط |
| Real Estate | `real-estate` | `real-estate` | نفس الـ slug |
| Mobile Phones | `mobile-phones` | `mobile-phones` | وُسِّع إلى هواتف وأجهزة لوحية وملحقات |
| Electronics | `electronics` | `electronics` + `computers` + `video-games` | الفئة القديمة تبقى صالحة؛ الجديد يضيف تفصيلاً |
| Home & Furniture | `home-furniture` | `home-furniture` + `kitchen-dining` + `home-garden` + `home-appliances` | نفس الـ slug للفئة الأم |
| Fashion | `fashion` | `fashion` + `beauty-care` | نفس الـ slug |
| Jobs | `jobs` | `jobs` | نفس الـ slug، مع 12 قطاعاً فرعياً |
| Services | `services` | `services` + `transport-logistics` + `education` | نفس الـ slug |
| Pets | `pets` | `pets` | نفس الـ slug |
| Education | `education` | `education` | نفس الـ slug |
| Sports | `sports` | `sports` | حُفظ الـ slug `sports` (الاسم الجديد: Sports & Fitness) |
| Books | `books` | `books` | حُفظ الـ slug `books` (الاسم الجديد: Books & Media) |

### قواعد الأمان للمرحلة الثانية

1. **حفظ الـ slug لكل فئة من الـ 12 الحالية** — أُنجز في هذه الشجرة، وبذلك تبقى روابط `/search?category=vehicles` صالحة.
2. **عدم إعادة تسمية `categories.name` الحالي** قبل مراجعة، لأن الجدول يفرض `UNIQUE(name)`.
3. الفئات الـ 18 الجديدة تُضاف كصفوف جديدة فقط، بلا حذف ولا دمج.
4. الإعلانات الحالية تبقى على `category_id` الحالي؛ لا يُعاد ربطها إلا بقرار صريح في المرحلة الثانية.

### الفئات الجديدة التي لم تكن موجودة

`vehicle-parts`, `computers`, `video-games`, `kitchen-dining`, `home-appliances`, `home-garden`, `beauty-care`, `health`, `baby-kids`, `hobbies-collectibles`, `toys-games`, `office-supplies`, `tools-diy`, `construction-materials`, `industrial-equipment`, `agriculture`, `transport-logistics`, `food-beverages`.

---

## 7. الأيقونات

كل الأسماء تحققت برمجياً مقابل التصديرات الفعلية لحزمة `lucide-react@0.575.0` المثبتة في المشروع: **163 أيقونة مستخدمة، 0 مفقودة**.

ملاحظة مهمة: خريطة `CATEGORY_ICONS` في `src/components/CategoryCard.tsx` تعرف 13 أيقونة فقط، وأي اسم آخر يسقط تلقائياً إلى `Tag`. لذلك تحتاج المرحلة الثانية إلى توسيع الخريطة (تعديل UI مقصود، غير مسموح الآن).

### أيقونات المستوى 1 (30)

| الفئة | slug | الأيقونة | عدد الفئات التي تستخدمها |
| --- | --- | --- | --- |
| Vehicles | `vehicles` | `Car` | 6 |
| Vehicle Parts & Accessories | `vehicle-parts` | `Cog` | 8 |
| Real Estate | `real-estate` | `Home` | 2 |
| Mobile Phones & Tablets | `mobile-phones` | `Smartphone` | 3 |
| Computers & Office Tech | `computers` | `Laptop` | 5 |
| Consumer Electronics | `electronics` | `Tv` | 5 |
| Video Games & Consoles | `video-games` | `Gamepad2` | 6 |
| Furniture | `home-furniture` | `Armchair` | 7 |
| Household Appliances | `home-appliances` | `Refrigerator` | 4 |
| Kitchen & Dining | `kitchen-dining` | `Utensils` | 2 |
| Home & Garden | `home-garden` | `Sprout` | 3 |
| Fashion & Clothing | `fashion` | `Shirt` | 9 |
| Beauty & Personal Care | `beauty-care` | `Sparkles` | 7 |
| Health & Wellness | `health` | `HeartPulse` | 1 |
| Baby & Kids | `baby-kids` | `Baby` | 6 |
| Sports & Fitness | `sports` | `Dumbbell` | 4 |
| Hobbies & Collectibles | `hobbies-collectibles` | `Palette` | 1 |
| Pets & Animals | `pets` | `PawPrint` | 4 |
| Toys & Games | `toys-games` | `Puzzle` | 6 |
| Books & Media | `books` | `BookOpen` | 4 |
| Office & School Supplies | `office-supplies` | `NotebookPen` | 2 |
| Tools & DIY | `tools-diy` | `Hammer` | 5 |
| Building Materials | `construction-materials` | `HardHat` | 6 |
| Industrial Equipment & Machinery | `industrial-equipment` | `Factory` | 3 |
| Agriculture & Farming | `agriculture` | `Wheat` | 3 |
| Transport & Logistics | `transport-logistics` | `Truck` | 5 |
| Professional Services | `services` | `Wrench` | 2 |
| Jobs & Employment | `jobs` | `Briefcase` | 3 |
| Education & Training | `education` | `GraduationCap` | 8 |
| Food & Beverages | `food-beverages` | `ShoppingBasket` | 1 |

### كل الأسماء المستخدمة (163)

```
Accessibility, Activity, AirVent, Anvil, Apple, Archive, Armchair, Baby, Bath, BatteryCharging, BedDouble, BedSingle, Bike, Bird, Blend, Blinds, Blocks, Bone, BookOpen, Briefcase, Brush, Bug, Building, Building2, Cable, Camera, Candy, Car, CarFront, Caravan, Cat, ChefHat, CircleDot, CircuitBoard, ClipboardList, Cog, Computer, Container, CookingPot, Cpu, Croissant, Cross, Crosshair, CupSoda, Dices, Disc, Dog, DoorClosed, Drill, Droplet, Droplets, Drumstick, Dumbbell, Egg, Factory, Fan, Files, Fish, Flame, FlaskConical, Flower2, Footprints, Forklift, Gamepad2, Gem, GlassWater, Glasses, GraduationCap, Guitar, Hammer, Hand, HandHelping, HardDrive, HardHat, Headphones, HeartPulse, Heater, Home, House, HousePlug, HousePlus, Joystick, KeyRound, Keyboard, Lamp, LandPlot, Landmark, Languages, Laptop, Layers, LayoutGrid, Leaf, Library, Lightbulb, MapPin, Megaphone, Microwave, Milk, Monitor, Mountain, Music, Newspaper, NotebookPen, Package, PaintRoller, Palette, Palmtree, PanelTop, PartyPopper, PawPrint, Phone, Pickaxe, Pill, Plane, Presentation, Printer, Projector, Puzzle, Rabbit, Refrigerator, Router, Ruler, Scissors, Server, Shield, ShieldCheck, Ship, Shirt, ShoppingBag, ShoppingBasket, Shovel, ShowerHead, Smartphone, Snowflake, Sparkles, Speaker, SprayCan, Sprout, Square, SquareParking, Stethoscope, Store, Swords, Table2, Tablet, Tent, Ticket, Tractor, TreePine, Trees, Truck, Tv, Users, Utensils, Warehouse, WashingMachine, Watch, Waves, Wheat, Wind, Wine, Wrench, Zap
```

أعلى تكراراً: `Shirt` (9), `Cog` (8), `GraduationCap` (8), `Armchair` (7), `Sparkles` (7), `Car` (6), `Gamepad2` (6), `Baby` (6).

---

## 8. ما استُبعد بقرار

| المستبعد | السبب |
| --- | --- |
| عمق Google الكامل (المستوى 3 وما بعده) | الطلب مستويان فقط؛ العمق يربك التصفح |
| تفاصيل الغذاء الدقيقة (باركود، سعرات، مكونات) | غير مناسبة لإعلان مبوب |
| `Mature` (Google 772) | غير مناسب للمنصة |
| باركودات المنتجات وأرقام الموديلات | بيانات موردين لا تُستخدم في الإعلانات |
| فروع Google بلا طلب سوقي جزائري (مثل Snowmobiles) | تقليل الضجيج |

---

## 9. نموذج البيانات المسلم

كل صف (رئيسي أو فرعي) فيه:

| الحقل | مثال | ملاحظة |
| --- | --- | --- |
| `id` | `3f0d2286-0245-5f71-bdb8-32d0bbd4af5c` | UUIDv5 من الـ slug — ثابت في كل بناء |
| `parent_id` | `null` للرئيسي، أو id الأب | |
| `slug` | `mobile-phones` | فريد، URL-friendly |
| `name` | `Mobile Phones & Tablets` | إنجليزي |
| `name_ar` | `هواتف وأجهزة لوحية` | عربي فصيح |
| `name_fr` | `Téléphones et tablettes` | فرنسي |
| `icon` | `Smartphone` | اسم مكوّن Lucide |
| `source_ref` | `google:267` / `schema:Apartment` | مرجع الأرشفة |
| `source_match` | `exact` / `nearest` / `equivalent` | دقة المطابقة |
| `sort_order` | `1…324` | ترتيب العرض العالمي |

`import-ready/categories_seed.json` مصفوفة مسطحة بنفس الحقول، مرتّبة بحيث يظهر الأب قبل أبنائه — جاهزة للإدراج المباشر عند الطلب.

---

## 10. متطلبات المرحلة الثانية (الربط وقاعدة البيانات)

1. **عمود الأب:** `ALTER TABLE categories ADD COLUMN parent_id UUID REFERENCES categories(id) ON DELETE RESTRICT;` + فهرس `CREATE INDEX idx_categories_parent ON categories(parent_id);`
2. **قيد العمق:** `CHECK` يمنع `parent_id` لصف أبيه `parent_id` غير فارغ (مستويان فقط).
3. **قيد الأب الفريد:** `UNIQUE(parent_id, slug)` بدل `UNIQUE(slug)` وحده، لتفادي تعارض الأسماء الفرعية المتشابهة بين القطاعات.
4. **الاستيراد الآمن:** إدراج الفئات الـ 18 الجديدة أولاً، ثم 294 فرعية، مع `ON CONFLICT (slug) DO NOTHING` وحفظ الـ ids الحالية.
5. **الإعلانات:** إضافة `category_id` الفرعي تدريجياً؛ الإبقاء على `category_id` الحالي كأب افتراضي عند الترحيل.
6. **الأيقونات:** توسيع `CATEGORY_ICONS` بالـ 163 اسماً، أو إضافة خريطة كسولة.
7. **الواجهة:** منتقي فئتين (أب ← فرعي) في نموذج الإعلان، مع «الكل» في المستوى الثاني.
8. **SEO:** JSON-LD `BreadcrumbList` + `Product.category`، و`sitemap` لكل `slug`، وإعادة توجيه 301 عند أي تغيير لاحق.
9. **البحث:** فهرس على `(parent_id, slug)` وترشيح الفئة يشمل الأبناء عند اختيار الأب.
10. **الترجمة الحالية:** `category_fields`/`CATEGORY_SPECS` مبنية على 12 slug قديماً؛ تبقى تعمل، وتُوسَّع لاحقاً لكل فرعية تحتاج حقولاً.

---

## 11. كيفية التحقق وإعادة البناء

```bash
python3 data/taxonomy/sources/build_taxonomy.py
```

يفشل السكربت فوراً عند: id مكرر، slug مكرر، أب غير موجود، حقل ترجمة فارغ، أو معرّف Google غير موجود في الملف الرسمي. آخر تشغيل: نجح، 30/294/324، و163 أيقونة موجودة في Lucide.

---

## 12. الإسناد

> Category names adapted from the Google Product Taxonomy (CC BY 4.0) and
> Schema.org (CC BY-SA 3.0). Arabic and French labels are direct translations
> prepared for MEGA Marketplace.
