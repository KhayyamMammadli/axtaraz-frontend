import {
  Apple,
  Archive,
  Armchair,
  Baby,
  Backpack,
  BadgePercent,
  BedSingle,
  Bike,
  Bird,
  Blocks,
  Bone,
  BookOpen,
  Boxes,
  Briefcase,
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
  CircuitBoard,
  ClipboardList,
  Cog,
  Computer,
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
  Fish,
  Flower2,
  Footprints,
  Gamepad2,
  Gauge,
  Gem,
  Glasses,
  Globe,
  GraduationCap,
  Guitar,
  Hammer,
  HandHeart,
  HandPlatter,
  Handshake,
  HardHat,
  Hash,
  Heart,
  HeartHandshake,
  HeartPulse,
  House,
  Keyboard,
  KeyRound,
  LampCeiling,
  LampDesk,
  LampFloor,
  LandPlot,
  Languages,
  Laptop,
  Layers,
  Layers3,
  Megaphone,
  Milk,
  MonitorCog,
  Mountain,
  Network,
  PackageCheck,
  PackageSearch,
  PaintRoller,
  PartyPopper,
  PawPrint,
  PcCase,
  PersonStanding,
  Phone,
  Pill,
  PlugZap,
  Printer,
  Puzzle,
  Rabbit,
  Rat,
  RectangleEllipsis,
  Refrigerator,
  Scale,
  Scissors,
  Scroll,
  Search,
  Server,
  Settings,
  Shield,
  ShieldCheck,
  Ship,
  Shirt,
  ShoppingBasket,
  ShoppingCart,
  Shovel,
  ShowerHead,
  Smartphone,
  Sofa,
  Sparkles,
  Sprout,
  Squirrel,
  Stethoscope,
  Store,
  Tablet,
  Tag,
  TentTree,
  TicketsPlane,
  ToyBrick,
  Tractor,
  Trees,
  Truck,
  Turtle,
  Tv,
  Utensils,
  Video,
  Volleyball,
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

// IDs follow the API catalog. Child mappings sit below their parent category.
const catalogIcons: Partial<Record<number, LucideIcon>> = {
  2: CircuitBoard, // Elektronika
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

  1: CarFront, // Nəqliyyat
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

  3: House, // Daşınmaz Əmlak
  79: Building, // Mənzillər
  31: Layers3, // Ümumi
  80: Trees, // Həyət evləri, bağ evləri
  81: LandPlot, // Torpaq
  82: Building2, // Obyektlər və ofislər
  83: Warehouse, // Qarajlar
  84: Globe, // Xaricdə əmlak

  4: Handshake, // Xidmətlər
  32: Layers3, // Ümumi
  85: BriefcaseBusiness, // Biznes üçün avadanlıq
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

  6: Briefcase, // Şəxsi Əşyalar
  116: PackageSearch, // İtmiş əşyalar
  111: Shirt, // Geyim və ayaqqabılar
  113: Watch, // Saat və zinət əşyaları
  114: Glasses, // Aksesuarlar
  34: Layers3, // Ümumi
  112: HeartPulse, // Sağlamlıq və gözəllik
  115: Cigarette, // Tütün qızdırıcıları və aksesuarları

  8: Flower2, // Ev və bağ üçün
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
  124: Layers, // Ev tekstili
  127: Droplets, // Ev təsərrüfatı malları
  128: ShoppingBasket, // Ərzaq

  22: PawPrint, // Heyvanlar
  155: Dog, // İtlər
  158: Cat, // Pişiklər
  154: Bird, // Quşlar
  157: Fish, // Akvariumlar və balıqlar
  50: Layers3, // Ümumi
  156: Bone, // Heyvanlar üçün məhsullar və yemlər
  159: Fence, // K/t heyvanları
  160: Rabbit, // Dovşanlar
  161: Rat, // Gəmiricilər
  162: Horse, // Atlar
  163: Turtle, // Tısbağalar
  164: Squirrel, // Digər heyvanlar

  9: Refrigerator, // Məişət texnikası
  37: Layers3, // Ümumi

  17: Puzzle, // Hobbi və Asudə
  130: Bike, // Velosipedlər
  132: Guitar, // Musiqi alətləri
  129: Dumbbell, // İdman və asudə
  133: BookOpen, // Kitab və jurnallar
  134: TentTree, // Kempinq, ovçuluq və balıqçılıq
  45: Layers3, // Ümumi
  131: Archive, // Kolleksiyalar
  135: Heart, // Tanışlıq
  136: TicketsPlane, // Biletlər və səyahət

  21: Blocks, // Uşaq üçün
  141: Baby, // Uşaq arabaları
  137: ToyBrick, // Oyuncaqlar
  140: BedSingle, // Çarpayılar və beşiklər
  142: CarFront, // Uşaq avtomobilləri
  49: Layers3, // Ümumi
  138: Shirt, // Uşaq geyimi
  139: Backpack, // Məktəblilər üçün
  143: Armchair, // Qidalanma oturacaqları
  144: LampDesk, // Uşaq mebeli
  145: Footprints, // Yürütəclər
  146: Shield, // Avtomobil oturacaqları
  147: ShowerHead, // Hamam və gigiyena
  148: Milk, // Uşaq qidası və bəslənməsi
  149: PersonStanding, // Uşaq daşıyıcıları
  150: Fence, // Manejlər
  151: Mountain, // Sürüşkənlər və meydançalar
  152: Layers, // Uşaq tekstili
  153: Ellipsis, // Digər

  5: Phone, // Telefonlar
  33: Layers3, // Ümumi

  18: BriefcaseBusiness, // İş elanları
  165: ClipboardList, // Vakansiyalar
  166: FileSearch, // İş axtarıram
  46: Layers3, // Ümumi

  20: Search, // İtmiş əşyalar
  48: Layers3, // Ümumi

  7: Computer, // Kompüterlər
  35: Layers3, // Ümumi

  10: HardHat, // Təmir tikinti
  38: Layers3, // Ümumi

  11: Bone, // Zoo məhsullar
  39: Layers3, // Ümumi

  12: ShoppingCart, // Bazarlıq
  40: Layers3, // Ümumi

  13: Boxes, // Avadanlıqlar
  41: Layers3, // Ümumi

  14: Settings, // Ehtiyyat Hissəsləri və Aksessuarlar
  42: Layers3, // Ümumi

  15: Shirt, // Geyimlər (Kişi, Qadın, Uşaq)
  43: Layers3, // Ümumi

  16: Sparkles, // Gözəllik və Sağlamlıq
  44: Layers3, // Ümumi

  19: BadgePercent, // Outlet
  47: Layers3, // Ümumi

  23: Store, // Hazır Bizneslər
  51: Layers3, // Ümumi

  24: Pill, // Tibbi Məhsullar
  52: Layers3, // Ümumi

  25: Gem, // Qızıl Zinət Əşyaları
  53: Layers3, // Ümumi

  26: Utensils, // Restoranlar, Kafelər
  54: Layers3, // Ümumi

  27: Apple, // Qida Məhsulları
  55: Layers3, // Ümumi

  28: Volleyball, // İdman və əyləncə
};

export function getCatalogCategoryIcon(id: number, parentIcon?: LucideIcon): LucideIcon {
  return catalogIcons[id] ?? parentIcon ?? Tag;
}
