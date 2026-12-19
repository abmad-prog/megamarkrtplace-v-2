#!/usr/bin/env python3
"""Build the MEGA Marketplace two-level taxonomy from real open standards.

Sources (verified, see sources/README.md):
  - Google Product Taxonomy 2021-09-21 (basepages/producttype), local copy:
    sources/google-product-taxonomy-2021-09-21.txt
  - Schema.org types (https://schema.org) for real estate, services, jobs and courses.

The script never touches the database, the app code or existing ads/categories.
It only writes files inside data/taxonomy/.

Usage: python3 sources/build_taxonomy.py
"""

from __future__ import annotations

import json
import re
import uuid
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
GOOGLE_FILE = ROOT / "sources" / "google-product-taxonomy-2021-09-21.txt"
NAMESPACE = uuid.UUID("6f1b0a6e-2a53-5a77-9d1e-1a2b3c4d5e6f")

# ─── Google taxonomy index ──────────────────────────────────────────────────
def load_google() -> dict[int, list[str]]:
    """Read the official file into {id: breadcrumb}."""
    index: dict[int, list[str]] = {}
    for line in GOOGLE_FILE.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        raw_id, path = line.split(" - ", 1)
        index[int(raw_id)] = path.split(" > ")
    return index


GOOGLE = load_google()

# ─── Taxonomy data ──────────────────────────────────────────────────────────
# Level 1: (slug, en, fr, ar, icon, ref)
# Level 2: (ref, en, fr, ar, icon or "")
#   ref = "google:<id>" or "schema:<Type>"
L1 = [
    ("vehicles", "Vehicles", "Véhicules", "سيارات ومركبات", "Car", "google:5614", [
        ("google:916", "Cars, Trucks & Vans", "Voitures, camions et fourgonnettes", "سيارات وشاحنات وفانات", "Car"),
        ("google:919", "Motorcycles & Scooters", "Motos et scooters", "دراجات نارية وسكوترات", "Bike"),
        ("google:503031", "Off-Road and All-Terrain Vehicles", "Véhicules tout-terrain", "مركبات الطرق الوعرة والدراجات الرباعية", "Mountain"),
        ("google:920", "Recreational Vehicles", "Camping-cars et caravanes", "بيوت متنقلة وكرفانات", "Caravan"),
        ("google:3540", "Watercraft", "Bateaux et embarcations", "قوارب وزوارق", "Ship"),
        ("google:3395", "Aircraft", "Aéronefs", "طائرات", "Plane"),
        ("google:3931", "Golf Carts", "Voiturettes de golf", "عربات غولف", ""),
        ("google:916", "Heavy Trucks & Buses", "Camions et bus", "شاحنات وحافلات", "Truck"),
    ]),
    ("vehicle-parts", "Vehicle Parts & Accessories", "Pièces et accessoires auto", "قطع غيار وملحقات المركبات", "Cog", "google:5613", [
        ("google:899", "Motor Vehicle Parts", "Pièces auto", "قطع غيار السيارات", ""),
        ("google:8526", "Motor Vehicle Electronics", "Électronique auto", "إلكترونيات المركبات", "CircuitBoard"),
        ("google:3318", "Motor Vehicle Lighting", "Éclairage auto", "إضاءة المركبات", "Lightbulb"),
        ("google:3020", "Tires, Wheels & Rims", "Pneus, roues et jantes", "إطارات وعجلات وجنوط", "CircleDot"),
        ("google:8137", "Motor Vehicle Engines", "Moteurs", "محركات", ""),
        ("google:2977", "Braking Systems", "Freinage", "أنظمة الفرامل", ""),
        ("google:2935", "Suspension Parts", "Suspension", "نظام التعليق", ""),
        ("google:2641", "Transmission & Drivetrain", "Transmission", "علبة السرعة ونقل الحركة", ""),
        ("google:908", "Exhaust Systems", "Échappement", "أنظمة العادم", ""),
        ("google:8233", "Interior Fittings", "Habillage intérieur", "تجهيزات داخلية", ""),
        ("google:913", "Vehicle Maintenance, Care & Decor", "Entretien et esthétique auto", "صيانة وتجميل المركبات", "SprayCan"),
        ("google:8301", "Vehicle Safety & Security", "Sécurité et protection auto", "أمان وحماية المركبات", "ShieldCheck"),
        ("google:8237", "Vehicle Storage & Cargo", "Rangement et bagagerie auto", "تخزين وحمل الأمتعة", "Package"),
    ]),
    ("real-estate", "Real Estate", "Immobilier", "عقارات", "Home", "schema:RealEstateListing", [
        ("schema:Apartment", "Apartments for Sale", "Appartements à vendre", "شقق للبيع", "Building2"),
        ("schema:Apartment", "Apartments for Rent", "Appartements à louer", "شقق للكراء", "Building"),
        ("schema:House", "Houses & Villas for Sale", "Maisons et villas à vendre", "منازل وفيلات للبيع", "House"),
        ("schema:House", "Houses & Villas for Rent", "Maisons et villas à louer", "منازل وفيلات للكراء", "HousePlus"),
        ("schema:Landform", "Land & Plots", "Terrains", "أراضي وبقع", "LandPlot"),
        ("schema:Landform", "Farms & Agricultural Land", "Fermes et terrains agricoles", "مزارع وأراضي فلاحية", "Trees"),
        ("schema:Store", "Commercial Property & Shops", "Locaux commerciaux", "محلات وعقارات تجارية", "Store"),
        ("schema:Place", "Offices", "Bureaux", "مكاتب", "Building"),
        ("schema:VacationRental", "Holiday Rentals", "Locations de vacances", "كراء العطل", "Palmtree"),
        ("schema:Room", "Rooms & Shared Housing", "Chambres et colocation", "غرف ومشاركة سكن", "BedDouble"),
        ("schema:Suite", "Student Housing", "Logements étudiants", "سكن طلابي", "GraduationCap"),
        ("schema:Place", "Garages & Parking", "Garages et parkings", "مرائب ومواقف", "SquareParking"),
        ("schema:RealEstateListing", "New Developments", "Programmes neufs", "مشاريع عقارية جديدة", "Landmark"),
    ]),
    ("mobile-phones", "Mobile Phones & Tablets", "Téléphones et tablettes", "هواتف وأجهزة لوحية", "Smartphone", "google:267", [
        ("google:267", "Smartphones", "Smartphones", "هواتف ذكية", ""),
        ("google:267", "Basic Phones", "Téléphones simples", "هواتف بسيطة", "Phone"),
        ("google:4745", "Tablets", "Tablettes", "أجهزة لوحية", "Tablet"),
        ("google:264", "Mobile Phone Accessories", "Accessoires téléphone", "ملحقات الهواتف", "Headphones"),
        ("google:264", "Cases & Covers", "Coques et étuis", "أغطية وحافظات", ""),
        ("google:264", "Chargers & Cables", "Chargeurs et câbles", "شواحن وكوابل", "Cable"),
        ("google:264", "Screen Protectors", "Protecteurs d'écran", "واقيات الشاشة", "Shield"),
        ("google:264", "Power Banks", "Batteries externes", "بطاريات متنقلة", "BatteryCharging"),
        ("google:298", "Smart Watches", "Montres connectées", "ساعات ذكية", "Watch"),
        ("google:264", "Spare Parts & Repair", "Pièces et réparation", "قطع غيار وإصلاح", "Wrench"),
    ]),
    ("computers", "Computers & Office Tech", "Ordinateurs et bureautique", "حواسيب وتجهيزات مكتبية", "Laptop", "google:278", [
        ("google:328", "Laptops", "Ordinateurs portables", "حواسيب محمولة", ""),
        ("google:325", "Desktop Computers", "Ordinateurs de bureau", "حواسيب مكتبية", "Computer"),
        ("google:325", "Gaming PCs", "PC gaming", "حواسيب للألعاب", "Gamepad2"),
        ("google:305", "Computer Monitors", "Écrans", "شاشات", "Monitor"),
        ("google:328", "Computer Accessories", "Accessoires informatiques", "ملحقات الحاسوب", "Keyboard"),
        ("google:1801", "PC Components", "Composants PC", "مكونات الحاسوب", "CircuitBoard"),
        ("google:345", "Printers & Scanners", "Imprimantes et scanners", "طابعات وماسحات", "Printer"),
        ("google:342", "Networking", "Réseau", "شبكات", "Router"),
        ("google:331", "Computer Servers", "Serveurs", "خوادم", "Server"),
        ("google:298", "Storage & External Drives", "Stockage externe", "تخزين وأقراص خارجية", "HardDrive"),
        ("google:313", "Software", "Logiciels", "برمجيات", ""),
    ]),
    ("electronics", "Consumer Electronics", "Électronique grand public", "إلكترونيات", "Tv", "google:222", [
        ("google:404", "Televisions", "Téléviseurs", "أجهزة تلفاز", ""),
        ("google:223", "Audio & Speakers", "Audio et enceintes", "صوتيات ومكبرات", "Speaker"),
        ("google:223", "Headphones & Earbuds", "Casques et écouteurs", "سماعات وأذنيات", "Headphones"),
        ("google:142", "Cameras", "Appareils photo", "كاميرات", "Camera"),
        ("google:149", "Camera Lenses", "Objectifs", "عدسات", ""),
        ("google:142", "Drones", "Drones", "طائرات مسيّرة", ""),
        ("google:396", "Projectors", "Projecteurs", "أجهزة عرض", "Projector"),
        ("google:387", "Video Players & Recorders", "Lecteurs vidéo", "مشغلات فيديو", "Disc"),
        ("google:339", "GPS Navigation", "GPS", "أجهزة تحديد المواقع", "MapPin"),
        ("google:222", "Smart Home", "Maison connectée", "منزل ذكي", "HousePlug"),
        ("google:2082", "Batteries & Chargers", "Batteries et chargeurs", "بطاريات وشواحن", "BatteryCharging"),
    ]),
    ("video-games", "Video Games & Consoles", "Jeux vidéo et consoles", "ألعاب الفيديو والمنصات", "Gamepad2", "google:1294", [
        ("google:1294", "Video Game Consoles", "Consoles", "أجهزة ألعاب", ""),
        ("google:1279", "Video Games", "Jeux vidéo", "ألعاب فيديو", ""),
        ("google:1270", "Console Accessories", "Accessoires console", "ملحقات الأجهزة", ""),
        ("google:1270", "Controllers", "Manettes", "أذرع تحكم", ""),
        ("google:3356", "Arcade Machines", "Bornes d'arcade", "أجهزة أركيد", "Joystick"),
        ("google:1270", "Gaming Chairs & Seats", "Sièges gaming", "كراسي ومساند ألعاب", "Armchair"),
    ]),
    ("home-furniture", "Furniture", "Meubles", "أثاث", "Armchair", "google:436", [
        ("google:460", "Sofas & Couches", "Canapés", "أرائك", ""),
        ("google:6433", "Beds & Mattresses", "Lits et matelas", "أسرّة ومراتب", "BedDouble"),
        ("google:6392", "Tables", "Tables", "طاولات", "Table2"),
        ("google:443", "Chairs", "Chaises", "كراسي", "Armchair"),
        ("google:6356", "Cabinets & Storage", "Rangements", "خزائن وتخزين", "Archive"),
        ("google:464", "Shelving", "Étagères", "أرفف", "Library"),
        ("google:6362", "Office Furniture", "Mobilier de bureau", "أثاث مكتبي", "Briefcase"),
        ("google:4299", "Outdoor Furniture", "Mobilier d'extérieur", "أثاث خارجي", "Trees"),
        ("google:457", "TV Stands & Entertainment Centers", "Meubles TV", "طاولات تلفاز", "Tv"),
        ("google:6345", "Furniture Sets", "Ensembles de meubles", "أطقم أثاث", ""),
        ("google:4163", "Room Dividers", "Cloisons", "فواصل غرف", ""),
        ("google:595", "Mirrors", "Miroirs", "مرايا", ""),
    ]),
    ("home-appliances", "Household Appliances", "Électroménager", "أجهزة كهرومنزلية", "Refrigerator", "google:604", [
        ("google:686", "Refrigerators & Freezers", "Réfrigérateurs et congélateurs", "ثلاجات ومجمدات", ""),
        ("google:2706", "Washing Machines & Dryers", "Lave-linge et sèche-linge", "غسالات ونشافات", "WashingMachine"),
        ("google:683", "Ovens", "Fours", "أفران", "Microwave"),
        ("google:679", "Cooktops & Stoves", "Plaques et cuisinières", "مواقد وطباخات", "Flame"),
        ("google:753", "Microwaves", "Micro-ondes", "أفران ميكروويف", "Microwave"),
        ("google:680", "Dishwashers", "Lave-vaisselle", "غسالات أواني", ""),
        ("google:619", "Vacuum Cleaners", "Aspirateurs", "مكنسات كهربائية", ""),
        ("google:1626", "Air Conditioners & Heaters", "Climatiseurs et chauffages", "مكيفات وسخانات", "AirVent"),
        ("google:621", "Water Heaters", "Chauffe-eau", "سخانات ماء", "Droplets"),
        ("google:1626", "Fans", "Ventilateurs", "مراوح", "Fan"),
        ("google:604", "Small Appliances", "Petit électroménager", "أجهزة منزلية صغيرة", "Blend"),
    ]),
    ("kitchen-dining", "Kitchen & Dining", "Cuisine et arts de la table", "مطبخ وأدوات المائدة", "Utensils", "google:638", [
        ("google:6070", "Cookware & Bakeware", "Batteries de cuisine", "أواني الطهي والخبز", "CookingPot"),
        ("google:672", "Tableware", "Vaisselle", "أواني المائدة", "CupSoda"),
        ("google:668", "Kitchen Tools & Utensils", "Ustensiles de cuisine", "أدوات مطبخ", "Utensils"),
        ("google:730", "Kitchen Appliances", "Petit électroménager de cuisine", "أجهزة مطبخ صغيرة", "Blend"),
        ("google:2626", "Food Storage", "Conservation des aliments", "حفظ الأطعمة", "Container"),
        ("google:649", "Barware", "Accessoires de bar", "أدوات بار", "Wine"),
        ("google:8161", "Fitted Kitchens", "Cuisines équipées", "مطابخ مجهزة", "CookingPot"),
    ]),
    ("home-garden", "Home & Garden", "Maison et jardin", "منزل وحديقة", "Sprout", "google:536", [
        ("google:696", "Home Decor", "Décoration", "ديكور", "Lamp"),
        ("google:594", "Lighting", "Éclairage", "إضاءة", "Lightbulb"),
        ("google:598", "Rugs & Carpets", "Tapis", "سجاد وزرابي", "Square"),
        ("google:603", "Curtains & Blinds", "Rideaux et stores", "ستائر ومظلات", "PanelTop"),
        ("google:574", "Bathroom Accessories", "Accessoires de salle de bain", "تجهيزات حمام", "ShowerHead"),
        ("google:4171", "Bedding & Linens", "Linge de maison", "أغطية ومفروشات", "BedSingle"),
        ("google:2962", "Gardening", "Jardinage", "زراعة الحدائق", ""),
        ("google:3798", "Garden Power Tools", "Matériel de jardin", "أدوات حديقة آلية", "Shovel"),
        ("google:985", "Plants & Seeds", "Plantes et graines", "نباتات وبذور", "Flower2"),
        ("google:729", "Pools & Spas", "Piscines et spas", "مسابح وأحواض", "Waves"),
        ("google:630", "Cleaning Supplies", "Produits d'entretien", "مواد تنظيف", "SprayCan"),
        ("google:6792", "Fireplaces", "Cheminées", "مدافئ", "Flame"),
    ]),
    ("fashion", "Fashion & Clothing", "Mode et vêtements", "أزياء وملابس", "Shirt", "google:166", [
        ("google:1604", "Women's Clothing", "Vêtements femme", "ملابس نسائية", ""),
        ("google:1604", "Men's Clothing", "Vêtements homme", "ملابس رجالية", ""),
        ("google:182", "Kids & Baby Clothing", "Vêtements enfants", "ملابس أطفال", "Baby"),
        ("google:2271", "Dresses", "Robes", "فساتين", ""),
        ("google:212", "Shirts & Tops", "Chemises et hauts", "قمصان وأعلى", ""),
        ("google:204", "Pants & Jeans", "Pantalons et jeans", "بناطيل وجينز", ""),
        ("google:203", "Jackets & Coats", "Vestes et manteaux", "سترات ومعاطف", ""),
        ("google:5322", "Sportswear", "Vêtements de sport", "ملابس رياضية", "Dumbbell"),
        ("google:213", "Underwear & Socks", "Sous-vêtements et chaussettes", "ملابس داخلية وجوارب", ""),
        ("google:5388", "Traditional Clothing", "Vêtements traditionnels", "ملابس تقليدية", "Sparkles"),
        ("google:5441", "Wedding Dresses", "Robes de mariée", "فساتين زفاف", "Gem"),
        ("google:187", "Shoes", "Chaussures", "أحذية", "Footprints"),
        ("google:167", "Clothing Accessories", "Accessoires", "إكسسوارات", "Glasses"),
        ("google:188", "Jewelry", "Bijoux", "مجوهرات", "Gem"),
        ("google:201", "Watches", "Montres", "ساعات", "Watch"),
        ("google:6551", "Bags & Wallets", "Sacs et portefeuilles", "حقائب ومحافظ", "ShoppingBag"),
        ("google:167", "Sunglasses", "Lunettes de soleil", "نظارات شمسية", "Glasses"),
    ]),
    ("beauty-care", "Beauty & Personal Care", "Beauté et soins personnels", "تجميل وعناية شخصية", "Sparkles", "google:469", [
        ("google:473", "Makeup & Cosmetics", "Maquillage", "مكياج ومستحضرات تجميل", ""),
        ("google:473", "Skincare", "Soins de la peau", "العناية بالبشرة", "Droplet"),
        ("google:486", "Hair Care", "Soins des cheveux", "العناية بالشعر", "Scissors"),
        ("google:2915", "Perfumes & Fragrances", "Parfums", "عطور", "SprayCan"),
        ("google:528", "Shaving & Grooming", "Rasage et soins", "حلاقة وعناية", ""),
        ("google:526", "Oral Care", "Hygiène bucco-dentaire", "العناية بالفم والأسنان", ""),
        ("google:2915", "Nail Care", "Manucure", "العناية بالأظافر", "Hand"),
        ("google:2915", "Beauty Tools & Devices", "Appareils de beauté", "أجهزة وأدوات تجميل", "Heater"),
        ("google:485", "Feminine Care", "Hygiène féminine", "عناية نسائية", ""),
    ]),
    ("health", "Health & Wellness", "Santé et bien-être", "صحة وعافية", "HeartPulse", "google:491", [
        ("google:508", "First Aid", "Premiers secours", "إسعافات أولية", "Cross"),
        ("google:508", "Medical Supplies", "Matériel médical", "مستلزمات طبية", "Stethoscope"),
        ("google:517", "Mobility Aids", "Aides à la mobilité", "أجهزة مساعدة على الحركة", "Accessibility"),
        ("google:494", "Health Monitors", "Appareils de mesure santé", "أجهزة قياس صحية", "Activity"),
        ("google:1380", "Vision Care", "Optique", "العناية بالبصر", "Glasses"),
        ("google:2890", "Vitamins & Nutrition", "Vitamines et nutrition", "فيتامينات وتغذية", "Pill"),
        ("google:5663", "Massage & Relaxation", "Massage et détente", "مساج واسترخاء", "HandHelping"),
    ]),
    ("baby-kids", "Baby & Kids", "Bébé et enfants", "أطفال ومستلزماتهم", "Baby", "google:537", [
        ("google:182", "Baby Clothing", "Vêtements bébé", "ملابس رضع", "Shirt"),
        ("google:548", "Diapering", "Couches et changes", "حفاضات وتغيير", ""),
        ("google:561", "Nursing & Feeding", "Allaitement et repas", "رضاعة وتغذية", "Milk"),
        ("google:2764", "Strollers & Car Seats", "Poussettes et sièges auto", "عربات أطفال ومقاعد سيارة", "Baby"),
        ("google:2847", "Baby Toys", "Jouets bébé", "ألعاب أطفال", "Puzzle"),
        ("google:554", "Nursery Furniture", "Mobilier de puériculture", "أثاث غرف الأطفال", "BedDouble"),
        ("google:540", "Baby Safety", "Sécurité bébé", "سلامة الطفل", "ShieldCheck"),
        ("google:4678", "Baby Bathing", "Bain bébé", "حمام الرضيع", "Bath"),
        ("google:6952", "Potty Training", "Apprentissage de la propreté", "تدريب على الحمام", ""),
    ]),
    ("sports", "Sports & Fitness", "Sport et fitness", "رياضة ولياقة", "Dumbbell", "google:988", [
        ("google:990", "Fitness Equipment", "Équipement de fitness", "أجهزة لياقة", ""),
        ("google:1025", "Bicycles & Cycling", "Vélos et cyclisme", "دراجات وهوائيات", "Bike"),
        ("google:1111", "Football", "Football", "كرة القدم", "CircleDot"),
        ("google:499713", "Team Sports", "Sports collectifs", "رياضات جماعية", "Users"),
        ("google:1065", "Racket Sports", "Sports de raquette", "رياضات المضرب", ""),
        ("google:499719", "Boxing & Martial Arts", "Boxe et arts martiaux", "ملاكمة وفنون قتالية", "Swords"),
        ("google:1013", "Camping & Hiking", "Camping et randonnée", "تخييم وتنزه", "Tent"),
        ("google:3334", "Fishing", "Pêche", "صيد السمك", "Fish"),
        ("google:499824", "Hunting & Shooting", "Chasse et tir", "صيد وتصويب", "Crosshair"),
        ("google:499811", "Water Sports", "Sports nautiques", "رياضات مائية", "Waves"),
        ("google:499844", "Winter Sports", "Sports d'hiver", "رياضات شتوية", "Snowflake"),
        ("google:988", "Supplements & Nutrition", "Compléments sportifs", "مكملات غذائية رياضية", "Pill"),
    ]),
    ("hobbies-collectibles", "Hobbies & Collectibles", "Loisirs créatifs et collection", "هوايات ومقتنيات", "Palette", "google:5710", [
        ("google:16", "Arts & Crafts", "Loisirs créatifs", "فنون وأشغال يدوية", "Brush"),
        ("google:216", "Collectibles", "Objets de collection", "مقتنيات", "Sparkles"),
        ("google:216", "Antiques", "Antiquités", "تحف", "Landmark"),
        ("google:5999", "Models & Kits", "Maquettes", "مجسمات ونماذج", "Blocks"),
        ("google:54", "Musical Instruments", "Instruments de musique", "آلات موسيقية", "Guitar"),
        ("google:855", "Music Records", "Disques et vinyles", "أسطوانات وموسيقى", "Disc"),
        ("google:5709", "Party Supplies", "Articles de fête", "مستلزمات حفلات", "PartyPopper"),
        ("google:499969", "Event Tickets", "Billets d'événements", "تذاكر فعاليات", "Ticket"),
    ]),
    ("pets", "Pets & Animals", "Animaux", "حيوانات أليفة", "PawPrint", "google:1", [
        ("google:3237", "Live Animals", "Animaux vivants", "حيوانات حية", ""),
        ("google:5", "Dog Supplies", "Accessoires pour chiens", "مستلزمات الكلاب", "Dog"),
        ("google:4", "Cat Supplies", "Accessoires pour chats", "مستلزمات القطط", "Cat"),
        ("google:3", "Bird Supplies", "Accessoires pour oiseaux", "مستلزمات الطيور", "Bird"),
        ("google:6", "Fish & Aquariums", "Aquariophilie", "أسماك وأحواض", "Fish"),
        ("google:7", "Reptile & Amphibian Supplies", "Reptiles et amphibiens", "زواحف وبرمائيات", ""),
        ("google:5013", "Small Animal Supplies", "Petits animaux", "حيوانات صغيرة", ""),
        ("google:2", "Pet Food", "Alimentation animale", "أغذية حيوانات", "Bone"),
        ("google:6383", "Grooming & Care", "Toilettage et soins", "تنظيف وعناية", "Scissors"),
    ]),
    ("toys-games", "Toys & Games", "Jouets et jeux", "ألعاب وترفيه", "Puzzle", "google:1239", [
        ("google:1253", "Toys", "Jouets", "ألعاب أطفال", ""),
        ("google:1246", "Board Games", "Jeux de société", "ألعاب لوحية", "Dices"),
        ("google:1247", "Card Games", "Jeux de cartes", "ألعاب ورقية", ""),
        ("google:3867", "Puzzles", "Puzzles", "أحجيات", ""),
        ("google:1255", "Dolls, Playsets & Figures", "Poupées et figurines", "دمى ومجسمات", ""),
        ("google:1254", "Building Toys", "Jeux de construction", "ألعاب بناء", "Blocks"),
        ("google:1262", "Educational Toys", "Jouets éducatifs", "ألعاب تعليمية", "GraduationCap"),
        ("google:2546", "Remote Control Toys", "Jouets télécommandés", "ألعاب بالتحكم عن بعد", "Joystick"),
        ("google:1249", "Outdoor Play Equipment", "Équipements de plein air", "معدات لعب خارجية", "Trees"),
    ]),
    ("books", "Books & Media", "Livres et médias", "كتب ووسائط", "BookOpen", "google:783", [
        ("google:784", "Textbooks & School Books", "Manuels scolaires", "كتب مدرسية", "GraduationCap"),
        ("google:784", "Children's Books", "Livres pour enfants", "كتب أطفال", "Baby"),
        ("google:784", "Comics & Manga", "BD et mangas", "قصص مصورة ومانغا", ""),
        ("google:886", "Magazines & Newspapers", "Magazines et journaux", "مجلات وصحف", "Newspaper"),
        ("google:543541", "Audiobooks", "Livres audio", "كتب صوتية", "Headphones"),
        ("google:543542", "E-books", "E-books", "كتب إلكترونية", "Tablet"),
        ("google:887", "Sheet Music", "Partitions", "نوتات موسيقية", "Music"),
    ]),
    ("office-supplies", "Office & School Supplies", "Fournitures de bureau", "لوازم مكتبية ومدرسية", "NotebookPen", "google:922", [
        ("google:932", "General Office Supplies", "Fournitures de bureau générales", "لوازم مكتبية عامة", ""),
        ("google:932", "School Supplies", "Fournitures scolaires", "لوازم مدرسية", "GraduationCap"),
        ("google:950", "Office Equipment", "Équipement de bureau", "تجهيزات مكتبية", "Printer"),
        ("google:923", "Filing & Organization", "Classement et organisation", "تنظيم وأرشفة", "Archive"),
        ("google:2014", "Paper & Printing", "Papier et impression", "ورق وطباعة", "Files"),
        ("google:2636", "Shipping & Packaging", "Emballage et expédition", "تغليف وشحن", "Package"),
        ("google:964", "Presentation Supplies", "Fournitures de présentation", "لوازم عرض وتقديم", "Presentation"),
    ]),
    ("tools-diy", "Tools & DIY", "Outils et bricolage", "أدوات وورشة", "Hammer", "google:1167", [
        ("google:5587", "Power Tools", "Outillage électrique", "أدوات كهربائية", "Drill"),
        ("google:4919", "Hand Tools", "Outillage à main", "أدوات يدوية", ""),
        ("google:1217", "Drills", "Perceuses", "مثاقب", ""),
        ("google:1235", "Saws", "Scies", "مناشير", ""),
        ("google:1305", "Measuring Tools", "Outils de mesure", "أدوات قياس", "Ruler"),
        ("google:130", "Ladders & Scaffolding", "Échelles et échafaudages", "سلالم وسقالات", ""),
        ("google:1238", "Welding Equipment", "Soudage", "معدات لحام", "Flame"),
        ("google:1167", "Generators", "Groupes électrogènes", "مولدات كهربائية", "Zap"),
        ("google:2015", "Air Compressors", "Compresseurs", "ضواغط هواء", "Wind"),
    ]),
    ("construction-materials", "Building Materials", "Matériaux de construction", "مواد بناء", "HardHat", "google:115", [
        ("google:115", "Cement & Concrete", "Ciment et béton", "إسمنت وخرسانة", ""),
        ("google:115", "Bricks & Blocks", "Briques et parpaings", "آجر وطوب", "Blocks"),
        ("google:125", "Lumber & Wood", "Bois et panneaux", "خشب وألواح", "TreePine"),
        ("google:7136", "Tiles & Ceramics", "Carrelage et céramique", "بلاط وسيراميك", "LayoutGrid"),
        ("google:119", "Doors", "Portes", "أبواب", "DoorClosed"),
        ("google:124", "Windows", "Fenêtres", "نوافذ", "Blinds"),
        ("google:2826", "Flooring", "Revêtements de sol", "أرضيات", ""),
        ("google:123", "Roofing", "Toiture", "أسقف وتسقيف", "Home"),
        ("google:122", "Insulation", "Isolation", "عزل", "Layers"),
        ("google:133", "Plumbing", "Plomberie", "سباكة", "Droplets"),
        ("google:127", "Electrical Supplies", "Matériel électrique", "لوازم كهربائية", "Zap"),
        ("google:503739", "Paint & Finishes", "Peinture et finitions", "دهن وتشطيبات", "PaintRoller"),
        ("google:115", "Steel & Metal", "Acier et métaux", "حديد ومعادن", "Anvil"),
    ]),
    ("industrial-equipment", "Industrial Equipment & Machinery", "Équipement industriel", "معدات وآلات صناعية", "Factory", "google:1795", [
        ("google:1795", "Heavy Machinery", "Engins de chantier", "آليات ثقيلة", "Truck"),
        ("google:1470", "Manufacturing Equipment", "Équipement de fabrication", "معدات تصنيع", ""),
        ("google:6987", "Material Handling", "Manutention", "مناولة مواد", "Forklift"),
        ("google:5830", "Industrial Storage", "Stockage industriel", "تخزين صناعي", "Warehouse"),
        ("google:7261", "Automation & Control", "Automatisation", "أتمتة وتحكم", "Cpu"),
        ("google:2047", "Safety Gear", "Équipement de protection", "تجهيزات حماية", "HardHat"),
        ("google:1624", "Science & Laboratory", "Matériel de laboratoire", "مستلزمات مخبرية", "FlaskConical"),
        ("google:2187", "Mining & Quarrying", "Mines et carrières", "مناجم ومحاجر", "Pickaxe"),
        ("google:112", "Agricultural Machinery", "Matériel agricole", "آلات فلاحية", "Tractor"),
    ]),
    ("agriculture", "Agriculture & Farming", "Agriculture", "فلاحة وزراعة", "Wheat", "google:112", [
        ("google:6991", "Livestock & Breeding", "Élevage", "تربية المواشي", "Rabbit"),
        ("google:112", "Animal Feed", "Aliments du bétail", "أعلاف", ""),
        ("google:112", "Seeds & Seedlings", "Semences et plants", "بذور وشتلات", "Sprout"),
        ("google:112", "Fertilizers & Pesticides", "Engrais et pesticides", "أسمدة ومبيدات", "SprayCan"),
        ("google:3568", "Irrigation", "Irrigation", "سقي وري", "Droplets"),
        ("google:112", "Tractors", "Tracteurs", "جرارات", "Tractor"),
        ("google:112", "Beekeeping", "Apiculture", "تربية النحل", "Bug"),
        ("google:6991", "Poultry Equipment", "Équipement avicole", "تجهيزات دواجن", "Egg"),
    ]),
    ("transport-logistics", "Transport & Logistics", "Transport et logistique", "نقل ولوجستيك", "Truck", "schema:Service", [
        ("schema:MovingCompany", "Moving Services", "Déménagement", "نقل الأثاث", ""),
        ("schema:Service", "Freight & Cargo", "Fret et marchandises", "نقل البضائع", "Package"),
        ("schema:Service", "Vehicle Rental", "Location de véhicules", "كراء مركبات", "Car"),
        ("schema:Service", "Drivers & Chauffeurs", "Chauffeurs", "سائقون", "CarFront"),
        ("schema:Service", "Warehousing & Storage", "Entreposage", "تخزين ومستودعات", "Warehouse"),
        ("schema:Service", "Courier & Delivery", "Coursiers et livraison", "توصيل سريع", "Bike"),
    ]),
    ("services", "Professional Services", "Services professionnels", "خدمات مهنية", "Wrench", "schema:Service", [
        ("schema:Plumber", "Plumbing Services", "Plomberie", "خدمات السباكة", "Droplets"),
        ("schema:Electrician", "Electrical Services", "Électricité", "خدمات الكهرباء", "Zap"),
        ("schema:HousePainter", "Painting Services", "Peinture", "خدمات الدهن", "PaintRoller"),
        ("schema:GeneralContractor", "Construction & Renovation", "Construction et rénovation", "بناء وترميم", "HardHat"),
        ("schema:HVACBusiness", "Heating & Cooling Repair", "Froid et climatisation", "تبريد وتكييف", "AirVent"),
        ("schema:AutoRepair", "Car Repair", "Réparation auto", "إصلاح السيارات", "Car"),
        ("schema:Locksmith", "Locksmith", "Serrurerie", "أقفال ومفاتيح", "KeyRound"),
        ("schema:HomeAndConstructionBusiness", "Cleaning Services", "Nettoyage", "خدمات التنظيف", "SprayCan"),
        ("schema:ProfessionalService", "Photography", "Photographie", "تصوير", "Camera"),
        ("schema:ProfessionalService", "Marketing & Advertising", "Marketing et publicité", "تسويق وإعلان", "Megaphone"),
        ("schema:BeautySalon", "Beauty & Hair Salons", "Salons de beauté", "صالونات تجميل وحلاقة", "Scissors"),
        ("schema:ProfessionalService", "Tutoring", "Soutien scolaire", "دروس خصوصية", "GraduationCap"),
        ("schema:ProfessionalService", "Event Services", "Organisation d'événements", "تنظيم مناسبات", "PartyPopper"),
    ]),
    ("jobs", "Jobs & Employment", "Emploi", "وظائف", "Briefcase", "schema:JobPosting", [
        ("schema:JobPosting", "Sales & Retail Jobs", "Commerce et vente", "بيع وتجارة", "Store"),
        ("schema:JobPosting", "IT & Technology Jobs", "Informatique", "إعلام آلي وتقنية", "Cpu"),
        ("schema:JobPosting", "Construction Jobs", "Bâtiment", "بناء وأشغال", "HardHat"),
        ("schema:JobPosting", "Hospitality & Catering Jobs", "Hôtellerie et restauration", "فندقة ومطاعم", "ChefHat"),
        ("schema:JobPosting", "Transport & Driving Jobs", "Transport et conduite", "نقل وسياقة", "Truck"),
        ("schema:JobPosting", "Health Jobs", "Santé", "صحة", "Stethoscope"),
        ("schema:JobPosting", "Education Jobs", "Enseignement", "تعليم", "GraduationCap"),
        ("schema:JobPosting", "Industry Jobs", "Industrie", "صناعة", "Factory"),
        ("schema:JobPosting", "Administrative Jobs", "Administration", "إدارة وسكرتارية", "ClipboardList"),
        ("schema:JobPosting", "Security Jobs", "Sécurité", "أمن وحراسة", "ShieldCheck"),
        ("schema:JobPosting", "Agriculture Jobs", "Agriculture", "فلاحة", "Wheat"),
        ("schema:JobPosting", "Freelance & Remote", "Freelance et télétravail", "عمل حر وعن بعد", "Laptop"),
    ]),
    ("education", "Education & Training", "Formation", "تعليم وتكوين", "GraduationCap", "schema:Course", [
        ("schema:LanguageSchool", "Language Courses", "Cours de langues", "دورات لغات", "Languages"),
        ("schema:Course", "Professional Training", "Formation professionnelle", "تكوين مهني", "Briefcase"),
        ("schema:Course", "Exam Preparation", "Préparation aux examens", "تحضير الامتحانات", "GraduationCap"),
        ("schema:CourseInstance", "Online Courses", "Cours en ligne", "دورات عبر الإنترنت", "Laptop"),
        ("schema:DrivingSchool", "Driving Schools", "Auto-écoles", "مدارس تعليم السياقة", "Car"),
        ("schema:Course", "Music & Arts Classes", "Cours de musique et d'arts", "دروس موسيقى وفنون", "Guitar"),
        ("schema:Course", "School Tutoring", "Soutien scolaire", "دعم مدرسي", "BookOpen"),
    ]),
    ("food-beverages", "Food & Beverages", "Alimentation et boissons", "مأكولات ومشروبات", "ShoppingBasket", "google:412", [
        ("google:412", "Beverages", "Boissons", "مشروبات", "GlassWater"),
        ("google:412", "Pantry & Groceries", "Épicerie", "مواد غذائية", "Package"),
        ("google:412", "Bakery & Pastry", "Boulangerie et pâtisserie", "مخبزة وحلويات", "Croissant"),
        ("google:412", "Meat & Poultry", "Viandes et volailles", "لحوم ودواجن", "Drumstick"),
        ("google:412", "Dairy & Eggs", "Produits laitiers et œufs", "ألبان وبيض", "Egg"),
        ("google:412", "Fruits & Vegetables", "Fruits et légumes", "فواكه وخضروات", "Apple"),
        ("google:412", "Sweets & Snacks", "Confiseries et snacks", "حلويات ومقرمشات", "Candy"),
        ("google:412", "Organic & Local Products", "Produits bio et locaux", "منتجات طبيعية ومحلية", "Leaf"),
    ]),
]

STOPWORDS = {"and", "or", "of", "the", "a", "an", "to", "for", "with", "&"}


def slugify(text: str) -> str:
    text = text.lower().replace("&", " and ")
    text = re.sub(r"['’]", "", text)
    text = re.sub(r"[^a-z0-9]+", "-", text)
    return re.sub(r"-{2,}", "-", text).strip("-")


def google_name(node_id: int) -> str:
    return GOOGLE[node_id][-1]


def match_kind(ref: str, en: str) -> str:
    """How close our label is to the referenced standard node."""
    if ref.startswith("google:"):
        return "exact" if google_name(int(ref.split(":")[1])).lower() == en.lower() else "nearest"
    return "equivalent"


def make_id(slug: str) -> str:
    return str(uuid.uuid5(NAMESPACE, "mega-taxonomy:" + slug))


def build() -> dict:
    used: dict[str, int] = {}
    parents: list[dict] = []
    flat: list[dict] = []
    order = 0

    for l1_slug, en, fr, ar, icon, ref, subs in L1:
        order += 1
        node = {
            "id": make_id(l1_slug),
            "parent_id": None,
            "slug": l1_slug,
            "name": en,
            "name_ar": ar,
            "name_fr": fr,
            "icon": icon,
            "source_ref": ref,
            "source_match": match_kind(ref, en),
            "level": 1,
            "sort_order": order,
        }
        used[l1_slug] = used.get(l1_slug, 0) + 1
        children = []
        for ref2, en2, fr2, ar2, icon2 in subs:
            base = slugify(en2)
            if used.get(base, 0) or base == l1_slug:
                base = f"{l1_slug}-{base}"
            used[base] = used.get(base, 0) + 1
            order += 1
            child = {
                "id": make_id(base),
                "parent_id": node["id"],
                "slug": base,
                "name": en2,
                "name_ar": ar2,
                "name_fr": fr2,
                "icon": icon2 or icon,
                "source_ref": ref2,
                "source_match": match_kind(ref2, en2),
                "level": 2,
                "sort_order": order,
            }
            children.append(child)
            flat.append(child)
        entry = dict(node)
        entry["children"] = children
        parents.append(entry)
        flat.insert(len(flat) - len(children), node)

    flat.sort(key=lambda c: c["sort_order"])
    counts = {
        "level1": len(parents),
        "level2": sum(len(p["children"]) for p in parents),
        "total": len(flat),
    }
    return {"parents": parents, "flat": flat, "counts": counts}


def main() -> None:
    tree = build()
    parents, flat, counts = tree["parents"], tree["flat"], tree["counts"]
    now = datetime.now(timezone.utc).strftime("%Y-%m-%d")

    normalized = {
        "schema_version": "1.0.0",
        "generated_at": now,
        "depth": 2,
        "locale_fields": ["name", "name_ar", "name_fr"],
        "id_strategy": "UUIDv5 (namespace mega-taxonomy, key = slug) — stable across rebuilds",
        "sources": {
            "product_taxonomy": {
                "name": "Google Product Taxonomy",
                "version": "2021-09-21",
                "url": "https://www.google.com/basepages/producttype/taxonomy-with-ids.en-US.txt",
                "license": "CC BY 4.0 (Google), free to use with attribution",
            },
            "structured_data": {
                "name": "Schema.org",
                "version": "current",
                "url": "https://schema.org",
                "license": "CC BY-SA 3.0",
            },
        },
        "counts": counts,
        "categories": parents,
    }

    fields = ["id", "parent_id", "slug", "name", "name_ar", "name_fr", "icon", "source_ref", "source_match", "sort_order"]
    seed = [{k: row[k] for k in fields} for row in flat]

    (ROOT / "normalized").mkdir(parents=True, exist_ok=True)
    (ROOT / "import-ready").mkdir(parents=True, exist_ok=True)
    (ROOT / "reports").mkdir(parents=True, exist_ok=True)

    (ROOT / "normalized" / "categories.json").write_text(
        json.dumps(normalized, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (ROOT / "import-ready" / "categories_seed.json").write_text(
        json.dumps(seed, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")

    # ── validation ──
    ids = {row["id"] for row in flat}
    slugs = [row["slug"] for row in flat]
    assert len(ids) == len(flat), "duplicate id"
    assert len(set(slugs)) == len(slugs), "duplicate slug"
    for row in flat:
        assert row["parent_id"] is None or row["parent_id"] in ids, row
        assert all(str(row[k]).strip() for k in ("name", "name_ar", "name_fr", "slug", "icon", "source_ref")), row
        assert row["level"] in (1, 2)
    for p in parents:
        for c in p["children"]:
            assert c["parent_id"] == p["id"]
    google_ids = {int(r.split(":")[1]) for r in (row["source_ref"] for row in flat) if r.startswith("google:")}
    missing = [i for i in google_ids if i not in GOOGLE]
    assert not missing, f"unknown google ids: {missing}"

    print(json.dumps({
        "level1": counts["level1"],
        "level2": counts["level2"],
        "total": counts["total"],
        "google_refs": len(google_ids),
        "exact": sum(1 for r in flat if r["source_match"] == "exact"),
        "nearest": sum(1 for r in flat if r["source_match"] == "nearest"),
        "equivalent": sum(1 for r in flat if r["source_match"] == "equivalent"),
    }, indent=2))


if __name__ == "__main__":
    main()
