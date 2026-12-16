import { AD_TYPES } from "@/features/listings/ad-types";

export const TRANSPORT_ROOT_CATEGORY = "1";
export const TRANSPORT_CARS_CATEGORY = "57";
export const TRANSPORT_MOTORCYCLES_CATEGORY = "59";
export const TRANSPORT_PARTS_CATEGORY = "56";
export const PARTS_PRODUCT_FIELD = 10;
export const WHEELS_PRODUCT_OPTION = "4050";

export type TransportFilterId = number
  | "transport_intent"
  | "wheel_kind" | "tire_size" | "tire_width" | "tire_profile" | "rim_diameter" | "rim_bolt_pattern" | "tire_season"
  | "vehicle_drive_system" | "vehicle_accident" | "vehicle_paint" | "vehicle_equipment"
  | "vehicle_credit" | "vehicle_barter" | "work_hours" | "vessel_length" | "vessel_power" | "seat_count";
const wheelsScope = { id: PARTS_PRODUCT_FIELD, value: WHEELS_PRODUCT_OPTION };

type TransportKind = "intent" | "make" | "model" | "category" | "color" | "fuel" | "transmission" | "body" | "drive"
  | "condition" | "delivery" | "truckBody" | "year" | "mileage" | "engine"
  | "wheelKind" | "wheelSize" | "tyreWidth" | "tyreProfile" | "wheelDiameter" | "rimBoltPattern" | "tireSeason"
  | "driveSystem" | "accident" | "paint" | "equipment"
  | "credit" | "barter" | "workHours" | "vesselLength" | "vesselPower" | "seatCount";

export type TransportFilterField = {
  id: TransportFilterId;
  label: string;
  requires?: { id: number; value: string };
  kind: TransportKind;
  tier?: "advanced";
  range?: { unit?: string; integer?: boolean; minimum?: number };
  options?: Readonly<Record<string, string>>;
  aliases?: Readonly<Record<string, string>>;
  hasOfficialOptions?: true;
};

export type TransportOptionCatalog = Readonly<Record<number, Readonly<Record<string, string>>>>;

// Each select uses the form option index. Some older records contain its database ID instead.
function select(id: number, label: string, kind: TransportKind, choices: readonly (readonly [number, string, number?])[], tier?: "advanced"): TransportFilterField {
  return {
    id, label, kind, tier,
    options: Object.fromEntries(choices.map(([index, title]) => [String(index), title])),
    aliases: Object.fromEntries(choices.flatMap(([index, , databaseId]) => databaseId === undefined ? [] : [[String(databaseId), String(index)]])),
  };
}

const condition = select(8, "Vəziyyəti", "condition", [[1, "Yeni"], [0, "Sürülmüş"]]);
const intent: TransportFilterField = {
  id: "transport_intent", kind: "intent", label: "Elan növü",
  options: { [AD_TYPES.OFFER]: "Təklif edilir", [AD_TYPES.WANTED]: "Axtarılır", [AD_TYPES.LOST]: "İtkin" },
};
const productCondition = select(8, "Vəziyyəti", "condition", [[1, "Yeni"], [0, "İşlənmiş"]]);
const delivery = select(9, "Çatdırılma", "delivery", [[1, "Var"], [0, "Yoxdur"]]);
const mileage: TransportFilterField = { id: 21, label: "Yürüş, km", kind: "mileage", tier: "advanced", range: { unit: "km", integer: true } };
const year: TransportFilterField = { id: 20, label: "Buraxılış ili", kind: "year", range: { integer: true } };
const engine: TransportFilterField = { id: 16, label: "Mühərrik, sm³", kind: "engine", tier: "advanced", range: { unit: "sm³", integer: true } };
const model: TransportFilterField = { id: 13, label: "Model", kind: "model" };
const freeMake: TransportFilterField = { id: 11, label: "Marka", kind: "make" };

const transportFields: Readonly<Record<string, readonly TransportFilterField[]>> = {
  [TRANSPORT_ROOT_CATEGORY]: [],
  "29": [productCondition, delivery],
  [TRANSPORT_CARS_CATEGORY]: [
    select(12, "Marka", "make", [
      [3740, "Audi", 44], [3742, "BMW", 57], [3746, "BYD", 65], [4164, "Changan", 72],
      [3750, "Chevrolet", 75], [3764, "Ford", 108], [3766, "Geely", 114], [3772, "Honda", 134],
      [3775, "Hyundai", 141], [3788, "Kia", 174], [3792, "Land Rover", 183], [3793, "Lexus", 186],
      [3801, "Mazda", 206], [3802, "Mercedes", 210], [7418, "Mercedes-Maybach", 211], [3807, "Mitsubishi", 217],
      [3809, "Nissan", 226], [3813, "Opel", 229], [3820, "Porsche", 244], [3823, "Renault", 250],
      [3837, "Subaru", 281], [3838, "Suzuki", 282], [4183, "Tesla", 287], [3841, "Toyota", 291],
      [3844, "Volkswagen", 304], [3845, "Volvo", 305],
    ]),
    model, year, condition,
    select(18, "Kuzov növü", "body", [
      [3725, "Sedan", 366], [3726, "Universal", 367], [3727, "Hetçbek", 368], [3728, "Kupe", 369],
      [3729, "Rodster", 370], [3730, "Mikroavtobus", 371], [3731, "Pikap", 372], [3732, "Limuzin", 373],
      [3733, "Krosover", 374], [3734, "Miniven", 375], [3735, "Kabriolet", 376], [3736, "Offroader/SUV", 377],
      [48626, "SUV Kupe", 378],
    ]),
    select(15, "Yanacaq növü", "fuel", [
      [7688, "Benzin", 355], [7689, "Dizel", 356], [7691, "Elektro", 357],
      [7692, "Hibrid", 358], [44274, "Plug-In Hibrid", 359], [7690, "Qaz", 360],
    ], "advanced"),
    select(17, "Sürətlər qutusu", "transmission", [
      [7673, "Mexaniki", 361], [7674, "Avtomat", 362], [7675, "Robotlaşdırılmış", 363],
      [7676, "Variator", 364], [54554, "Reduktor", 365],
    ], "advanced"),
    mileage, engine,
    select(19, "Ötürücü növü", "drive", [[54985, "Arxa", 379], [54986, "Ön", 380], [54987, "Tam", 381]], "advanced"),
    select(14, "Rəng", "color", [
      [22036, "Ağ", 338], [22035, "Bej", 339], [22050, "Bənövşəyi", 340], [22048, "Boz", 341],
      [22046, "Çəhrayı", 342], [22049, "Göy", 343], [22047, "Gümüşü", 344], [22038, "Mavi", 345],
      [22045, "Narıncı", 346], [22051, "Qara", 347], [22042, "Qəhvəyi", 348], [22043, "Qırmızı", 349],
      [22041, "Qızılı", 350], [22039, "Sarı", 351], [22037, "Tünd qırmızı", 352], [22044, "Yaş Asfalt", 353],
      [22040, "Yaşıl", 354],
    ], "advanced"),
    { id: "vehicle_drive_system", label: "Tam ötürücü sistemi", kind: "driveSystem", tier: "advanced",
      options: { awd: "AWD", "4wd": "4WD" } },
    { id: "vehicle_accident", label: "Qəza tarixçəsi", kind: "accident", tier: "advanced",
      options: { clean: "Vuruğu yoxdur", damaged: "Qəzalı" } },
    { id: "vehicle_paint", label: "Boya", kind: "paint", tier: "advanced",
      options: { original: "Rənglənməyib" } },
    { id: "vehicle_equipment", label: "Avadanlıq", kind: "equipment", tier: "advanced",
      options: {
        parking: "Park radarı", heating: "Oturacaqların isidilməsi", sunroof: "Lyuk", alloy: "Yüngül lehimli disklər",
        abs: "ABS", rain: "Yağış sensoru", lock: "Mərkəzi qapanma", ac: "Kondisioner", leather: "Dəri salon",
        xenon: "Ksenon lampalar", rear_camera: "Arxa görüntü kamerası", shades: "Yan pərdələr",
        ventilation: "Oturacaqların ventilyasiyası", surround: "360° kamera", hud: "Head-up displey",
        front_camera: "Ön görüntü kamerası", light: "İşıq sensoru", start_stop: "Start-stop",
      } },
    { id: "vehicle_credit", label: "Kredit", kind: "credit", tier: "advanced", options: { "1": "Mümkündür" } },
    { id: "vehicle_barter", label: "Barter", kind: "barter", tier: "advanced", options: { "1": "Mümkündür" } },
  ],
  [TRANSPORT_PARTS_CATEGORY]: [
    select(PARTS_PRODUCT_FIELD, "Məhsul növü", "category", [
      [4045, "Aksesuarlar", 13], [4046, "Audio və video texnika", 14], [4044, "Avto kosmetika və kimya", 15],
      [42255, "Avtomobil üçün alətlər", 16], [7693, "Diaqnostika cihazları", 17], [4047, "Ehtiyat hissələri", 18],
      [4043, "GPS-naviqatorlar", 19], [Number(WHEELS_PRODUCT_OPTION), "Şinlər, disklər və təkərlər", 20], [4048, "Siqnalizasiyalar", 21],
      [7476, "Videoqeydiyyatçılar", 22], [4051, "Digər", 23],
    ]),
    {
      id: "wheel_kind", label: "Təkər məhsulu", kind: "wheelKind", requires: wheelsScope,
      options: { tyre: "Şinlər", rim: "Disklər", wheel: "Təkərlər", cover: "Disk qapaqları", accessory: "Aksesuar və detallar" },
    },
    { id: "tire_size", label: "Ölçü", kind: "wheelSize", requires: wheelsScope },
    { id: "tire_width", label: "Şinin eni", kind: "tyreWidth", requires: wheelsScope },
    { id: "tire_profile", label: "Profil, %", kind: "tyreProfile", requires: wheelsScope },
    { id: "rim_diameter", label: "Diametr", kind: "wheelDiameter", requires: wheelsScope },
    { id: "rim_bolt_pattern", label: "Diskin bolt aralığı", kind: "rimBoltPattern", tier: "advanced", requires: wheelsScope },
    {
      id: "tire_season", label: "Mövsüm", kind: "tireSeason", requires: wheelsScope,
      options: { winter: "Qış", summer: "Yay", "all-season": "Dörd fəsil" },
    },
    freeMake, productCondition, delivery,
  ],
  [TRANSPORT_MOTORCYCLES_CATEGORY]: [
    select(25, "Nəqliyyat növü", "category", [
      [4058, "Baqqi", 459], [4059, "Kvadrosikllar", 460], [4060, "Mopedlər", 461], [4061, "Motosikletlər", 462],
      [46544, "Qolf karlar", 463], [4062, "Skuterlər", 464], [4063, "Digər", 465],
    ]),
    select(26, "Marka", "make", [[4089, "BMW", 477], [4090, "Honda", 516], [4093, "Suzuki", 595], [4094, "Yamaha", 618]]),
    model, year, condition, { ...mileage, id: 28 }, { ...engine, id: 27 },
  ],
  "61": [
    select(29, "Nəqliyyat növü", "category", [[37787, "Yük maşınları", 625], [37786, "Qoşqular", 626]]),
    { id: 30, label: "Kuzov növü", kind: "truckBody", requires: { id: 29, value: "37787" } },
    freeMake, { ...year, id: 32 }, condition, { ...mileage, id: 33 }, { ...engine, id: 31 },
  ],
  "62": [
    select(34, "Texnika növü", "category", [
      [7697, "Traktorlar", 627], [7698, "Kombaynlar", 628], [7699, "Köməkçi qoşqular", 629],
      [7700, "Kultivatorlar", 630], [7701, "Motobloklar", 631], [7702, "Digər texnika", 632],
    ]),
    { ...freeMake, id: 35 }, { ...year, id: 36 }, condition, { ...mileage, id: 37 },
  ],
  "58": [
    select(22, "Texnika növü", "category", [
      [4065, "Avtokranlar", 382], [37788, "Buldozerlər", 383], [37864, "Çəngəlli yükləyicilər", 384],
      [37827, "Qreyderlər", 385], [4068, "Ekskavatorlar", 386], [37855, "Tikinti yükləyiciləri", 387],
      [37852, "Vərdənələr", 388], [4070, "Digər", 389],
    ]),
    select(23, "Marka", "make", [[7410, "JCB", 417], [7406, "Belarus", 391], [4086, "Kamaz", 420], [4077, "Volvo", 451]]),
    year, condition, { ...mileage, id: 24 },
    { id: "work_hours", label: "İşləmə saatı", kind: "workHours", tier: "advanced", range: { unit: "saat", integer: true } },
  ],
  "60": [],
  "63": [
    select(38, "Texnika növü", "category", [
      [4052, "Hidrosikllar", 633], [4053, "Ehtiyat hissələri və aksesuarlar", 634], [4054, "Katerlər və yaxtalar", 635],
      [4055, "Mühərrikli qayıqlar", 636], [4056, "Hava qayıqları", 637], [4057, "Digər", 638],
    ]),
    condition,
    { id: "vessel_length", label: "Uzunluq, m", kind: "vesselLength", tier: "advanced", range: { unit: "m" } },
    { id: "vessel_power", label: "Mühərrikin gücü, a.g.", kind: "vesselPower", tier: "advanced", range: { unit: "a.g." } },
  ],
  "64": [
    select(39, "Marka", "make", [[37766, "Mercedes-Benz", 662], [37756, "Hyundai", 649], [37762, "Kia", 657], [37777, "Toyota", 674]]),
    year, condition,
    select(40, "Yanacaq növü", "fuel", [[37779, "Benzin", 679], [37780, "Dizel", 680], [37782, "Elektro", 681], [37783, "Hibrid", 682], [37781, "Qaz", 683]], "advanced"),
    mileage, engine,
    { id: "seat_count", label: "Oturacaq sayı", kind: "seatCount", tier: "advanced", range: { integer: true, minimum: 1 } },
  ],
};

export function isTransportCategory(categoryId?: string): boolean {
  return categoryId !== undefined && Object.hasOwn(transportFields, categoryId);
}

export function getTransportFilterFields(categoryId?: string, officialOptions?: TransportOptionCatalog): readonly TransportFilterField[] {
  if (!categoryId || !isTransportCategory(categoryId)) return [];
  const fields = [intent, ...transportFields[categoryId]];
  // Named options exist only in the client. Never invent numeric seller-form IDs.
  const withVariants = categoryId !== TRANSPORT_CARS_CATEGORY ? fields : fields.map(field => {
    if (field.kind === "fuel") return { ...field, options: { ...field.options, hydrogen: "Hidrogen", diesel_hybrid: "Dizel-hibrid" } };
    if (field.kind === "transmission") return { ...field, options: { ...field.options, dht: "Avtomat (DHT)" } };
    return field;
  });
  if (!officialOptions) return withVariants;
  return withVariants.map(field => typeof field.id === "number" && officialOptions[field.id]
    ? { ...field, options: { ...field.options, ...officialOptions[field.id] }, hasOfficialOptions: true }
    : field);
}
