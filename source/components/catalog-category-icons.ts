import {
  Archive,
  Armchair,
  Backpack,
  Bath,
  BedSingle,
  Bike,
  Bird,
  BookOpen,
  BriefcaseBusiness,
  Brush,
  Building,
  Building2,
  BusFront,
  Calculator,
  Camera,
  Car,
  CarFront,
  Cat,
  Cigarette,
  Cog,
  Construction,
  CookingPot,
  createLucideIcon,
  Dog,
  Drill,
  Droplets,
  Dumbbell,
  Ellipsis,
  Fence,
  FileCheck2,
  FileSearch,
  Forklift,
  Fish,
  Gamepad2,
  Gauge,
  Glasses,
  Globe,
  GraduationCap,
  Guitar,
  Hammer,
  HandHeart,
  HandPlatter,
  Hash,
  Heart,
  HeartHandshake,
  HeartPulse,
  Keyboard,
  KeyRound,
  LampCeiling,
  LampFloor,
  LandPlot,
  Languages,
  Laptop,
  Layers3,
  Megaphone,
  Milk,
  MonitorCog,
  Network,
  PackageCheck,
  PackageSearch,
  PaintRoller,
  PartyPopper,
  PcCase,
  PlugZap,
  Printer,
  Rabbit,
  Rat,
  RectangleEllipsis,
  RockingChair,
  Scale,
  Scissors,
  Scroll,
  Server,
  ShieldCheck,
  Ship,
  Shirt,
  ShoppingBasket,
  Shovel,
  Smartphone,
  Sofa,
  Sprout,
  Squirrel,
  Stethoscope,
  Tablet,
  Tag,
  TentTree,
  TicketsPlane,
  ToyBrick,
  Tractor,
  Truck,
  Turtle,
  Tv,
  Video,
  Warehouse,
  WashingMachine,
  Watch,
  Wrench,
  type LucideIcon,
} from "lucide-react";

const AudioVideo = createLucideIcon("CatalogAudioVideo", [
  ["path", { d: "M3.5 13v-2a8.5 8.5 0 0 1 17 0v2", key: "headband" }],
  ["path", { d: "M3.5 13H5a1.5 1.5 0 0 1 1.5 1.5V19H5a1.5 1.5 0 0 1-1.5-1.5ZM20.5 13H19a1.5 1.5 0 0 0-1.5 1.5V19H19a1.5 1.5 0 0 0 1.5-1.5Z", key: "earcups" }],
  ["path", { d: "M10.5 10.5v6l4.5-3z", key: "play" }],
]);

const Motorcycle = createLucideIcon("CatalogMotorcycle", [
  ["circle", { cx: "5.2", cy: "17", r: "2.7", key: "rear-wheel" }],
  ["circle", { cx: "18.8", cy: "17", r: "2.7", key: "front-wheel" }],
  ["path", { d: "M5.2 17 8 12.5h5.7l1.7 4.5H9.5m-2-4.5 2.5-3h4.2l2.3 2.4M3.7 10.1h4l1.8 2.2m6.9-4.3 2.4 9m-2.4-9h2.9", key: "frame" }],
]);

const Horse = createLucideIcon("CatalogHorse", [
  ["path", { d: "M5 12 9 8V4l3 2 3-.5 1-3 2 4.5c1.8 2 2.5 4.2 2.5 7V20H8v-2.25c0-1.4.6-2.7 1.6-3.6L11 13l-4.1 1.2A1.6 1.6 0 0 1 5 12Z", key: "profile" }],
  ["path", { d: "M11 8.5h.01m5.4-.3c1.3 1.5 1.9 3.3 1.9 5.7", key: "eye-and-mane" }],
]);

const YardHome = createLucideIcon("CatalogYardHome", [
  ["path", { d: "m2.4 12.8 5.6-4.6 5.6 4.6m-9.8-1v7.1h8.4v-7.1M7 19v-3.8h2.4", key: "house" }],
  ["path", { d: "M18.1 19v-5m-2.9-1.2a2.9 2.9 0 1 1 5.8 0 2.9 2.9 0 0 1-5.8 0Z", key: "tree" }],
]);

const Stroller = createLucideIcon("CatalogStroller", [
  ["path", { d: "M6.3 12h13.2c-.3 3.2-2.2 4.7-4.9 4.7h-5L5.5 8H3m9 4V5a7.2 7.2 0 0 1 7.5 7", key: "seat-and-canopy" }],
  ["circle", { cx: "10.3", cy: "19.5", r: "1.5", key: "rear-wheel" }],
  ["circle", { cx: "17.4", cy: "19.5", r: "1.5", key: "front-wheel" }],
]);

const HighChair = createLucideIcon("CatalogHighChair", [
  ["path", { d: "M7.1 11.8 6 5.1h4.2l1.2 6.7m-4.3 0h9.6v3.1H7.6zm3-2.5h7.4m-8.9 5.6L6.5 21m8.5-6.1 2.3 6.1m-9-2.5h7.8", key: "chair-and-tray" }],
]);

const BabyWalker = createLucideIcon("CatalogBabyWalker", [
  ["path", { d: "M8 10.5h8c.9 0 1.5.8 1.5 1.7v1H6.5v-1c0-.9.6-1.7 1.5-1.7Zm-.4 2.8-2.5 5.3m11.3-5.3 2.5 5.3M4 18.8h16M9.7 10V7.3c0-1.8 4.6-1.8 4.6 0V10", key: "seat-and-frame" }],
  ["path", { d: "M6.2 19v1.2M17.8 19v1.2", key: "wheels" }],
]);

const ChildCarSeat = createLucideIcon("CatalogChildCarSeat", [
  ["path", { d: "M8 4.3h5.1l3.3 8.5c.5 1.2 1.4 2.1 2.9 2.4v2.3H7.1l-2-9.3A3.3 3.3 0 0 1 8 4.3Zm-.4 13.2-.8 2.2h12l-.8-2.2", key: "seat" }],
  ["path", { d: "m9.5 8 2.8 5.6 2.3-1.9", key: "harness" }],
]);

const BabyCarrier = createLucideIcon("CatalogBabyCarrier", [
  ["path", { d: "M6.8 4.5 8.6 9m8.6-4.5L15.4 9M5 10.5l1.2 7.1a2 2 0 0 0 2 1.7h7.6a2 2 0 0 0 2-1.7l1.2-7.1-3.6-1.2a3.7 3.7 0 0 1-6.8 0Zm2 6.1h10", key: "carrier-and-straps" }],
  ["circle", { cx: "12", cy: "9", r: "2.5", key: "child" }],
]);

const Playground = createLucideIcon("CatalogPlayground", [
  ["path", { d: "M5.2 20V5.1h6.4v5.3l5.8 7.8H21m-15.8-8.7h6.4m-6.4 4.1h6.4m0-1.7v8.1m-6.4-1.8h6.4m.1-7.2 5.4 9h3.9M3 20h1.1", key: "ladder-and-slide" }],
]);

const PetGoods = createLucideIcon("CatalogPetGoods", [
  ["path", { d: "M7.4 4.5h9.2l-.9 3.3 2.6 9.7a1.7 1.7 0 0 1-1.7 2.1H7.4a1.7 1.7 0 0 1-1.7-2.1l2.6-9.7zm1 3.3h7.2", key: "bag" }],
  ["path", { d: "m9.2 13.4.1.1m2.7-.9h.01m2.6.9.1-.1m-4.2 2.6c.8-1.6 2.4-1.6 3.2 0", key: "paw" }],
]);

const Fabric = createLucideIcon("CatalogFabric", [
  ["path", { d: "M5.1 5.5h13.8c-1.8 4.4 1.8 8.2 0 13-2-1.8-4-.2-6.4-.4-2.9-.3-5.1-1.5-7.4.4 1.5-4.9-1.5-8.5 0-13Z", key: "cloth" }],
  ["path", { d: "M9 8.2c-.6 1.8.5 3.1.2 5.8m3.9-5.8c-.6 1.8.5 3.1.2 5.8", key: "folds" }],
]);

// IDs follow the API catalog. Grouped by parent category.
const catalogChildIcons: Partial<Record<number, LucideIcon>> = {
  // Elektronika
  65: Smartphone, // Telefonlar
  69: Laptop, // Noutbuklar və netbuklar
  30: Layers3, // Ümumi
  70: Gamepad2, // Oyunlar, pultlar və proqramlar
  72: Tv, // Televizorlar və aksesuarlar
  66: AudioVideo, // Audio və video
  75: Camera, // Fototexnika
  76: Watch, // Smart saat və qolbaqlar
  78: Tablet, // Planşet və elektron kitablar
  67: MonitorCog, // Komponentlər və monitorlar
  68: Keyboard, // Kompüter aksesuarları
  73: Server, // Şəbəkə və server avadanlığı
  74: Printer, // Ofis avadanlığı və istehlak materialları
  77: PcCase, // Masaüstü kompüterlər
  71: Hash, // Nömrələr və SIM-kartlar

  // Nəqliyyat
  29: Layers3, // Ümumi
  57: Car, // Avtomobillər
  56: Cog, // Ehtiyat hissələri və aksesuarlar
  59: Motorcycle, // Motosikletlər və mopedlər
  61: Truck, // Yük maşınları və qoşqular
  62: Tractor, // Aqrotexnika
  58: Construction, // Tikinti texnikası
  60: RectangleEllipsis, // Qeydiyyat nişanları
  63: Ship, // Su nəqliyyatı
  64: BusFront, // Avtobuslar

  // Daşınmaz Əmlak
  79: Building, // Mənzillər
  31: Layers3, // Ümumi
  80: YardHome, // Həyət evləri, bağ evləri
  81: LandPlot, // Torpaq
  82: Building2, // Obyektlər və ofislər
  83: Warehouse, // Qarajlar
  84: Globe, // Xaricdə əmlak

  // Xidmətlər
  32: Layers3, // Ümumi
  85: Forklift, // Biznes üçün avadanlıq
  86: ShieldCheck, // Təhlükəsizlik sistemləri
  87: Hammer, // Təmir və tikinti
  88: Wrench, // Texnika təmiri
  89: KeyRound, // Nəqliyyat vasitələrinin icarəsi
  90: Drill, // Avadanlığın icarəsi
  91: Megaphone, // Reklam, dizayn və poliqrafiya
  92: Network, // IT, internet, telekom
  94: GraduationCap, // Təlim, hazırlıq kursları
  95: Sofa, // Mebel yığılması və təmiri
  97: Brush, // Təmizlik
  102: Video, // Foto və video çəkiliş xidmətləri
  106: Scale, // Hüquq xidmətləri
  107: Languages, // Tərcümə
  109: HandHeart, // Heyvanlara qulluq
  93: PackageCheck, // Logistika
  96: Gauge, // Avtoservis və diaqnostika
  98: PlugZap, // Avadanlıqların quraşdırılması
  99: Calculator, // Mühasibat xidmətləri
  100: PartyPopper, // Musiqi, əyləncə və tədbirlər
  101: HandPlatter, // Qidalanma, keyterinq
  103: Scissors, // Gözəllik, sağlamlıq
  104: HeartHandshake, // Dayələr, baxıcılar
  105: Stethoscope, // Tibbi xidmətlər
  108: FileCheck2, // Sığorta xidmətləri
  110: Ellipsis, // Digər

  // Şəxsi Əşyalar
  116: PackageSearch, // İtmiş əşyalar
  111: Shirt, // Geyim və ayaqqabılar
  113: Watch, // Saat və zinət əşyaları
  114: Glasses, // Aksesuarlar
  34: Layers3, // Ümumi
  112: HeartPulse, // Sağlamlıq və gözəllik
  115: Cigarette, // Tütün qızdırıcıları və aksesuarları

  // Ev və bağ üçün
  117: WashingMachine, // Məişət texnikası
  118: Armchair, // Mebellər
  36: Layers3, // Ümumi
  120: CookingPot, // Qab-qacaq və mətbəx ləvazimatları
  125: Scroll, // Xalçalar və aksesuarlar
  121: LampFloor, // Dekor və interyer
  122: Shovel, // Bağ və bostan
  126: Sprout, // Bitkilər
  119: PaintRoller, // Təmir və tikinti
  123: LampCeiling, // Ev və bağ üçün işıqlandırma
  124: Fabric, // Ev tekstili
  127: Droplets, // Ev təsərrüfatı malları
  128: ShoppingBasket, // Ərzaq

  // Heyvanlar
  155: Dog, // İtlər
  158: Cat, // Pişiklər
  154: Bird, // Quşlar
  157: Fish, // Akvariumlar və balıqlar
  50: Layers3, // Ümumi
  156: PetGoods, // Heyvanlar üçün məhsullar və yemlər
  159: Fence, // K/t heyvanları
  160: Rabbit, // Dovşanlar
  161: Rat, // Gəmiricilər
  162: Horse, // Atlar
  163: Turtle, // Tısbağalar
  164: Squirrel, // Digər heyvanlar

  // Məişət texnikası
  37: Layers3, // Ümumi

  // Hobbi və Asudə
  130: Bike, // Velosipedlər
  132: Guitar, // Musiqi alətləri
  129: Dumbbell, // İdman və asudə
  133: BookOpen, // Kitab və jurnallar
  134: TentTree, // Kempinq, ovçuluq və balıqçılıq
  45: Layers3, // Ümumi
  131: Archive, // Kolleksiyalar
  135: Heart, // Tanışlıq
  136: TicketsPlane, // Biletlər və səyahət

  // Uşaq üçün
  141: Stroller, // Uşaq arabaları
  137: ToyBrick, // Oyuncaqlar
  140: BedSingle, // Çarpayılar və beşiklər
  142: CarFront, // Uşaq avtomobilləri
  49: Layers3, // Ümumi
  138: Shirt, // Uşaq geyimi
  139: Backpack, // Məktəblilər üçün
  143: HighChair, // Qidalanma oturacaqları
  144: RockingChair, // Uşaq mebeli
  145: BabyWalker, // Yürütəclər
  146: ChildCarSeat, // Avtomobil oturacaqları
  147: Bath, // Hamam və gigiyena
  148: Milk, // Uşaq qidası və bəslənməsi
  149: BabyCarrier, // Uşaq daşıyıcıları
  150: Fence, // Manejlər
  151: Playground, // Sürüşkənlər və meydançalar
  152: Fabric, // Uşaq tekstili
  153: Ellipsis, // Digər

  // Telefonlar
  33: Layers3, // Ümumi

  // İş elanları
  165: BriefcaseBusiness, // Vakansiyalar
  166: FileSearch, // İş axtarıram
  46: Layers3, // Ümumi

  // İtmiş əşyalar
  48: Layers3, // Ümumi

  // Kompüterlər
  35: Layers3, // Ümumi

  // Təmir tikinti
  38: Layers3, // Ümumi

  // Zoo məhsullar
  39: Layers3, // Ümumi

  // Bazarlıq
  40: Layers3, // Ümumi

  // Avadanlıqlar
  41: Layers3, // Ümumi

  // Ehtiyyat Hissəsləri və Aksessuarlar
  42: Layers3, // Ümumi

  // Geyimlər (Kişi, Qadın, Uşaq)
  43: Layers3, // Ümumi

  // Gözəllik və Sağlamlıq
  44: Layers3, // Ümumi

  // Outlet
  47: Layers3, // Ümumi

  // Hazır Bizneslər
  51: Layers3, // Ümumi

  // Tibbi Məhsullar
  52: Layers3, // Ümumi

  // Qızıl Zinət Əşyaları
  53: Layers3, // Ümumi

  // Restoranlar, Kafelər
  54: Layers3, // Ümumi

  // Qida Məhsulları
  55: Layers3, // Ümumi

};

export function getCatalogCategoryIcon(id: number, parentIcon?: LucideIcon): LucideIcon {
  return catalogChildIcons[id] ?? parentIcon ?? Tag;
}
