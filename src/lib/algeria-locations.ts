export interface Wilaya {
  code: string;
  name: string;
  nameAr: string;
  communes: ReadonlyArray<string>;
}

// All 69 Algerian wilayas (01–58 plus the 11 wilayas added in 2025: 59–69)
// Communes come from the official wilaya/commune table (1,541 communes).
export const ALGERIA_WILAYAS: ReadonlyArray<Wilaya> = [
  {
    code: "01",
    name: "Adrar",
    nameAr: "أدرار",
    communes: [
      "Timekten", "Tit", "Akabli", "Aoulef", "Bouda", "Ouled Ahmed Timmi",
      "Adrar", "Fenoughil", "Tamest", "Tamantit", "In Zghmir", "Zaouiet Kounta",
      "Reggane", "Sali", "Sebaa", "Tsabit",
    ],
  },
  {
    code: "02",
    name: "Chlef",
    nameAr: "الشلف",
    communes: [
      "Talassa", "Tadjena", "Abou El Hassane", "Zeboudja", "Bouzeghaia", "Benairia",
      "El Hadjadj", "Ouled Ben Abdelkader", "Ain Merane", "Herenfa", "Breira", "Beni Haoua",
      "Oued Goussine", "Ouled Abbes", "Oued Fodda", "Beni Rached", "El Marsa", "Moussadek",
      "Chlef", "Oum Drou", "Sendjas", "Sidi Abderrahmane", "Sidi Akkacha", "Tenes",
      "Beni  Bouattab", "El Karimia", "Harchoun", "Taougrit", "Dahra", "Chettia",
      "Ouled Fares", "Labiod Medjadja", "Boukadir", "Oued Sly", "Sobha",
    ],
  },
  {
    code: "03",
    name: "Laghouat",
    nameAr: "الأغواط",
    communes: [
      "Tadjemout", "Tadjrouna", "Ain Madhi", "El Haouita", "Kheneg", "Laghouat",
      "Ksar El Hirane", "Benacer Benchohra", "El Assafia", "Sidi Makhlouf", "Hassi Delaa", "Hassi R’Mel",
    ],
  },
  {
    code: "04",
    name: "Oum El Bouaghi",
    nameAr: "أم البواقي",
    communes: [
      "Fkirina", "Oued Nini", "El Fedjoudj Boughrara Sa", "Ain Fekroun", "Rahia", "Meskiana",
      "El Belala", "Behir Chergui", "Ksar Sbahi", "Souk Naamane", "Ouled Zouai", "Bir Chouhada",
      "Oum El Bouaghi", "Ain Zitoun", "Ain Babouche", "Ain Diss", "Ain Beida", "Berriche",
      "Zorg", "Ain M'lila", "Ouled Gacem", "Ouled Hamla", "El Amiria", "Sigus",
      "Dhalaa", "El Djazia", "Ain Kercha", "El Harmilia", "Hanchir Toumghani",
    ],
  },
  {
    code: "05",
    name: "Batna",
    nameAr: "باتنة",
    communes: [
      "Maafa", "Ain Touta", "Beni Fedhala El Hakania", "Ouled Aouf", "Gosbat", "Talkhamt",
      "Ras El Aioun", "Rahbat", "Ouled Sellem", "Guigba", "Timgad", "Ouled Fadel",
      "Taxlent", "Ouled Si Slimane", "Lemsane", "Teniet El Abed", "Chir", "Oued Taga",
      "Batna", "Fesdis", "Oued Chaaba", "Hidoussa", "Ksar Belezma", "Merouana",
      "Oued El Ma", "Lazrou", "Seriana", "Zana El Beida", "Menaa", "Tigherghar",
      "Ain Yagout", "Boumia", "Djerma", "Elmadher", "Ouyoun El Assafir", "Tazoult",
      "Boumagueur", "N’Gaous", "Sefiane", "Arris", "Tighanimine", "Ain Djasser",
      "El Hassi", "Foum Toub", "Ichmoul", "Inoughissene", "Bouzina", "Larbaa",
      "Boulhilat", "Chemora", "Ghassira", "Kimmel", "T’Kout",
    ],
  },
  {
    code: "06",
    name: "Béjaïa",
    nameAr: "بجاية",
    communes: [
      "Sidi Ayad", "Leflaye", "Sidi-Aich", "Tifra", "Tinebdar", "Barbacha",
      "Kendira", "El Kseur", "Fenaia Il Maten", "Toudja", "Dra El Caid", "Kherrata",
      "Bejaia", "Oued Ghir", "Benimaouche", "Beni Djellil", "Feraoun", "Smaoun",
      "Amizour", "Timezrit", "Melbou", "Souk El Tenine", "Tamridjet", "Boukhelifa",
      "Tala Hamza", "Tichy", "Ait R'zine", "Ighil-Ali", "Ait-Smail", "Darguina",
      "Taskriout", "Aokas", "Tizi-N'berber", "Adekar", "Beni K'sila", "Taourit Ighil",
      "Akbou", "Chellata", "Ighram", "Tamokra", "Amalou", "Bouhamza",
      "M'cisna", "Seddouk", "Beni-Mallikeche", "Boudjellil", "Tazmalt", "Akfadou",
      "Chemini", "Souk Oufella", "Tibane", "Ouzellaguen",
    ],
  },
  {
    code: "07",
    name: "Biskra",
    nameAr: "بسكرة",
    communes: [
      "El Feidh", "Khangat Sidi Nadji", "Zeribet El Oued", "Meziraa", "Lichana", "Bouchagroun",
      "Bordj Ben Azzouz", "Tolga", "Mekhadma", "M’Lili", "Ourlal", "Oumache",
      "Lioua", "Biskra", "El Hadjeb", "Foughala", "El Ghrous", "Ain Naga",
      "Chetma", "El Haouch", "Sidi Okba", "M’Chouneche",
    ],
  },
  {
    code: "08",
    name: "Béchar",
    nameAr: "بشار",
    communes: [
      "Bechar", "Boukais", "Lahmar", "Mogheul", "Meridja", "Kenadsa",
      "Taghit", "Abadla", "Erg-Ferradj", "Machraa-Houari-Boumediene", "Beni-Ounif", "Tabelbala",
    ],
  },
  {
    code: "09",
    name: "Blida",
    nameAr: "البليدة",
    communes: [
      "Beni Mered", "Ouled Yaich", "Chrea", "Ouled Slama", "Hammam Elouane", "Bougara",
      "Mouzaia", "Chiffa", "Ain Romana", "Souhane", "Larbaa", "Soumaa",
      "Guerrouaou", "Boufarik", "Meftah", "Djebabra", "Oued  Djer", "El-Affroun",
      "Oued El Alleug", "Benkhelil", "Beni-Tamou", "Chebli", "Bouinan", "Bouarfa",
      "Blida",
    ],
  },
  {
    code: "10",
    name: "Bouira",
    nameAr: "البويرة",
    communes: [
      "Ain Laloui", "Ain El Hadjar", "Ain-Bessem", "Hadjera Zerga", "Mezdour", "Taguedite",
      "Bordj Okhriss", "Ridane", "Maamora", "El-Hakimia", "Dirah", "Dechmia",
      "Sour El Ghozlane", "Ahl El Ksar", "Bechloul", "El Adjiba", "El Asnam", "Ouled Rached",
      "Ath Mansour", "Saharidj", "M Chedallah", "Hanif", "Chorfa", "Aghbalou",
      "Raouraoua", "El Khabouzia", "Bir Ghbalou", "Bouira", "Ain Turk", "Ait Laaziz",
      "El-Mokrani", "Souk El Khemis", "Aomar", "Djebahia", "Kadiria", "El Hachimia",
      "Oued El Berdi", "Haizer", "Taghzout", "Bouderbala", "Boukram", "Guerrouma",
      "Lakhdaria", "Maala", "Z'barbar (El Isseri )",
    ],
  },
  {
    code: "11",
    name: "Tamanrasset",
    nameAr: "تمنراست",
    communes: [
      "Tazrouk", "Idles", "Abelsa", "Tamanrasset", "Ain Amguel",
    ],
  },
  {
    code: "12",
    name: "Tébessa",
    nameAr: "تبسة",
    communes: [
      "Lahouidjbet", "El Ma Labiod", "El Aouinet", "Boukhadra", "Bir Mokkadem", "Gourrigueur",
      "Hammamet", "Bir Dheheb", "Morsott", "Safsaf El Ouesra", "Oum Ali", "Bekkaria",
      "Boulhaf Dyr", "El Kouif", "Ouenza", "El Meridj", "Ain Zerga", "Stah Guentis",
      "El Ogla", "El Mezeraa", "Bedjene", "Thlidjene", "Cheria", "Tebessa",
    ],
  },
  {
    code: "13",
    name: "Tlemcen",
    nameAr: "تلمسان",
    communes: [
      "Bab El Assa", "Souk Thlata", "Souani", "Tirni Beni Hediel", "Mansourah", "Beni Mester",
      "Ain Ghoraba", "Chetouane", "Amieur", "Ain Fezza", "Honaine", "Beni Khellad",
      "Nedroma", "Djebala", "Msirda Fouaga", "Marsa Ben M’Hidi", "Sidi Medjahed", "Beni Boussaid",
      "Sebdou", "Bouhlou", "Sabra", "Maghnia", "Hammam Boughrara", "Zenata",
      "Ouled Riyah", "Hennaya", "Sidi Abdelli", "Bensekrane", "Fellaoucene", "Ain Kebira",
      "Ain Fetah", "Tlemcen", "Ain Nehala", "Ain Tallout", "Ain Youcef", "Beni Ouarsous",
      "El Fehoul", "Remchi", "Sebaa Chioukh", "Dar Yaghmouracene", "Ghazaouet", "Souahlia",
      "Tianet", "Beni Semiel", "Oued Lakhdar", "Ouled Mimoun", "Beni Bahdel", "Beni Snous",
      "Azails",
    ],
  },
  {
    code: "14",
    name: "Tiaret",
    nameAr: "تيارت",
    communes: [
      "Mahdia", "Ain Dzarit", "Sebaine", "Nadorah", "Faidja", "Sidi Abdelghani",
      "Sougueur", "Tousnina", "Meghila", "Sebt", "Sidi Hosni", "Ain El Hadid",
      "Frenda", "Takhemaret", "Ain Kermes", "Djebilet Rosfa", "Madna", "Medrissa",
      "Sidi Abderrahmane", "Guertoufa", "Rahouia", "Oued Lili", "Sidi Ali Mellal", "Tidda",
      "Djileli Ben Amar", "Mechraa Sfa", "Tagdemt", "Tiaret", "Medroussa", "Mellakou",
      "Sidi Bakhti", "Ain Deheb", "Chehaima", "Naima", "Ain Bouchekif", "Dahmouni",
    ],
  },
  {
    code: "15",
    name: "Tizi Ouzou",
    nameAr: "تيزي وزو",
    communes: [
      "Mizrana", "Iflissen", "Tigzirt", "Idjeur", "Beni-Zikki", "Illoula Oumalou",
      "Bouzeguene", "Beni-Douala", "Beni-Aissi", "Ait-Mahmoud", "Beni Zmenzer", "Agouni-Gueghrane",
      "Ait Bouaddou", "Ouadhias", "Tizi N'tleta", "Aghribs", "Ait-Chafaa", "Akerrou",
      "Azeffoun", "Assi-Youcef", "Boghni", "Bounouh", "Mechtras", "Draa-Ben-Khedda",
      "Sidi Namane", "Tadmait", "Tirmitine", "Ait Boumahdi", "Ait-Toudert", "Ouacif",
      "Ait Khellili", "Mekla", "Souama", "Beni-Yenni", "Iboudrarene", "Yatafene",
      "Tizi-Ouzou", "Abi-Youcef", "Ain-El-Hammam", "Ait-Yahia", "Akbil", "Boudjima",
      "Makouda", "Ain-Zaouia", "Ait Yahia Moussa", "Draa-El-Mizan", "Frikat", "M'kira",
      "Tizi-Gheniff", "Illilten", "Imsouhal", "Iferhounene", "Azazga", "Freha",
      "Ifigha", "Yakourene", "Zekri", "Ait Aggouacha", "Irdjen", "Larbaa Nath Irathen",
      "Ait-Oumalou", "Tizi-Rached", "Ait-Aissa-Mimoun", "Ouaguenoun", "Timizart", "Maatkas",
      "Souk-El-Tenine",
    ],
  },
  {
    code: "16",
    name: "Algiers",
    nameAr: "الجزائر",
    communes: [
      "Hussein Dey", "Kouba", "Mohamed Belouzdad", "El Magharia", "Les Eucalyptus", "Sidi Moussa",
      "Baraki", "Ain Taya", "Bab Ezzouar", "Bordj El Kiffan", "Dar El Beida", "Mohammadia",
      "Bordj El Bahri", "El Marsa", "Bir Touta", "Ouled Chebel", "Tessala El Merdja", "Herraoua",
      "Reghaia", "Rouiba", "Maalma", "Rahmania", "Souidania", "Staoueli",
      "Zeralda", "Baba Hassen", "Douira", "Draria", "El Achour", "Khraissia",
      "Ain Benian", "Cheraga", "Dely Ibrahim", "Ouled Fayet", "Hammamet", "Alger Centre",
      "El Madania", "El Mouradia", "Sidi M'hamed", "Sehaoula", "Bir Mourad Rais", "Birkhadem",
      "Djasr Kasentina", "Hydra", "Bologhine Ibnou Ziri", "Casbah", "Oued Koriche", "Rais Hamidou",
      "Bab El Oued", "Ben Aknoun", "Beni Messous", "Bouzareah", "El Biar", "Bachedjerah",
      "Bourouba", "El Harrach", "Oued Smar",
    ],
  },
  {
    code: "17",
    name: "Djelfa",
    nameAr: "الجلفة",
    communes: [
      "Hassi El Euch", "Zaafrane", "Ain Maabed", "Hassi Bahbah", "Ain El Ibel", "Tadmit",
      "Zaccar", "Moudjbara", "El Gueddid", "Charef", "Ben Yaagoub", "Sidi Baizid",
      "M’Liliha", "Dar Chioukh", "Douis", "El Idrissia", "Ain Chouhada", "Djelfa",
    ],
  },
  {
    code: "18",
    name: "Jijel",
    nameAr: "جيجل",
    communes: [
      "Jijel", "El Aouana", "Selma Benziada", "Erraguene Souissi", "Ziama Mansouriah", "Boussif Ouled Askeur",
      "Chahna", "Emir Abdelkader", "Oudjana", "Taher", "Chekfa", "El Kennar Nouchfi",
      "Sidi Abdelaziz", "Bordj T'har", "El Milia", "Ouled Yahia Khadrouch", "Ouled Rabah", "Sidi Marouf",
      "Ghebala", "Settara", "Bouraoui Belhadef", "El Ancer", "Khiri Oued Adjoul", "Djemaa Beni Habibi",
      "Djimla", "Boudria Beniyadjis", "Kaous", "Texenna",
    ],
  },
  {
    code: "19",
    name: "Sétif",
    nameAr: "سطيف",
    communes: [
      "Rosfa", "Boutaleb", "Hamma", "Ouled Tebben", "Salah Bey", "Oued El Bared",
      "Tizi N'bechar", "Amoucha", "Mezloug", "El Ouricia", "Ain Abessa", "Ain Arnat",
      "Guellal", "Kasr El Abtal", "Ouled Si Ahmed", "Ain Oulmene", "Ait Naoual Mezada", "Ait-Tizi",
      "Bouandas", "Bousselam", "Hamam Soukhna", "Taya", "Tella", "Ain Azel",
      "Ain Lahdjar", "Beidha Bordj", "Bir Haddada", "Guenzet", "Harbil", "Ain-Roua",
      "Beni Oussine", "Bougaa", "Draa-Kebila", "Hammam Guergour", "Setif", "Ain El Kebira",
      "Dehamcha", "Ouled Addouane", "Ain-Sebt", "Beni-Aziz", "Maaouia", "Bellaa",
      "Bir-El-Arch", "El-Ouldja", "Tachouda", "Tala-Ifacene", "Maouaklane", "Serdj-El-Ghoul",
      "Babor", "Guidjel", "Ouled Sabor", "Bazer-Sakra", "El Eulma", "Guelta Zerka",
      "Beni Fouda", "Djemila", "Ain-Legradj", "Beni Chebana", "Beni Ourtilane", "Beni-Mouhli",
    ],
  },
  {
    code: "20",
    name: "Saïda",
    nameAr: "سعيدة",
    communes: [
      "Saida", "Tircine", "Ouled Brahim", "Ain Soltane", "Maamora", "El Hassasna",
      "Ain Sekhouna", "Sidi Boubekeur", "Ouled Khaled", "Hounet", "Sidi Amar", "Youb",
      "Doui Thabet", "Sidi Ahmed", "Moulay Larbi", "Ain El Hadjar",
    ],
  },
  {
    code: "21",
    name: "Skikda",
    nameAr: "سكيكدة",
    communes: [
      "Ain Bouziane", "Beni Oulbane", "Sidi Mezghiche", "Salah Bouchaour", "Zerdezas", "Ouled Habbaba",
      "Emjez Edchich", "El Arrouch", "El Hadaiek", "Bouchetata", "Ain Zouit", "Beni Bechir",
      "Ramdane Djamel", "Bin El Ouiden", "Tamalous", "Kerkara", "Ain Kechra", "Ouldja Boulbalout",
      "Oum Toub", "El Ghedir", "Es Sebt", "Ain Charchar", "Azzaba", "Djendel Saadi Mohamed",
      "Zitouna", "Kanoua", "Ouled Attia", "Oued Zhour", "Khenag Maoune", "Collo",
      "Cheraia", "Beni Zid", "El Marsa", "Ben Azzouz", "Bekkouche Lakhdar", "Filfila",
      "Hammadi Krouma", "Skikda",
    ],
  },
  {
    code: "22",
    name: "Sidi Bel Abbès",
    nameAr: "سيدي بلعباس",
    communes: [
      "Sidi Ali Benyoub", "Tabia", "Boukhanefis", "Moulay Slissen", "El Hacaiba", "Ain Tindamine",
      "Tenira", "Oued Sefioun", "Hassi Dahou", "Benachiba Chelia", "Oued Taourira", "Merine",
      "Tefessour", "Taoudmout", "Sidi Yacoub", "Sidi Lahcene", "Sidi Khaled", "Amarnas",
      "Sidi Brahim", "Sidi Hamadouche", "Makedra", "Ain El Berd", "Hassi Zahana", "Chetouane Belaila",
      "Ben Badis", "Bedrabine El Mokrani", "Sfisef", "M'cid", "Boudjebaa El Bordj", "Ain- Adden",
      "Sidi Chaib", "Marhoum", "Bir El Hammam", "Redjem Demouche", "Ras El Ma", "Oued Sebaa",
      "Sidi Bel-Abbes", "Ain Thrid", "Sehala Thaoura", "Tessala", "Belarbi", "Mostefa  Ben Brahim",
      "Tilmouni", "Zerouala", "Dhaya", "Mezaourou", "Teghalimet", "Telagh",
      "Ain Kada", "Lamtar", "Sidi Ali Boussidi", "Sidi Dahou Zairs",
    ],
  },
  {
    code: "23",
    name: "Annaba",
    nameAr: "عنابة",
    communes: [
      "Annaba", "Seraidi", "Berrahal", "Oued El Aneb", "Treat", "El Hadjar",
      "Sidi Amar", "El Bouni", "Ain El Berda", "Cheurfa", "El Eulma", "Chetaibi",
    ],
  },
  {
    code: "24",
    name: "Guelma",
    nameAr: "قالمة",
    communes: [
      "Nechmaya", "Boumahra Ahmed", "Djeballah Khemissi", "Belkheir", "Beni Mezline", "Guelaat Bou Sbaa",
      "Bou Hamdane", "Hammam Debagh", "Roknia", "Dahouara", "Hammam N'bail", "Oued Cheham",
      "Guelma", "Bendjarah", "Ain Ben Beida", "Bouchegouf", "Medjez Sfa", "Oued Ferragha",
      "Bouati Mahmoud", "El Fedjoudj", "Heliopolis", "Medjez Amar", "Houari Boumedienne", "Ras El Agba",
      "Sellaoua Announa", "Bordj Sabath", "Oued Zenati", "Ain Regada", "Ain Larbi", "Ain Makhlouf",
      "Tamlouka", "Ain Sandel", "Bou Hachana", "Khezaras",
    ],
  },
  {
    code: "25",
    name: "Constantine",
    nameAr: "قسنطينة",
    communes: [
      "Didouche Mourad", "Hamma Bouziane", "Beni Hamidane", "Zighoud Youcef", "Ain Smara", "El Khroub",
      "Ouled Rahmoun", "Ain Abid", "Ben Badis", "Ibn Ziad", "Messaoud Boudjeriou", "Constantine",
    ],
  },
  {
    code: "26",
    name: "Médéa",
    nameAr: "المدية",
    communes: [
      "Souagui", "Djouab", "Sidi Zahar", "Sidi Ziane", "Al Azizia", "Meghraoua",
      "Mihoub", "Hannacha", "Ouamri", "Oued Harbil", "Beni Slimane", "Bouskene",
      "Sidi Errabie", "Bouaichoune", "Ouled Bouachra", "Si Mahdjoub", "Berrouaghia", "Ouled Deide",
      "Rebaia", "Medjebar", "Eddouair", "Zoubiria", "Seghouane", "Aissaouia",
      "El Hamdania", "Medea", "Tablat", "Draa Essamar", "Ouzera", "Tamezguida",
      "Benchicao", "El Omaria", "Baata", "Tizi Mahdi", "Sedraia", "Mezghenna",
      "Ouled Brahim", "Bir Ben Abed", "El Guelb El Kebir", "Sidi Naamane", "Bouchrahil", "Khamsa Djoumaa",
      "Deux Bassins",
    ],
  },
  {
    code: "27",
    name: "Mostaganem",
    nameAr: "مستغانم",
    communes: [
      "Fornaka", "Hassiane", "Ain-Nouissy", "Oued El Kheir", "Ain-Tedles", "Sidi Belaattar",
      "Sour", "Hassi Mameche", "Mazagran", "Stidia", "Ain-Boudinar", "Kheir-Eddine",
      "Sayada", "Sidi Ali", "Tazgait", "Ouled-Maalah", "Benabdelmalek Ramdane", "Hadjadj",
      "Sidi-Lakhdar", "Mostaganem", "Achaacha", "Khadra", "Nekmaria", "Ouled Boughalem",
      "Bouguirat", "Safsaf", "Sirat", "Souaflia", "Ain-Sidi Cherif", "Mesra",
      "Touahria", "Mansourah",
    ],
  },
  {
    code: "28",
    name: "M'Sila",
    nameAr: "المسيلة",
    communes: [
      "M’Sila", "Chellal", "Ouled Madhi", "Khetouti Sed El Djir", "Maarif", "Magra",
      "Berhoum", "Ain Khadra", "Belaiba", "Dehahna", "Sidi Aissa", "Bouti Sayah",
      "Beni Ilmane", "Ain El Hadjel", "Sidi Hadjeres", "Hammam Dhalaa", "Ouanougha", "Ouled Mansour",
      "Tarmount", "Ouled Derradj", "Souamaa", "Ouled Addi Guebala", "Maadid", "M’Tarfa",
    ],
  },
  {
    code: "29",
    name: "Mascara",
    nameAr: "معسكر",
    communes: [
      "Oued El Abtal", "Sidi Abdeldjebar", "Ain Ferah", "Sidi Abdelmoumene", "Sedjerara", "Mocta-Douz",
      "Ferraguig", "El Ghomri", "Mohammadia", "Tighennif", "Sidi Kada", "Sehailia",
      "Zahana", "El Gaada", "Ras El Ain Amirouche", "Oggaz", "Alaimia", "Sig",
      "Chorfa", "Bou Henni", "El Mamounia", "El Gueitena", "Bouhanifia", "Hacine",
      "Ain Fares", "Gharrous", "Benian", "Aouf", "Guerdjoum", "Oued Taria",
      "Ain Frass", "Ain Fekan", "Khalouia", "El Menaouer", "El Bordj", "Sidi Boussaid",
      "Matemore", "Makhda", "Ghriss", "Maoussa", "Mascara", "El Keurt",
      "Froha", "Tizi", "El Hachem", "Nesmot", "Zelamta",
    ],
  },
  {
    code: "30",
    name: "Ouargla",
    nameAr: "ورقلة",
    communes: [
      "Ouargla", "Rouissat", "Hassi Messaoud", "Ain Beida", "Hassi Ben Abdellah", "Sidi Khouiled",
      "El Borma", "N'goussa",
    ],
  },
  {
    code: "31",
    name: "Oran",
    nameAr: "وهران",
    communes: [
      "Sidi Chami", "El Kerma", "Es Senia", "Hassi Mefsoukh", "Gdyel", "Ben Freha",
      "Bir El Djir", "Hassi Ben Okba", "Hassi Bounif", "Arzew", "Sidi Ben Yebka", "Ain Biya",
      "Bethioua", "Marsat El Hadjadj", "Ain Turk", "Oran", "El Ancor", "Mers El Kebir",
      "Bousfer", "Boufatis", "El Braya", "Oued Tlelat", "Tafraoui", "Ain Kerma",
      "Boutlelis", "Messerghin",
    ],
  },
  {
    code: "32",
    name: "El Bayadh",
    nameAr: "البيض",
    communes: [
      "El Bayadh", "Rogassa", "Cheguig", "Kef El Ahmar", "Brezina", "Ghassoul",
      "Krakda", "Bougtob", "El Kheither", "Tousmouline", "Boualem", "Sidi Slimane",
      "Sidi Tifour", "Stitten", "Sidi Amar",
    ],
  },
  {
    code: "33",
    name: "Illizi",
    nameAr: "إليزي",
    communes: [
      "Bordj Omar Driss", "Debdeb", "In Amenas", "Illizi",
    ],
  },
  {
    code: "34",
    name: "Bordj Bou Arréridj",
    nameAr: "برج بوعريريج",
    communes: [
      "Elhammadia", "El Euch", "Ksour", "Rabta", "Ouled Sidi-Brahim", "Ain Taghrout",
      "Tixter", "Belimour", "El Annasseur", "Ghailasa", "Taglait", "Bordj Ghedir",
      "Sidi-Embarek", "Khelil", "Bir Kasdali", "Tefreg", "El Main", "Djaafra",
      "Colla", "Teniet En Nasr", "El Achir", "Hasnaoua", "Medjana", "El M'hir",
      "Mansoura", "Haraza", "Ben Daoud", "Ain Tesra", "Ouled Brahem", "Ras El Oued",
      "Bordj Zemmoura", "Ouled Dahmane", "Tassamert", "B. B. Arreridj",
    ],
  },
  {
    code: "35",
    name: "Boumerdès",
    nameAr: "بومرداس",
    communes: [
      "El Kharrouba", "Bouzegza Keddara", "Ouled Hedadj", "Boudouaou", "Boudouaou El Bahri", "Dellys",
      "Ben Choud", "Afir", "Thenia", "Beni Amrane", "Ammal", "Souk El Had",
      "Khemis El Khechna", "Larbatache", "Ouled Moussa", "Hammedi", "Timezrit", "Zemmouri",
      "Leghata", "Djinet", "Bordj Menaiel", "Isser", "Chabet El Ameur", "Si Mustapha",
      "Ouled Aissa", "Naciria", "Sidi Daoud", "Baghlia", "Taourga", "Tidjelabine",
      "Boumerdes", "Corso",
    ],
  },
  {
    code: "36",
    name: "El Tarf",
    nameAr: "الطارف",
    communes: [
      "Ain El Assel", "Bougous", "El Tarf", "Zitouna", "Besbes", "Zerizer",
      "Asfour", "Ain Kerma", "Bouhadjar", "Hammam Beni Salah", "Oued Zitoun", "Ben M Hidi",
      "Berrihane", "Echatt", "Chebaita Mokhtar", "Chihani", "Drean", "El Aioun",
      "El Kala", "Souarekh", "Raml Souk", "Bouteldja", "Chefia", "Lac Des Oiseaux",
    ],
  },
  {
    code: "37",
    name: "Tindouf",
    nameAr: "تندوف",
    communes: [
      "Tindouf", "Oum El Assel",
    ],
  },
  {
    code: "38",
    name: "Tissemsilt",
    nameAr: "تيسمسيلت",
    communes: [
      "Khemisti", "Layoune", "Theniet El Had", "Sidi Boutouchent", "Ouled Bessam", "Tissemsilt",
      "Sidi Lantri", "Lardjem", "Melaab", "Tamellahet", "Beni Chaib", "Beni Lahcene",
      "Bordj Bounaama", "Sidi Abed", "Ammari", "Maacem", "Sidi Slimane", "Boucaid",
      "Lazharia", "Larbaa", "Youssoufia", "Bordj El Emir Abdelkader",
    ],
  },
  {
    code: "39",
    name: "El Oued",
    nameAr: "الوادي",
    communes: [
      "Douar El Maa", "Ben Guecha", "Taleb Larbi", "El Ogla", "Magrane", "Sidi Aoun",
      "Mih Ouansa", "Oued El Alenda", "Kouinine", "El-Oued", "Bayadha", "Nakhla",
      "Robbah", "Guemar", "Ourmes", "Taghzout", "Hamraia", "Reguiba",
      "Debila", "Hassani Abdelkrim", "Hassi Khalifa", "Trifaoui",
    ],
  },
  {
    code: "40",
    name: "Khenchela",
    nameAr: "خنشلة",
    communes: [
      "Khirane", "Djellal", "El Oueldja", "Chechar", "Babar", "El Mahmal",
      "Ouled Rechache", "Yabous", "Chelia", "Bouhmama", "M'sara", "Khenchela",
      "Kais", "Remila", "Taouzianat", "Baghai", "El Hamma", "Ensigha",
      "Tamza", "Ain Touila", "M'toussa",
    ],
  },
  {
    code: "41",
    name: "Souk Ahras",
    nameAr: "سوق أهراس",
    communes: [
      "Souk Ahras", "Ain Soltane", "Sedrata", "Khemissa", "Hanencha", "Machroha",
      "Ain Zana", "Ouled Driss", "Terraguelt", "Oum El Adhaim", "Oued Kebrit", "Tiffech",
      "Ragouba", "M'daourouche", "Drea", "Taoura", "Zaarouria", "Haddada",
      "Khedara", "Ouled Moumen", "Merahna", "Ouillen", "Sidi Fredj", "Bir Bouhouche",
      "Safel El Ouiden", "Zouabi",
    ],
  },
  {
    code: "42",
    name: "Tipaza",
    nameAr: "تيبازة",
    communes: [
      "Hadjout", "Merad", "Menaceur", "Nador", "Sidi-Amar", "Aghbal",
      "Gouraya", "Messelmoun", "Cherchell", "Hadjret Ennous", "Sidi Ghiles", "Sidi Semiane",
      "Damous", "Larhat", "Beni Mileuk", "Fouka", "Douaouda", "Ain Tagourait",
      "Bou Haroun", "Bou Ismail", "Khemisti", "Ahmer El Ain", "Bourkika", "Sidi Rached",
      "Attatba", "Chaiba", "Kolea", "Tipaza",
    ],
  },
  {
    code: "43",
    name: "Mila",
    nameAr: "ميلة",
    communes: [
      "El Mechira", "Teleghma", "Oued Seguen", "El Ayadi Barbes", "Ain Beida Harriche", "Tassala Lematai",
      "Terrai Bainen", "Amira Arres", "Tassadane Haddada", "Minar Zarza", "Sidi Merouane", "Chigara",
      "Hamala", "Grarem Gouga", "Tiberguent", "Rouached", "Derrahi Bousselah", "Bouhatem",
      "Zeghaia", "Oued Endja", "Ahmed Rachedi", "Tadjenanet", "Ouled Khalouf", "Benyahia Abderrahmane",
      "Ain Mellouk", "Oued Athmenia", "Chelghoum Laid", "Ain Tine", "Sidi Khelifa", "Mila",
      "Yahia Beniguecha", "Ferdjioua",
    ],
  },
  {
    code: "44",
    name: "Aïn Defla",
    nameAr: "عين الدفلى",
    communes: [
      "Khemis-Miliana", "Sidi-Lakhdar", "Ain-Benian", "Ain-Torki", "Hammam-Righa", "Bourached",
      "Djelida", "Djemaa Ouled Cheikh", "Hoceinia", "Boumedfaa", "Arib", "El-Amra",
      "Mekhatria", "El-Attaf", "Tiberkanine", "Ain-Bouyahia", "El-Abadia", "Tacheta Zegagha",
      "Birbouche", "Djendel", "Oued Chorfa", "Ben Allal", "Miliana", "Ain-Lechiakh",
      "Oued Djemaa", "Ain-Soltane", "El-Maine", "Rouina", "Zeddine", "Bir-Ould-Khelifa",
      "Bordj-Emir-Khaled", "Tarik-Ibn-Ziad", "Bathia", "Belaas", "Hassania", "Ain-Defla",
    ],
  },
  {
    code: "45",
    name: "Naâma",
    nameAr: "النعامة",
    communes: [
      "Tiout", "Ain Sefra", "Moghrar", "Djenienne Bourezg", "Asla", "Kasdir",
      "Makmen Ben Amar", "Mecheria", "El Biodh", "Ain Ben Khelil", "Naama", "Sfissifa",
    ],
  },
  {
    code: "46",
    name: "Aïn Témouchent",
    nameAr: "عين تموشنت",
    communes: [
      "Sidi Boumediene", "Tamzoura", "Oued Sebbah", "Ain El Arbaa", "Chaabat El Ham", "El Maleh",
      "Ouled Kihal", "Terga", "Chentouf", "Hassasna", "Oued Berkeche", "Hammam Bou Hadjar",
      "El Amria", "Hassi El Ghella", "Ouled Boudjemaa", "El Messaid", "Bouzedjar", "Aghlal",
      "Ain Kihal", "Ain Tolba", "Aoubellil", "Beni Saf", "Sidi Safi", "Emir Abdelkader",
      "Oulhaca El Gheraba", "Sidi Ouriache", "Sidi Ben Adda", "Ain Temouchent",
    ],
  },
  {
    code: "47",
    name: "Ghardaïa",
    nameAr: "غرداية",
    communes: [
      "Dhayet Bendhahoua", "Mansoura", "El Atteuf", "Bounoura", "Zelfana", "El Guerrara",
      "Sebseb", "Metlili", "Berriane", "Ghardaia",
    ],
  },
  {
    code: "48",
    name: "Relizane",
    nameAr: "غليزان",
    communes: [
      "El-Guettar", "Mazouna", "Ouled Aiche", "Ammi Moussa", "Beni Dergoun", "Dar Ben Abdelah",
      "Zemmoura", "Djidiouia", "Hamri", "Ouled Sidi Mihoub", "Belaassel Bouzagza", "El-Matmar",
      "Sidi Khettab", "Sidi M'hamed Benaouda", "Ain-Tarek", "Had Echkalla", "El Ouldja", "Ain Rahma",
      "Kalaa", "Sidi Saada", "Yellel", "Souk El Had", "Mendes", "Oued Essalem",
      "Sidi Lazreg", "Ouarizane", "Merdja Sidi Abed", "Oued-Rhiou", "Lahlef", "Bendaoud",
      "Relizane", "El Hassi", "Sidi M'hamed Benali", "Mediouna", "Beni Zentis", "Oued El Djemaa",
      "El H'madna", "Ramka",
    ],
  },
  {
    code: "49",
    name: "Timimoun",
    nameAr: "تيميمون",
    communes: [
      "Tinerkouk", "Ksar Kaddour", "Timimoun", "Ouled Said", "Metarfa", "Aougrout",
      "Talmine", "Charouine", "Ouled Aissa", "Deldoul",
    ],
  },
  {
    code: "50",
    name: "Bordj Badji Mokhtar",
    nameAr: "برج باجي مختار",
    communes: [
      "Timiaouine", "Bordj Badji Mokhtar",
    ],
  },
  {
    code: "51",
    name: "Ouled Djellal",
    nameAr: "أولاد جلال",
    communes: [
      "Ras El Miad", "Besbes", "Sidi Khaled", "Doucen", "Ouled Djellal", "Chaiba",
    ],
  },
  {
    code: "52",
    name: "Béni Abbès",
    nameAr: "بني عباس",
    communes: [
      "Beni-Abbes", "Tamtert", "Igli", "El Ouata", "Ouled-Khodeir", "Ksabi",
      "Kerzaz", "Timoudi", "Beni-Ikhlef",
    ],
  },
  {
    code: "53",
    name: "In Salah",
    nameAr: "عين صالح",
    communes: [
      "Inghar", "Ain Salah", "Foggaret Ezzoua",
    ],
  },
  {
    code: "54",
    name: "In Guezzam",
    nameAr: "عين قزام",
    communes: [
      "Tin Zouatine", "Ain Guezzam",
    ],
  },
  {
    code: "55",
    name: "Touggourt",
    nameAr: "تقرت",
    communes: [
      "Temacine", "Blidet Amor", "Sidi Slimane", "Megarine", "Nezla", "Tebesbest",
      "Touggourt", "Zaouia El Abidia", "Taibet", "Benaceur", "M'naguer", "El Alia",
      "El-Hadjira",
    ],
  },
  {
    code: "56",
    name: "Djanet",
    nameAr: "جانت",
    communes: [
      "Djanet", "Bordj El Haouass",
    ],
  },
  {
    code: "57",
    name: "El M'Ghair",
    nameAr: "المغير",
    communes: [
      "Oum Touyour", "El-M'ghaier", "Still", "Sidi Khelil", "Sidi Amrane", "M'rara",
      "Djamaa", "Tenedla",
    ],
  },
  {
    code: "58",
    name: "El Meniaa",
    nameAr: "المنيعة",
    communes: [
      "El Meniaa", "Hassi Gara", "Hassi Fehal",
    ],
  },
  {
    code: "59",
    name: "Aflou",
    nameAr: "أفلو",
    communes: [
      "Aflou", "Sebgag", "Sidi Bouzid", "Brida", "Hadj Mechri", "Taouiala",
      "Gueltat Sidi Saad", "Ain Sidi Ali", "El Beidha", "Oued Morra", "Oued M'Zi", "El Ghicha",
    ],
  },
  {
    code: "60",
    name: "Barika",
    nameAr: "بريكة",
    communes: [
      "Barika", "Bitam", "M’Doukal", "Seggana", "Tilatou", "Abdelkader Azil",
      "Djezzar", "Ouled Ammar",
    ],
  },
  {
    code: "61",
    name: "El Kantara",
    nameAr: "القنطرة",
    communes: [
      "El Kantara", "Ain Zaatout", "Branis", "El Outaya", "Djemourah",
    ],
  },
  {
    code: "62",
    name: "Bir El Ater",
    nameAr: "بئر العاتر",
    communes: [
      "Bir El Ater", "Negrine", "El Ogla El Melha", "Ferkane",
    ],
  },
  {
    code: "63",
    name: "El Aricha",
    nameAr: "العريشة",
    communes: [
      "El Aricha", "El Gor", "Sidi Djillali", "El Bouihi",
    ],
  },
  {
    code: "64",
    name: "Ksar Chellala",
    nameAr: "قصر الشلالة",
    communes: [
      "Ksar Chellala", "Zmalet El Emir Abdelkader", "Hamadia", "Rechaiga", "Serguine", "Bougara",
    ],
  },
  {
    code: "65",
    name: "Aïn Oussera",
    nameAr: "عين وسارة",
    communes: [
      "Ain Ouessara", "El Khemis", "Birine", "Bouira Lahdab", "Sidi Ladjel", "Hassi Fedoul",
      "Ain Fekka", "Had Sahary", "Guernini", "Benhar",
    ],
  },
  {
    code: "66",
    name: "Messaad",
    nameAr: "مسعد",
    communes: [
      "Messaad", "Selmana", "Deldoul", "Faidh El Botma", "Oum Laadham", "Amourah",
      "Sed Rahal", "Guettara",
    ],
  },
  {
    code: "67",
    name: "Ksar El Boukhari",
    nameAr: "قصر البخاري",
    communes: [
      "Ksar El Boukhari", "Ouled Maaref", "Sidi Damed", "Ain Boucif", "Kef Lakhdar", "Ain Ouksir",
      "Derrag", "Bouaiche", "Chelalet El Adhaoura", "Boghar", "Ouled Antar", "El Ouinet",
      "Aziz", "Chahbounia", "Cheniguel", "Oum El Djallil", "M’Fatha", "Boughezoul",
      "Saneg", "Ouled Hellal", "Tafraout",
    ],
  },
  {
    code: "68",
    name: "Bou Saâda",
    nameAr: "بوسعادة",
    communes: [
      "Bou Saada", "Ouled Sidi Brahim", "Sidi Ameur", "Tamsa", "Khoubana", "M’Cif",
      "Ouled Slimane", "Ben Srour", "El Houamed", "El Hamel", "Zarzour", "Mouhamed Boudiaf",
      "Benzouh", "Bir Foda", "Ain Fares", "Sidi M’Hamed", "Menaa", "Ain El Meleh",
      "Medjedel", "Slim", "Ain Errich", "Oultem", "Djebel Messaad",
    ],
  },
  {
    code: "69",
    name: "El Abiodh Sidi Cheikh",
    nameAr: "الأبيض سيدي الشيخ",
    communes: [
      "El Abiodh Sidi Cheikh", "Ain El Orak", "Arbaouat", "El Bnoud", "Boussemghoun", "Chellala",
      "El Meharra",
    ],
  },
] as const;

export const DELIVERY_OPTIONS = [
  { id: "hand_to_hand", en: "Hand-to-hand", fr: "Main propre", ar: "تسليم يد بيد" },
  { id: "cod", en: "Cash on Delivery", fr: "Paiement à la livraison", ar: "الدفع عند الاستلام" },
  { id: "yalidine", en: "Yalidine Express", fr: "Yalidine Express", ar: "ياليدين إكسبريس" },
  { id: "zr_express", en: "ZR Express", fr: "ZR Express", ar: "زيد آر إكسبريس" },
  {
    id: "wilaya_delivery",
    en: "69 Wilayas Delivery",
    fr: "Livraison 69 Wilayas",
    ar: "توصيل 69 ولاية",
  },
] as const;

export const PAYMENT_OPTIONS = [
  { id: "cash", en: "Cash (DZD)", fr: "Espèces (DA)", ar: "نقداً (د.ج)" },
  { id: "baridimob", en: "BaridiMob", fr: "BaridiMob", ar: "بريدي موب" },
  { id: "ccp", en: "CCP", fr: "CCP", ar: "بريد الجزائر CCP" },
  { id: "cib", en: "CIB / Edahabia", fr: "CIB / Edahabia", ar: "بطاقة الذهبية / CIB" },
] as const;

export function getWilayaByName(name: string): Wilaya | undefined {
  return ALGERIA_WILAYAS.find(
    (w) => w.name === name || w.code === name || `${w.code} - ${w.name}` === name,
  );
}

/**
 * Returns the wilaya name for a numeric wilaya code.
 * @param code Wilaya code (1-69) or null.
 * @param lang Display language.
 * @returns Localized wilaya name, or an empty string when the code is missing.
 */
export function getWilayaLabel(
  code: number | null,
  lang: "en" | "fr" | "ar" = "en",
): string {
  if (code === null) {
    return "";
  }
  const match = ALGERIA_WILAYAS.find((w) => Number(w.code) === code);
  if (match === undefined) {
    return String(code);
  }
  return lang === "ar" ? match.nameAr : match.name;
}

export function getCommunesForWilaya(wilayaName: string): ReadonlyArray<string> {
  const found = getWilayaByName(wilayaName);
  return found === undefined ? [] : found.communes;
}

export function isValidAlgerianPhone(phone: string): boolean {
  const cleaned = phone.replaceAll(/[\s\-().]/gu, "");
  return /^(?:(?:\+213|00213|0)(?:5|6|7)\d{8}|(?:\+213|00213|0)(?:2|3|4)\d{7,8})$/u.test(cleaned);
}

export function formatWhatsAppNumber(phone: string): string | null {
  const cleaned = phone.replaceAll(/[\s\-().]/gu, "");
  if (!isValidAlgerianPhone(cleaned)) {
    return null;
  }
  if (cleaned.startsWith("+213")) {
    return cleaned.slice(1);
  }
  if (cleaned.startsWith("00213")) {
    return cleaned.slice(2);
  }
  if (cleaned.startsWith("0")) {
    return `213${cleaned.slice(1)}`;
  }
  return cleaned;
}

export function formatDzd(price: number | string, lang: "en" | "fr" | "ar" = "en"): string {
  const numeric = Number(price);
  if (!Number.isFinite(numeric)) {
    return lang === "ar" ? "0 د.ج" : "0 DA";
  }
  const formatted = new Intl.NumberFormat(lang === "ar" ? "fr-DZ" : "fr-FR", {
    maximumFractionDigits: 0,
  }).format(Math.round(numeric));
  return lang === "ar" ? `${formatted} د.ج` : `${formatted} DA`;
}
