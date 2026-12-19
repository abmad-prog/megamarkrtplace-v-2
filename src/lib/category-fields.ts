import { z } from "zod";
import type { Json } from "@/integrations/supabase/types";
import type { Language } from "@/lib/i18n";

export type AdAttributes = Record<string, string | number>;

const attributesSchema = z.record(z.string(), z.union([z.string(), z.number()]));

type Localized = { en: string; fr: string; ar: string };
/** Stored value, then its label in English, French and Arabic. */
type SpecOption = readonly [value: string, en: string, fr: string, ar: string];

export interface SpecField {
  key: string;
  type: "text" | "number" | "select";
  label: Localized;
  unit?: Localized;
  options?: ReadonlyArray<SpecOption>;
  min?: number;
  max?: number;
}

const KM: Localized = { en: "km", fr: "km", ar: "كم" };
const M2: Localized = { en: "m²", fr: "m²", ar: "م²" };
const DZD: Localized = { en: "DA", fr: "DA", ar: "د.ج" };

const YES_NO: ReadonlyArray<SpecOption> = [
  ["yes", "Yes", "Oui", "نعم"],
  ["no", "No", "Non", "لا"],
];

const MODEL: SpecField = {
  key: "model",
  type: "text",
  label: { en: "Model", fr: "Modèle", ar: "الموديل" },
};

const BRAND: SpecField = {
  key: "brand",
  type: "text",
  label: { en: "Brand", fr: "Marque", ar: "الماركة" },
};

const COLOR: SpecField = {
  key: "color",
  type: "text",
  label: { en: "Color", fr: "Couleur", ar: "اللون" },
};

/** Specifications per category slug. Order is the display order. */
const CATEGORY_SPECS = {
  vehicles: [
    BRAND,
    MODEL,
    {
      key: "year",
      type: "number",
      label: { en: "Year of manufacture", fr: "Année de fabrication", ar: "سنة الصنع" },
      min: 1886,
      max: 2030,
    },
    {
      key: "mileage",
      type: "number",
      label: { en: "Mileage", fr: "Kilométrage", ar: "الكيلومترات" },
      unit: KM,
      min: 0,
    },
    {
      key: "fuel",
      type: "select",
      label: { en: "Fuel", fr: "Carburant", ar: "نوع الوقود" },
      options: [
        ["Petrol", "Petrol", "Essence", "بنزين"],
        ["Diesel", "Diesel", "Diesel", "ديزل"],
        ["LPG", "LPG", "GPL", "غاز GPL"],
        ["Hybrid", "Hybrid", "Hybride", "هجين"],
        ["Electric", "Electric", "Électrique", "كهربائي"],
      ],
    },
    {
      key: "gearbox",
      type: "select",
      label: { en: "Transmission", fr: "Boîte de vitesses", ar: "علبة السرعة" },
      options: [
        ["Manual", "Manual", "Manuelle", "يدوية"],
        ["Automatic", "Automatic", "Automatique", "أوتوماتيك"],
      ],
    },
    {
      key: "engine",
      type: "number",
      label: { en: "Engine size", fr: "Cylindrée", ar: "سعة المحرك" },
      unit: { en: "L", fr: "L", ar: "لتر" },
      min: 0,
    },
    COLOR,
    {
      key: "papers",
      type: "select",
      label: { en: "Paperwork", fr: "Papiers", ar: "حالة الأوراق" },
      options: [
        ["carte_grise", "Registration card", "Carte grise", "بطاقة رمادية"],
        ["licence", "Licence", "Licence", "ليسانس"],
      ],
    },
  ],
  "real-estate": [
    {
      key: "offer",
      type: "select",
      label: { en: "Offer type", fr: "Type d'offre", ar: "نوع العرض" },
      options: [
        ["sale", "For sale", "Vente", "بيع"],
        ["rent", "For rent", "Location", "كراء"],
        ["holiday_rent", "Holiday rental", "Location de vacances", "كراء عطل"],
        ["swap", "Exchange", "Échange", "تبادل"],
      ],
    },
    {
      key: "property_type",
      type: "select",
      label: { en: "Property type", fr: "Type de bien", ar: "نوع العقار" },
      options: [
        ["apartment", "Apartment", "Appartement", "شقة"],
        ["villa", "Villa", "Villa", "فيلا"],
        ["house", "House", "Maison", "منزل"],
        ["studio", "Studio", "Studio", "ستوديو"],
        ["land", "Land", "Terrain", "أرض"],
        ["shop", "Shop", "Local commercial", "محل"],
      ],
    },
    {
      key: "area",
      type: "number",
      label: { en: "Area", fr: "Surface", ar: "المساحة" },
      unit: M2,
      min: 0,
    },
    {
      key: "rooms",
      type: "number",
      label: { en: "Rooms", fr: "Nombre de pièces", ar: "عدد الغرف" },
      min: 0,
    },
    {
      key: "floor",
      type: "number",
      label: { en: "Floor", fr: "Étage", ar: "الطابق" },
      min: 0,
    },
    {
      key: "furnished",
      type: "select",
      label: { en: "Furnished", fr: "Meublé", ar: "مفروش" },
      options: YES_NO,
    },
    {
      key: "papers",
      type: "select",
      label: { en: "Paperwork", fr: "Papiers", ar: "الأوراق" },
      options: [
        ["notarized_deed", "Notarized deed", "Acte notarié", "عقد موثق"],
        ["land_register", "Land register", "Livret foncier", "دفتر عقاري"],
        ["decision", "Decision", "Décision", "قرار"],
      ],
    },
  ],
  "mobile-phones": [
    BRAND,
    MODEL,
    {
      key: "storage",
      type: "select",
      label: { en: "Storage", fr: "Stockage", ar: "سعة التخزين" },
      options: [
        ["32GB", "32 GB", "32 Go", "32 جيجا"],
        ["64GB", "64 GB", "64 Go", "64 جيجا"],
        ["128GB", "128 GB", "128 Go", "128 جيجا"],
        ["256GB", "256 GB", "256 Go", "256 جيجا"],
        ["512GB", "512 GB", "512 Go", "512 جيجا"],
        ["1TB", "1 TB", "1 To", "1 تيرابايت"],
      ],
    },
    {
      key: "ram",
      type: "select",
      label: { en: "RAM", fr: "RAM", ar: "الرام" },
      options: [
        ["2GB", "2 GB", "2 Go", "2 جيجا"],
        ["3GB", "3 GB", "3 Go", "3 جيجا"],
        ["4GB", "4 GB", "4 Go", "4 جيجا"],
        ["6GB", "6 GB", "6 Go", "6 جيجا"],
        ["8GB", "8 GB", "8 Go", "8 جيجا"],
        ["12GB", "12 GB", "12 Go", "12 جيجا"],
        ["16GB", "16 GB", "16 Go", "16 جيجا"],
      ],
    },
    COLOR,
    {
      key: "original_box",
      type: "select",
      label: { en: "Original box", fr: "Boîte d'origine", ar: "مع العلبة الأصلية" },
      options: YES_NO,
    },
  ],
  electronics: [
    {
      key: "device_type",
      type: "select",
      label: { en: "Device type", fr: "Type d'appareil", ar: "النوع" },
      options: [
        ["tv", "Television", "Téléviseur", "تلفاز"],
        ["laptop", "Laptop", "Ordinateur portable", "كمبيوتر محمول"],
        ["desktop", "Desktop", "Ordinateur de bureau", "كمبيوتر مكتبي"],
        ["gaming", "Gaming console", "Console de jeux", "ألعاب"],
        ["camera", "Camera", "Appareil photo", "كاميرا"],
        ["tablet", "Tablet", "Tablette", "لوحة إلكترونية"],
        ["audio", "Audio", "Audio", "صوتيات"],
        ["other", "Other", "Autre", "أخرى"],
      ],
    },
    BRAND,
    MODEL,
    {
      key: "warranty",
      type: "select",
      label: { en: "Warranty", fr: "Garantie", ar: "الضمان" },
      options: [
        ["none", "No warranty", "Sans garantie", "بدون ضمان"],
        ["3_months", "3 months", "3 mois", "3 أشهر"],
        ["6_months", "6 months", "6 mois", "6 أشهر"],
        ["12_months", "12 months", "12 mois", "12 شهراً"],
        ["24_months", "24 months", "24 mois", "24 شهراً"],
      ],
    },
  ],
  "home-furniture": [
    {
      key: "furniture_type",
      type: "select",
      label: { en: "Furniture type", fr: "Type de meuble", ar: "نوع الأثاث" },
      options: [
        ["sofa", "Sofa", "Canapé", "أريكة"],
        ["bed", "Bed", "Lit", "سرير"],
        ["table", "Table", "Table", "طاولة"],
        ["chair", "Chair", "Chaise", "كرسي"],
        ["wardrobe", "Wardrobe", "Armoire", "خزانة"],
        ["kitchen", "Kitchen", "Cuisine", "مطبخ"],
        ["decor", "Decoration", "Décoration", "ديكور"],
        ["other", "Other", "Autre", "أخرى"],
      ],
    },
    {
      key: "material",
      type: "select",
      label: { en: "Material", fr: "Matériau", ar: "المادة" },
      options: [
        ["wood", "Wood", "Bois", "خشب"],
        ["metal", "Metal", "Métal", "معدن"],
        ["fabric", "Fabric", "Tissu", "قماش"],
        ["glass", "Glass", "Verre", "زجاج"],
        ["leather", "Leather", "Cuir", "جلد"],
        ["other", "Other", "Autre", "أخرى"],
      ],
    },
    {
      key: "seats",
      type: "number",
      label: { en: "Seats", fr: "Places", ar: "عدد المقاعد" },
      min: 0,
    },
    {
      key: "dimensions",
      type: "text",
      label: { en: "Dimensions", fr: "Dimensions", ar: "الأبعاد" },
      unit: { en: "cm", fr: "cm", ar: "سم" },
    },
  ],
  fashion: [
    {
      key: "clothing_type",
      type: "select",
      label: { en: "Type", fr: "Type", ar: "النوع" },
      options: [
        ["men", "Men", "Homme", "رجالي"],
        ["women", "Women", "Femme", "نسائي"],
        ["kids", "Kids", "Enfant", "أطفال"],
        ["shoes", "Shoes", "Chaussures", "أحذية"],
        ["bags", "Bags", "Sacs", "حقائب"],
        ["accessories", "Accessories", "Accessoires", "إكسسوارات"],
      ],
    },
    {
      key: "size",
      type: "select",
      label: { en: "Size", fr: "Taille", ar: "المقاس" },
      options: [
        ["XS", "XS", "XS", "XS"],
        ["S", "S", "S", "S"],
        ["M", "M", "M", "M"],
        ["L", "L", "L", "L"],
        ["XL", "XL", "XL", "XL"],
        ["XXL", "XXL", "XXL", "XXL"],
        ["XXXL", "XXXL", "XXXL", "XXXL"],
      ],
    },
    BRAND,
    {
      key: "material",
      type: "text",
      label: { en: "Material", fr: "Matière", ar: "المادة" },
    },
  ],
  jobs: [
    {
      key: "contract",
      type: "select",
      label: { en: "Contract", fr: "Contrat", ar: "نوع العقد" },
      options: [
        ["full_time", "Full time", "Temps plein", "دوام كامل"],
        ["part_time", "Part time", "Temps partiel", "دوام جزئي"],
        ["temporary", "Temporary", "Temporaire", "مؤقت"],
        ["internship", "Internship", "Stage", "تدريب"],
        ["freelance", "Freelance", "Freelance", "عمل حر"],
      ],
    },
    {
      key: "sector",
      type: "text",
      label: { en: "Sector", fr: "Secteur", ar: "القطاع" },
    },
    {
      key: "experience",
      type: "select",
      label: { en: "Experience", fr: "Expérience", ar: "الخبرة" },
      options: [
        ["none", "No experience", "Débutant", "بدون خبرة"],
        ["1_2_years", "1 to 2 years", "1 à 2 ans", "1 إلى 2 سنة"],
        ["3_5_years", "3 to 5 years", "3 à 5 ans", "3 إلى 5 سنوات"],
        ["5_plus_years", "More than 5 years", "Plus de 5 ans", "أكثر من 5 سنوات"],
      ],
    },
    {
      key: "education_level",
      type: "select",
      label: { en: "Education level", fr: "Niveau d'études", ar: "المستوى الدراسي" },
      options: [
        ["primary", "Primary", "Primaire", "ابتدائي"],
        ["secondary", "Secondary", "Secondaire", "ثانوي"],
        ["bachelor", "Bachelor", "Licence", "ليسانس"],
        ["master", "Master", "Master", "ماستر"],
        ["doctorate", "Doctorate", "Doctorat", "دكتوراه"],
      ],
    },
    {
      key: "salary",
      type: "number",
      label: { en: "Monthly salary", fr: "Salaire mensuel", ar: "الراتب الشهري" },
      unit: DZD,
      min: 0,
    },
    {
      key: "work_mode",
      type: "select",
      label: { en: "Work mode", fr: "Mode de travail", ar: "مكان العمل" },
      options: [
        ["onsite", "On site", "Sur site", "حضوري"],
        ["remote", "Remote", "À distance", "عن بعد"],
        ["hybrid", "Hybrid", "Hybride", "مختلط"],
      ],
    },
  ],
  services: [
    {
      key: "service_type",
      type: "select",
      label: { en: "Service type", fr: "Type de service", ar: "نوع الخدمة" },
      options: [
        ["repair", "Repair", "Réparation", "إصلاح"],
        ["construction", "Construction", "Construction", "بناء"],
        ["cleaning", "Cleaning", "Nettoyage", "تنظيف"],
        ["transport", "Transport", "Transport", "نقل"],
        ["tutoring", "Tutoring", "Cours particuliers", "دروس خصوصية"],
        ["beauty", "Beauty", "Beauté", "تجميل"],
        ["other", "Other", "Autre", "أخرى"],
      ],
    },
    {
      key: "coverage",
      type: "select",
      label: { en: "Coverage", fr: "Zone couverte", ar: "نطاق الخدمة" },
      options: [
        ["local", "Local", "Local", "محلي"],
        ["wilaya", "Wilaya", "Wilaya", "الولاية"],
        ["national", "National", "National", "وطني"],
      ],
    },
    {
      key: "availability",
      type: "select",
      label: { en: "Availability", fr: "Disponibilité", ar: "التوفر" },
      options: [
        ["weekdays", "Weekdays", "Jours ouvrables", "أيام العمل"],
        ["weekends", "Weekends", "Week-ends", "عطلة الأسبوع"],
        ["always", "Every day", "Tous les jours", "كل الأيام"],
      ],
    },
    {
      key: "delivery_mode",
      type: "select",
      label: { en: "Service mode", fr: "Mode de service", ar: "طريقة تقديم الخدمة" },
      options: [
        ["on_site", "At the client", "Chez le client", "عند العميل"],
        ["at_home", "At my place", "Chez moi", "عندي"],
        ["online", "Online", "En ligne", "عن بعد"],
      ],
    },
  ],
  pets: [
    {
      key: "species",
      type: "select",
      label: { en: "Species", fr: "Espèce", ar: "النوع" },
      options: [
        ["cat", "Cat", "Chat", "قط"],
        ["dog", "Dog", "Chien", "كلب"],
        ["bird", "Bird", "Oiseau", "طائر"],
        ["fish", "Fish", "Poisson", "سمك"],
        ["other", "Other", "Autre", "أخرى"],
      ],
    },
    {
      key: "age_months",
      type: "number",
      label: { en: "Age", fr: "Âge", ar: "العمر" },
      unit: { en: "months", fr: "mois", ar: "شهر" },
      min: 0,
    },
    {
      key: "gender",
      type: "select",
      label: { en: "Gender", fr: "Sexe", ar: "الجنس" },
      options: [
        ["male", "Male", "Mâle", "ذكر"],
        ["female", "Female", "Femelle", "أنثى"],
      ],
    },
    {
      key: "vaccinated",
      type: "select",
      label: { en: "Vaccinated", fr: "Vacciné", ar: "مطعم" },
      options: YES_NO,
    },
  ],
  education: [
    {
      key: "course_type",
      type: "select",
      label: { en: "Course type", fr: "Type de cours", ar: "نوع التكوين" },
      options: [
        ["language", "Languages", "Langues", "لغات"],
        ["science", "Science", "Sciences", "علوم"],
        ["exam_prep", "Exam preparation", "Préparation d'examens", "تحضير الامتحانات"],
        ["professional", "Professional", "Professionnel", "مهني"],
        ["other", "Other", "Autre", "أخرى"],
      ],
    },
    {
      key: "level",
      type: "select",
      label: { en: "Level", fr: "Niveau", ar: "المستوى" },
      options: [
        ["beginner", "Beginner", "Débutant", "مبتدئ"],
        ["intermediate", "Intermediate", "Intermédiaire", "متوسط"],
        ["advanced", "Advanced", "Avancé", "متقدم"],
      ],
    },
    {
      key: "mode",
      type: "select",
      label: { en: "Mode", fr: "Mode", ar: "طريقة الدراسة" },
      options: [
        ["online", "Online", "En ligne", "عن بعد"],
        ["in_person", "In person", "Présentiel", "حضوري"],
        ["hybrid", "Hybrid", "Hybride", "مختلط"],
      ],
    },
    {
      key: "duration",
      type: "text",
      label: { en: "Duration", fr: "Durée", ar: "المدة" },
    },
  ],
  sports: [
    {
      key: "sport_type",
      type: "select",
      label: { en: "Sport", fr: "Sport", ar: "الرياضة" },
      options: [
        ["football", "Football", "Football", "كرة القدم"],
        ["fitness", "Fitness", "Fitness", "لياقة"],
        ["cycling", "Cycling", "Cyclisme", "دراجات"],
        ["swimming", "Swimming", "Natation", "سباحة"],
        ["martial_arts", "Martial arts", "Arts martiaux", "فنون قتالية"],
        ["running", "Running", "Course", "جري"],
        ["other", "Other", "Autre", "أخرى"],
      ],
    },
    BRAND,
    {
      key: "size",
      type: "text",
      label: { en: "Size", fr: "Taille", ar: "المقاس" },
    },
  ],
  books: [
    {
      key: "genre",
      type: "select",
      label: { en: "Genre", fr: "Genre", ar: "التصنيف" },
      options: [
        ["novel", "Novel", "Roman", "رواية"],
        ["education", "Education", "Éducation", "تعليمي"],
        ["religion", "Religion", "Religion", "ديني"],
        ["children", "Children", "Enfants", "أطفال"],
        ["comics", "Comics", "BD", "قصص مصورة"],
        ["other", "Other", "Autre", "أخرى"],
      ],
    },
    {
      key: "language",
      type: "select",
      label: { en: "Language", fr: "Langue", ar: "اللغة" },
      options: [
        ["ar", "Arabic", "Arabe", "العربية"],
        ["fr", "French", "Français", "الفرنسية"],
        ["en", "English", "Anglais", "الإنجليزية"],
        ["other", "Other", "Autre", "أخرى"],
      ],
    },
    {
      key: "author",
      type: "text",
      label: { en: "Author", fr: "Auteur", ar: "المؤلف" },
    },
    {
      key: "pages",
      type: "number",
      label: { en: "Pages", fr: "Pages", ar: "عدد الصفحات" },
      min: 1,
    },
  ],
  "vehicle-parts": [
    {
      key: "part_type",
      type: "select",
      label: { en: "Part type", fr: "Type de pièce", ar: "نوع القطعة" },
      options: [
        ["engine", "Engine", "Moteur", "محرك"],
        ["body", "Body", "Carrosserie", "هيكل"],
        ["electrical", "Electrical", "Électrique", "كهرباء"],
        ["interior", "Interior", "Intérieur", "داخلية"],
        ["suspension", "Suspension", "Suspension", "تعليق"],
        ["brakes", "Brakes", "Freinage", "فرامل"],
        ["tires", "Tires & wheels", "Pneus et roues", "إطارات وعجلات"],
        ["other", "Other", "Autre", "أخرى"],
      ],
    },
    { key: "fits_model", type: "text", label: { en: "Fits model", fr: "Compatible avec", ar: "متوافقة مع" } },
    BRAND,
    { key: "part_number", type: "text", label: { en: "Part number", fr: "Référence", ar: "رقم القطعة" } },
    {
      key: "origin",
      type: "select",
      label: { en: "Origin", fr: "Origine", ar: "المصدر" },
      options: [
        ["original", "Original", "D'origine", "أصلية"],
        ["oem", "OEM", "OEM", "OEM"],
        ["aftermarket", "Aftermarket", "Adaptable", "بديلة"],
      ],
    },
    {
      key: "part_condition",
      type: "select",
      label: { en: "Part condition", fr: "État de la pièce", ar: "حالة القطعة" },
      options: [
        ["new", "New", "Neuve", "جديدة"],
        ["used", "Used", "Occasion", "مستعملة"],
      ],
    },
  ],
  computers: [
    {
      key: "device_type",
      type: "select",
      label: { en: "Device type", fr: "Type d'appareil", ar: "نوع الجهاز" },
      options: [
        ["laptop", "Laptop", "Ordinateur portable", "حاسوب محمول"],
        ["desktop", "Desktop", "Ordinateur de bureau", "حاسوب مكتبي"],
        ["gaming", "Gaming PC", "PC gaming", "حاسوب ألعاب"],
        ["monitor", "Monitor", "Écran", "شاشة"],
        ["printer", "Printer", "Imprimante", "طابعة"],
        ["network", "Network", "Réseau", "شبكة"],
        ["component", "Component", "Composant", "قطعة داخلية"],
        ["accessory", "Accessory", "Accessoire", "ملحق"],
      ],
    },
    BRAND,
    MODEL,
    { key: "cpu", type: "text", label: { en: "Processor", fr: "Processeur", ar: "المعالج" } },
    {
      key: "ram",
      type: "select",
      label: { en: "RAM", fr: "RAM", ar: "الرام" },
      options: [
        ["4GB", "4 GB", "4 Go", "4 جيجا"],
        ["8GB", "8 GB", "8 Go", "8 جيجا"],
        ["16GB", "16 GB", "16 Go", "16 جيجا"],
        ["32GB", "32 GB", "32 Go", "32 جيجا"],
        ["64GB", "64 GB", "64 Go", "64 جيجا"],
      ],
    },
    {
      key: "storage",
      type: "select",
      label: { en: "Storage", fr: "Stockage", ar: "التخزين" },
      options: [
        ["128GB", "128 GB", "128 Go", "128 جيجا"],
        ["256GB", "256 GB", "256 Go", "256 جيجا"],
        ["512GB", "512 GB", "512 Go", "512 جيجا"],
        ["1TB", "1 TB", "1 To", "1 تيرابايت"],
        ["2TB", "2 TB", "2 To", "2 تيرابايت"],
      ],
    },
    { key: "gpu", type: "text", label: { en: "Graphics", fr: "Carte graphique", ar: "كرت الشاشة" } },
    {
      key: "screen_size",
      type: "number",
      label: { en: "Screen size", fr: "Taille d'écran", ar: "حجم الشاشة" },
      unit: { en: "inch", fr: "pouces", ar: "بوصة" },
      min: 0,
    },
    {
      key: "warranty",
      type: "select",
      label: { en: "Warranty", fr: "Garantie", ar: "الضمان" },
      options: [
        ["none", "No warranty", "Sans garantie", "بدون ضمان"],
        ["3_months", "3 months", "3 mois", "3 أشهر"],
        ["6_months", "6 months", "6 mois", "6 أشهر"],
        ["12_months", "12 months", "12 mois", "12 شهراً"],
        ["24_months", "24 months", "24 mois", "24 شهراً"],
      ],
    },
  ],
  "home-appliances": [
    {
      key: "appliance_type",
      type: "select",
      label: { en: "Appliance type", fr: "Type d'appareil", ar: "نوع الجهاز" },
      options: [
        ["fridge", "Refrigerator", "Réfrigérateur", "ثلاجة"],
        ["washer", "Washing machine", "Lave-linge", "غسالة"],
        ["oven", "Oven", "Four", "فرن"],
        ["stove", "Stove", "Cuisinière", "طباخة"],
        ["microwave", "Microwave", "Micro-ondes", "ميكروويف"],
        ["dishwasher", "Dishwasher", "Lave-vaisselle", "غسالة أواني"],
        ["vacuum", "Vacuum cleaner", "Aspirateur", "مكنسة"],
        ["air_conditioner", "Air conditioner", "Climatiseur", "مكيف"],
        ["water_heater", "Water heater", "Chauffe-eau", "سخان ماء"],
        ["cookware", "Cookware", "Ustensiles", "أواني"],
        ["other", "Other", "Autre", "أخرى"],
      ],
    },
    BRAND,
    MODEL,
    { key: "capacity", type: "text", label: { en: "Capacity", fr: "Capacité", ar: "السعة" } },
    {
      key: "energy_class",
      type: "select",
      label: { en: "Energy class", fr: "Classe énergétique", ar: "الطاقة" },
      options: [
        ["A", "A", "A", "A"],
        ["B", "B", "B", "B"],
        ["C", "C", "C", "C"],
        ["D", "D", "D", "D"],
      ],
    },
    {
      key: "warranty",
      type: "select",
      label: { en: "Warranty", fr: "Garantie", ar: "الضمان" },
      options: [
        ["none", "No warranty", "Sans garantie", "بدون ضمان"],
        ["3_months", "3 months", "3 mois", "3 أشهر"],
        ["6_months", "6 months", "6 mois", "6 أشهر"],
        ["12_months", "12 months", "12 mois", "12 شهراً"],
      ],
    },
  ],
  "home-garden": [
    {
      key: "item_type",
      type: "select",
      label: { en: "Item type", fr: "Type d'article", ar: "نوع الغرض" },
      options: [
        ["decor", "Decor", "Décoration", "ديكور"],
        ["lighting", "Lighting", "Éclairage", "إضاءة"],
        ["bathroom", "Bathroom", "Salle de bain", "حمام"],
        ["textiles", "Textiles", "Textiles", "مفروشات"],
        ["plants", "Plants & seeds", "Plantes et graines", "نباتات وبذور"],
        ["garden_tool", "Garden tool", "Outil de jardin", "أداة حديقة"],
        ["solar", "Solar & heating", "Solaire et chauffage", "طاقة شمسية"],
        ["cleaning", "Cleaning", "Nettoyage", "تنظيف"],
        ["other", "Other", "Autre", "أخرى"],
      ],
    },
    BRAND,
    { key: "material", type: "text", label: { en: "Material", fr: "Matière", ar: "المادة" } },
    {
      key: "dimensions",
      type: "text",
      label: { en: "Dimensions", fr: "Dimensions", ar: "الأبعاد" },
      unit: { en: "cm", fr: "cm", ar: "سم" },
    },
    {
      key: "power_source",
      type: "select",
      label: { en: "Power source", fr: "Alimentation", ar: "مصدر الطاقة" },
      options: [
        ["none", "None", "Aucune", "بدون"],
        ["electric", "Electric", "Électrique", "كهربائي"],
        ["battery", "Battery", "Batterie", "بطارية"],
        ["solar", "Solar", "Solaire", "شمسي"],
      ],
    },
  ],
  "beauty-care": [
    {
      key: "product_type",
      type: "select",
      label: { en: "Product type", fr: "Type de produit", ar: "نوع المنتج" },
      options: [
        ["makeup", "Makeup", "Maquillage", "مكياج"],
        ["skincare", "Skincare", "Soin de la peau", "العناية بالبشرة"],
        ["haircare", "Haircare", "Soin des cheveux", "العناية بالشعر"],
        ["perfume", "Perfume", "Parfum", "عطر"],
        ["grooming", "Shaving & grooming", "Rasage", "حلاقة"],
        ["device", "Beauty device", "Appareil beauté", "جهاز تجميل"],
        ["other", "Other", "Autre", "أخرى"],
      ],
    },
    BRAND,
    {
      key: "skin_type",
      type: "select",
      label: { en: "Skin type", fr: "Type de peau", ar: "نوع البشرة" },
      options: [
        ["all", "All", "Tous", "كل الأنواع"],
        ["dry", "Dry", "Sèche", "جافة"],
        ["oily", "Oily", "Grasse", "دهنية"],
        ["sensitive", "Sensitive", "Sensible", "حساسة"],
        ["mixed", "Mixed", "Mixte", "مختلطة"],
      ],
    },
    {
      key: "volume",
      type: "number",
      label: { en: "Volume", fr: "Volume", ar: "الحجم" },
      unit: { en: "ml", fr: "ml", ar: "مل" },
      min: 0,
    },
    {
      key: "sealed",
      type: "select",
      label: { en: "Sealed", fr: "Scellé", ar: "مغلق" },
      options: YES_NO,
    },
  ],
  health: [
    {
      key: "product_type",
      type: "select",
      label: { en: "Product type", fr: "Type de produit", ar: "نوع المنتج" },
      options: [
        ["medical", "Medical supplies", "Matériel médical", "مستلزمات طبية"],
        ["mobility", "Mobility aid", "Aide à la mobilité", "أداة حركة"],
        ["monitor", "Health monitor", "Appareil de mesure", "جهاز قياس"],
        ["vitamins", "Vitamins", "Vitamines", "فيتامينات"],
        ["eyewear", "Eyewear", "Optique", "بصريات"],
        ["wellness", "Wellness", "Bien-être", "استرخاء"],
        ["other", "Other", "Autre", "أخرى"],
      ],
    },
    BRAND,
    {
      key: "usage",
      type: "select",
      label: { en: "Use", fr: "Usage", ar: "الاستخدام" },
      options: [
        ["home", "Home", "Domicile", "منزلي"],
        ["professional", "Professional", "Professionnel", "مهني"],
      ],
    },
    { key: "expiry", type: "text", label: { en: "Expiry date", fr: "Date d'expiration", ar: "تاريخ الانتهاء" } },
    {
      key: "certified",
      type: "select",
      label: { en: "Certified", fr: "Certifié", ar: "معتمد" },
      options: YES_NO,
    },
  ],
  "baby-kids": [
    {
      key: "item_type",
      type: "select",
      label: { en: "Item type", fr: "Type d'article", ar: "نوع الغرض" },
      options: [
        ["clothing", "Clothing", "Vêtements", "ملابس"],
        ["stroller", "Stroller & car seat", "Poussette et siège", "عربة ومقعد"],
        ["furniture", "Kids furniture", "Meuble enfant", "أثاث أطفال"],
        ["toy", "Toy", "Jouet", "لعبة"],
        ["feeding", "Feeding", "Repas", "تغذية"],
        ["care", "Care & bath", "Soins et bain", "عناية وحمام"],
        ["other", "Other", "Autre", "أخرى"],
      ],
    },
    {
      key: "age_range",
      type: "select",
      label: { en: "Age range", fr: "Tranche d'âge", ar: "الفئة العمرية" },
      options: [
        ["0_6m", "0 to 6 months", "0 à 6 mois", "0 إلى 6 أشهر"],
        ["6_24m", "6 to 24 months", "6 à 24 mois", "6 إلى 24 شهراً"],
        ["2_5y", "2 to 5 years", "2 à 5 ans", "2 إلى 5 سنوات"],
        ["6_12y", "6 to 12 years", "6 à 12 ans", "6 إلى 12 سنة"],
      ],
    },
    BRAND,
    {
      key: "pieces",
      type: "number",
      label: { en: "Pieces", fr: "Pièces", ar: "عدد القطع" },
      min: 0,
    },
    {
      key: "safety_certified",
      type: "select",
      label: { en: "Safety approved", fr: "Sécurité certifiée", ar: "سلامة معتمدة" },
      options: YES_NO,
    },
  ],
  "hobbies-collectibles": [
    {
      key: "hobby_type",
      type: "select",
      label: { en: "Hobby type", fr: "Type de loisir", ar: "نوع الهواية" },
      options: [
        ["instrument", "Musical instrument", "Instrument", "آلة موسيقية"],
        ["collectible", "Collectible", "Collection", "مقتنى"],
        ["craft", "Craft", "Artisanat", "حرفة"],
        ["model", "Model", "Maquette", "مجسم"],
        ["party", "Party supplies", "Fête", "حفلات"],
        ["art", "Art", "Art", "فن"],
        ["other", "Other", "Autre", "أخرى"],
      ],
    },
    { key: "instrument_type", type: "text", label: { en: "Instrument", fr: "Instrument", ar: "الآلة" } },
    { key: "period", type: "text", label: { en: "Period", fr: "Époque", ar: "الحقبة" } },
    BRAND,
    {
      key: "condition_grade",
      type: "select",
      label: { en: "Condition grade", fr: "État", ar: "درجة الحالة" },
      options: [
        ["mint", "Mint", "Comme neuf", "كالجديد"],
        ["good", "Good", "Bon", "جيد"],
        ["fair", "Fair", "Correct", "مقبول"],
        ["restore", "To restore", "À restaurer", "يحتاج إصلاح"],
      ],
    },
  ],
  "tools-diy": [
    {
      key: "tool_type",
      type: "select",
      label: { en: "Tool type", fr: "Type d'outil", ar: "نوع الأداة" },
      options: [
        ["power", "Power tool", "Outil électrique", "أداة كهربائية"],
        ["hand", "Hand tool", "Outil manuel", "أداة يدوية"],
        ["drill", "Drill", "Perceuse", "مثقب"],
        ["saw", "Saw", "Scie", "منشار"],
        ["measure", "Measuring", "Mesure", "قياس"],
        ["welding", "Welding", "Soudure", "لحام"],
        ["generator", "Generator", "Groupe électrogène", "مولد"],
        ["compressor", "Air compressor", "Compresseur", "ضاغط هواء"],
        ["other", "Other", "Autre", "أخرى"],
      ],
    },
    BRAND,
    {
      key: "power_source",
      type: "select",
      label: { en: "Power source", fr: "Alimentation", ar: "مصدر الطاقة" },
      options: [
        ["manual", "Manual", "Manuel", "يدوي"],
        ["electric", "Electric", "Électrique", "كهربائي"],
        ["battery", "Battery", "Batterie", "بطارية"],
        ["fuel", "Fuel", "Carburant", "وقود"],
      ],
    },
    {
      key: "voltage",
      type: "number",
      label: { en: "Voltage", fr: "Tension", ar: "الجهد" },
      unit: { en: "V", fr: "V", ar: "فولط" },
      min: 0,
    },
  ],
  "construction-materials": [
    {
      key: "material_type",
      type: "select",
      label: { en: "Material type", fr: "Type de matériau", ar: "نوع المادة" },
      options: [
        ["cement", "Cement", "Ciment", "إسمنت"],
        ["brick", "Brick & block", "Brique", "آجر"],
        ["wood", "Wood", "Bois", "خشب"],
        ["tile", "Tile & ceramic", "Carrelage", "بلاط"],
        ["door", "Doors", "Portes", "أبواب"],
        ["window", "Windows", "Fenêtres", "نوافذ"],
        ["plumbing", "Plumbing", "Plomberie", "سباكة"],
        ["electrical", "Electrical", "Électrique", "كهرباء"],
        ["paint", "Paint", "Peinture", "دهن"],
        ["metal", "Iron & metal", "Fer et métal", "حديد"],
        ["insulation", "Insulation", "Isolation", "عزل"],
        ["other", "Other", "Autre", "أخرى"],
      ],
    },
    BRAND,
    {
      key: "unit",
      type: "select",
      label: { en: "Unit", fr: "Unité", ar: "الوحدة" },
      options: [
        ["piece", "Piece", "Pièce", "قطعة"],
        ["m2", "Square metre", "Mètre carré", "متر مربع"],
        ["m3", "Cubic metre", "Mètre cube", "متر مكعب"],
        ["bag", "Bag", "Sac", "كيس"],
        ["ton", "Ton", "Tonne", "طن"],
        ["meter", "Metre", "Mètre", "متر"],
      ],
    },
    {
      key: "quantity",
      type: "number",
      label: { en: "Quantity", fr: "Quantité", ar: "الكمية" },
      min: 0,
    },
    { key: "dimensions", type: "text", label: { en: "Dimensions", fr: "Dimensions", ar: "الأبعاد" } },
  ],
  "industrial-equipment": [
    {
      key: "equipment_type",
      type: "select",
      label: { en: "Equipment type", fr: "Type d'équipement", ar: "نوع الجهاز" },
      options: [
        ["machine", "Machine", "Machine", "آلة"],
        ["handling", "Material handling", "Manutention", "مناولة"],
        ["storage", "Industrial storage", "Stockage", "تخزين"],
        ["control", "Automation", "Automatisation", "أتمتة"],
        ["lab", "Laboratory", "Laboratoire", "مخبر"],
        ["safety", "Safety gear", "Sécurité", "حماية"],
        ["other", "Other", "Autre", "أخرى"],
      ],
    },
    {
      key: "power",
      type: "number",
      label: { en: "Power", fr: "Puissance", ar: "القدرة" },
      unit: { en: "kW", fr: "kW", ar: "كيلوواط" },
      min: 0,
    },
    { key: "capacity", type: "text", label: { en: "Capacity", fr: "Capacité", ar: "السعة" } },
    {
      key: "year",
      type: "number",
      label: { en: "Year", fr: "Année", ar: "السنة" },
      min: 1950,
      max: 2030,
    },
    {
      key: "condition_part",
      type: "select",
      label: { en: "Condition", fr: "État", ar: "الحالة" },
      options: [
        ["new", "New", "Neuf", "جديد"],
        ["used", "Used", "Occasion", "مستعمل"],
      ],
    },
  ],
  agriculture: [
    {
      key: "product_type",
      type: "select",
      label: { en: "Product type", fr: "Type de produit", ar: "نوع المنتج" },
      options: [
        ["seeds", "Seeds & plants", "Semences", "بذور وشتلات"],
        ["fertilizer", "Fertilizer", "Engrais", "أسمدة"],
        ["irrigation", "Irrigation", "Irrigation", "سقي"],
        ["livestock", "Livestock", "Bétail", "مواشي"],
        ["feed", "Animal feed", "Aliment du bétail", "أعلاف"],
        ["equipment", "Farm equipment", "Équipement agricole", "تجهيزات فلاحية"],
        ["other", "Other", "Autre", "أخرى"],
      ],
    },
    {
      key: "unit",
      type: "select",
      label: { en: "Unit", fr: "Unité", ar: "الوحدة" },
      options: [
        ["piece", "Piece", "Pièce", "رأس/قطعة"],
        ["kg", "Kilogram", "Kilogramme", "كيلوغرام"],
        ["quintal", "Quintal", "Quintal", "قنطار"],
        ["liter", "Litre", "Litre", "لتر"],
      ],
    },
    {
      key: "quantity",
      type: "number",
      label: { en: "Quantity", fr: "Quantité", ar: "الكمية" },
      min: 0,
    },
    {
      key: "season",
      type: "select",
      label: { en: "Season", fr: "Saison", ar: "الموسم" },
      options: [
        ["all", "All year", "Toute l'année", "كل السنة"],
        ["winter", "Winter", "Hiver", "شتاء"],
        ["spring", "Spring", "Printemps", "ربيع"],
        ["summer", "Summer", "Été", "صيف"],
        ["autumn", "Autumn", "Automne", "خريف"],
      ],
    },
    {
      key: "certified",
      type: "select",
      label: { en: "Certified", fr: "Certifié", ar: "معتمد" },
      options: YES_NO,
    },
  ],
  "food-beverages": [
    {
      key: "product_type",
      type: "select",
      label: { en: "Product type", fr: "Type de produit", ar: "نوع المنتج" },
      options: [
        ["grocery", "Groceries", "Épicerie", "مواد غذائية"],
        ["fruit_veg", "Fruit & vegetables", "Fruits et légumes", "فواكه وخضروات"],
        ["meat", "Meat & poultry", "Viandes", "لحوم ودواجن"],
        ["dairy", "Dairy & eggs", "Laitiers et œufs", "ألبان وبيض"],
        ["bakery", "Bakery & pastry", "Boulangerie", "مخبزة وحلويات"],
        ["beverage", "Beverages", "Boissons", "مشروبات"],
        ["sweets", "Sweets & snacks", "Confiseries", "حلويات"],
        ["local", "Local & organic", "Bio et local", "طبيعي ومحلي"],
      ],
    },
    {
      key: "unit",
      type: "select",
      label: { en: "Unit", fr: "Unité", ar: "الوحدة" },
      options: [
        ["piece", "Piece", "Pièce", "قطعة"],
        ["kg", "Kilogram", "Kilogramme", "كيلوغرام"],
        ["liter", "Litre", "Litre", "لتر"],
        ["box", "Box", "Boîte", "علبة"],
      ],
    },
    {
      key: "quantity",
      type: "number",
      label: { en: "Quantity", fr: "Quantité", ar: "الكمية" },
      min: 0,
    },
    {
      key: "origin",
      type: "select",
      label: { en: "Origin", fr: "Origine", ar: "المصدر" },
      options: [
        ["local", "Local", "Local", "محلي"],
        ["imported", "Imported", "Importé", "مستورد"],
      ],
    },
    { key: "expiry", type: "text", label: { en: "Expiry date", fr: "Date d'expiration", ar: "تاريخ الانتهاء" } },
  ],
} satisfies Record<string, ReadonlyArray<SpecField>>;

type CategorySlug = keyof typeof CATEGORY_SPECS;

function isCategorySlug(value: string | null | undefined): value is CategorySlug {
  return value !== null && value !== undefined && Object.keys(CATEGORY_SPECS).includes(value);
}

/**
 * Read the specification fields of one category.
 * @param categorySlug Category slug, for example "vehicles".
 * @param fallbackSlug Parent slug, used when the picked category is a subcategory.
 * @returns The fields in display order, or an empty list for an unknown slug.
 */
export function getSpecFields(
  categorySlug: string | null | undefined,
  fallbackSlug?: string | null,
): Array<SpecField> {
  if (isCategorySlug(categorySlug)) {
    return [...CATEGORY_SPECS[categorySlug]];
  }
  if (isCategorySlug(fallbackSlug)) {
    return [...CATEGORY_SPECS[fallbackSlug]];
  }
  return [];
}

/**
 * Read the label of a field.
 * @param field Specification field.
 * @param lang Active language.
 * @returns The field label in that language.
 */
export function specFieldLabel(field: SpecField, lang: Language): string {
  return field.label[lang];
}

/**
 * Read the unit of a field.
 * @param field Specification field.
 * @param lang Active language.
 * @returns The unit in that language, or undefined when the field has no unit.
 */
export function specUnitLabel(field: SpecField, lang: Language): string | undefined {
  return field.unit?.[lang];
}

/**
 * Read the label of one stored option.
 * @param field Specification field.
 * @param value Stored option value.
 * @param lang Active language.
 * @returns The localized option label, or the stored value when it is unknown.
 */
export function specOptionLabel(field: SpecField, value: string, lang: Language): string {
  const option = field.options?.find((item) => item[0] === value);
  if (option === undefined) {
    return value;
  }
  const index = lang === "ar" ? 3 : lang === "fr" ? 2 : 1;
  return option[index];
}

/**
 * Format one stored value for display, with its unit.
 * @param field Specification field.
 * @param value Stored value.
 * @param lang Active language.
 * @returns The localized, unit-aware text of the value.
 */
export function formatSpecValue(field: SpecField, value: string | number, lang: Language): string {
  if (field.type === "select") {
    return specOptionLabel(field, String(value), lang);
  }
  const unit = specUnitLabel(field, lang);
  if (unit === undefined) {
    return String(value);
  }
  return `${String(value)} ${unit}`;
}

/**
 * Tell if a stored value is empty.
 * @param value Stored value.
 * @returns True when the value is missing or an empty string.
 */
export function isEmptySpecValue(value: string | number | undefined): boolean {
  return value === undefined || value === "";
}

const numberValueSchema = z.coerce.number();
const textValueSchema = z.string().max(500);

/**
 * Check the values of one category against its field rules.
 * @param fields Specification fields of the category.
 * @param values Values entered in the form.
 * @returns True when every non-empty value is valid.
 */
export function validateSpecValues(fields: Array<SpecField>, values: AdAttributes): boolean {
  return fields.every((field) => {
    const value = values[field.key];
    if (isEmptySpecValue(value)) {
      return true;
    }
    if (field.type === "number") {
      const parsed = numberValueSchema.safeParse(value);
      if (!parsed.success) {
        return false;
      }
      return (
        (field.min === undefined || parsed.data >= field.min) &&
        (field.max === undefined || parsed.data <= field.max)
      );
    }
    const parsed = textValueSchema.safeParse(value);
    if (!parsed.success) {
      return false;
    }
    if (field.type === "select") {
      return field.options?.some((option) => option[0] === parsed.data) === true;
    }
    return true;
  });
}

/**
 * Filter ads in memory with the details selected on the search page.
 * @param attributes Stored details of one ad.
 * @param categorySlug Category slug of the ad.
 * @param filters Selected filters, keyed by field key.
 * @returns True when the ad matches every selected filter.
 */
export function matchesSpecFilters(
  attributes: Json,
  categorySlug: string | null | undefined,
  filters: Record<string, string>,
): boolean {
  const fields = getSpecFields(categorySlug);
  const values = readAttributes(attributes);
  return Object.entries(filters).every(([key, raw]) => {
    if (raw === "") {
      return true;
    }
    const field = fields.find((item) => item.key === key);
    if (field === undefined) {
      return true;
    }
    const value = values[key];
    if (isEmptySpecValue(value)) {
      return false;
    }
    if (field.type === "number") {
      const numeric = numberValueSchema.safeParse(value);
      const minimum = numberValueSchema.safeParse(raw);
      return numeric.success && minimum.success && numeric.data >= minimum.data;
    }
    return String(value) === raw;
  });
}

/**
 * Read stored details from a JSONB column.
 * @param value JSONB value of the ad.
 * @returns The details map, or an empty map when the value is not a flat map.
 */
export function readAttributes(value: Json): AdAttributes {
  const parsed = attributesSchema.safeParse(value);
  return parsed.success ? parsed.data : {};
}

