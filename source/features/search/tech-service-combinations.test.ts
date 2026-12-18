import assert from "node:assert/strict";
import { test } from "node:test";
import type { ListingProduct } from "@/features/listings/api";
import { filtersToQuery, parseFilters, searchParamsRecord } from "./filter-url";
import { getListingResults } from "./listing-results";

type Ad = string | (Partial<ListingProduct> & { title: string });
const details = (ad: Ad) => typeof ad === "string" ? { title: ad } : ad;
const field = (title: string, field_id: number, value: string | number) => ({ title, fields: [{ field_id, value }] });
const starts_at = "2099-04-03T11:00:00+04:00", ends_at = "2099-04-03T12:00:00+04:00";
const slot = { asrv_slot: Date.parse(starts_at) + "-" + Date.parse(ends_at) };
const booked = { service_slots: [{ starts_at, ends_at, available: false }] };

// Two independent matches (one per alternative), then ads that meet only
// part of the request. Keep expectations independent of the facet readers.
function check(categories: number[], picks: Record<string, string>, first: Ad, second: Ad, ...excluded: Ad[]) {
  for (const id of categories) test(`category ${id}: combined filters select both alternatives and reject partial matches`, async t => {
    const category = String(id);
    const input = { category, type: "offer", seller: "individual", price_from: "100", price_to: "200", ...picks };
    const url = new URLSearchParams(filtersToQuery(new URLSearchParams(), parseFilters(input)));
    for (const [key, value] of Object.entries(input)) assert.equal(url.get(key), value, key);
    const filters = parseFilters(searchParamsRecord(url));
    const base = details(first);
    const ads: Ad[] = [
      { ...base, price: 100 }, { ...details(second), price: 200 }, ...excluded,
      { ...base, price: 99 }, { ...base, price: 201 }, { ...base, city_id: 2 },
      { ...base, ownership_id: undefined }, { ...base, ad_type: input.type.includes("wanted") ? "lost" : "wanted" },
    ];
    const rows = ads.map((ad, index) => ({
      id: index + 1, id_slug: "fixture-" + index, category_id: id, price: 150, image: "",
      ad_type: "offer", ownership_id: null, city_id: 1,
      service_slots: [{ starts_at, ends_at, available: true }], ...details(ad),
    }));
    // Exercise the real mapper, listing path and count path without network I/O.
    t.mock.method(globalThis, "fetch", async (request: string) => {
      const { pathname, searchParams } = new URL(request);
      if (pathname.endsWith("/places/cities")) return Response.json({ success: true, data: [
        { id: 1, title: "Qax" }, { id: 2, title: "Şəki" },
      ] });
      if (pathname.endsWith("/form-elements/inputs")) return new Response(null, { status: 404 });
      assert(pathname.endsWith("/listings/products"), pathname);
      assert.equal(searchParams.get("category_id"), category);
      assert(![...searchParams.keys()].some(key => key.startsWith("attrs[")));
      const from = Number(searchParams.get("price_from") ?? 0), to = Number(searchParams.get("price_to") ?? Infinity);
      return Response.json({ success: true, data: rows.filter(row => Number(row.price) >= from && Number(row.price) <= to) });
    });
    const result = await getListingResults("", filters, ["Qax"]);
    assert.deepEqual(result.items.map(item => item.id), ["1", "2"]);
    assert.equal(result.count, 2);
    const preview = await getListingResults("", filters, ["Qax"], { countOnly: true });
    assert.equal(preview.count, 2);
    assert.deepEqual(preview.items, []);

    const alternatives = Object.entries(picks).find(([, value]) => value.includes(","));
    assert(alternatives);
    const [key, values] = alternatives;
    for (const [index, value] of values.split(",").entries()) {
      url.set(key, value);
      const narrowed = parseFilters(searchParamsRecord(url));
      const single = await getListingResults("", narrowed, ["Qax"]);
      assert.deepEqual(single.items.map(item => item.id), [String(index + 1)], key + "=" + value);
      assert.equal(single.count, 1);
    }
  });
}

check([2, 30], { adx_topic: "phone-cases", adx_phone_accessory: "stylus,glass", ael_delivery: "var" },
  "Apple Pencil. Çatdırılma var", "Ekran qoruyucusu. Çatdırılma var", "Telefon qabı. Çatdırılma var", "Stilus. Çatdırılma yoxdur");
check([5, 33, 65], { ael_brand: "samsung,xiaomi", ael_storage: "128-gb", adx_mobile_network: "5g" },
  "Samsung Galaxy S21 128 GB 5G", "Xiaomi 13 128 GB 5G", "iPhone 14 128 GB 5G", "Samsung 256 GB 5G", "Xiaomi 128 GB 4G");
check([7, 35, 69], { ael_brand: "asus,lenovo", ael_ram: "16-gb", adx_drive_type: "ssd" },
  "ASUS 16 GB RAM 256 GB SSD", "Lenovo 16 GB RAM 512 GB SSD", "Dell 16 GB RAM SSD", "ASUS 8 GB RAM SSD", "Lenovo 16 GB RAM HDD");
check([9, 37], { adx_appliance_type: "3894", adx_fridge_layout: "side,french", rdx_capacity: "300~500" },
  "Side-by-side soyuducu 300 litr", "French Door soyuducu 500 l", "Mini soyuducu 400 litr", "Side-by-side soyuducu 550 l");
check([66], { audio_type: "headphones,speakers", adx_bluetooth_version: "5-3" },
  "Qulaqlıq Bluetooth 5,3", "Dinamik Bluetooth 5.3", "Mikrofon Bluetooth 5.3", "Qulaqlıq Bluetooth 5.3 dəstəyi yoxdur");
check([67], { ael_type: "monitorlar-ve-ekranlar", ael_panel: "ips,oled", ael_refresh: "144-hz" },
  "Monitor IPS 144 Hz", "OLED monitor 144 Hz", "VA monitor 144 Hz", "IPS monitor 60 Hz");
check([68], { ael_brand: "logitech,asus", rdx_mouse_dpi: "8000~12000" },
  "Logitech siçan 8000 DPI", "ASUS mouse 400–12000 DPI", "HP mouse 10000 DPI", "ASUS mouse 16000 DPI");
check([70], { ael_platform: "playstation-5,xbox-series-x", adx_console_format: "home" },
  "PlayStation 5 stasionar konsol", "Xbox Series X stasionar konsol", "PS4 stasionar konsol", "PS5 oyunları");
check([71], { ael_operator: "azercell,bakcell", tel_prefix: "50", tel_digits: "7?7" },
  "050 707 01 01 · Azercell", "050 717 02 02 · Bakcell", "050 727 03 03 · Nar", "055 747 07 07 · Bakcell", "050 770 04 04 · Azercell");
check([72], { ael_type: "televizorlar", ael_brand: "lg,samsung", ael_resolution: "4k" },
  "LG televizor 4K", "Samsung televizor 4K", "Sony televizor 4K", "LG televizor Full HD");
check([73], { ael_type: "routerler,modemler", adx_wifi_band: "high" },
  "Router 5 GHz", "Modem 5 GHz", "Server 5 GHz", "Router 2.5 GHz");
check([74], { ael_type: "printerler", adx_printer_functions: "scan,fax", ael_printtype: "lazer" },
  "Lazer printer skaner", "Laser printer faks", "Inkjet printer faks", "Lazer printer", "Lazer skaner");
check([75], { adx_lens_mount: "efs,rf", adx_memory_card: "sd" },
  "Canon EF-S fotoaparat SD", "Canon RF fotoaparat SD", "Canon EF fotoaparat SD", "Canon RF fotoaparat microSD");
check([76], { ael_brand: "samsung,xiaomi", adx_watch_compatibility: "android" },
  "Samsung saat Android ilə uyğun", "Xiaomi saat Android dəstəyi", "Huawei saat Android dəstəyi", "Samsung saat Android ilə uyğun deyil");
check([77], { adx_desktop_form: "mini,aio", ael_ram: "8-gb" },
  "Mini PC 8 GB RAM", "Monoblok 8 GB RAM", "Sistem bloku 8 GB RAM", "Monoblok 4 GB RAM");
check([78], { ael_type: "plansetler", adx_os: "ios,android", ael_storage: "128-gb" },
  "iPad iPadOS 128 GB", "Android planşet 128 GB", "Fire OS planşet 128 GB", "Android planşet 64 GB");

check([4], { type: "offer,wanted" }, "Təmir xidməti", { title: "Usta axtarıram", ad_type: "wanted" });
check([32], { asrv_condition: "1,0", asrv_delivery: "1" },
  "Tam yeni. Çatdırılma var", "İşlənmiş. Çatdırılma var", "Çatdırılma var", "Tam yeni. Çatdırılma yoxdur");
check([85], { asrv_type: "4039,38738", asrv_condition: "1" },
  field("Restoran üçün qril", 8, 1), field("Soyuducu avadanlığı", 8, 1), field("Kassa proqramı", 8, 1), field("Soyuducu vitrin", 8, 0));
check([86], { adx_camera_storage: "cloud,dvr", asrv_installation: "yes" },
  "Kamera, bulud yaddaşı. Quraşdırma var", "DVR kamera. Quraşdırma var", "HDD kamera. Quraşdırma var", "DVR kamera. Quraşdırma yoxdur");
check([87], { asrv_type: "7639", asrv_renovation: "cosmetic,capital", ...slot },
  "Mənzilin kosmetik təmiri", "Ofisin kapital təmiri", "Mənzil təmiri", { title: "Kosmetik təmir", ...booked });
check([88], { asrv_equipment: "phone,printer", asrv_onsite: "yes" },
  "Telefon təmiri. Ünvana gəlirəm", "Printer təmiri. Evə gəlirəm", "Kombi təmiri. Evə gəlirəm", "Printer təmiri. Evə gəlmirəm");
check([89], { asrv_period: "daily,monthly", asrv_deposit: "none" },
  "Günlük avtomobil icarəsi, depozitsiz", "Aylıq avtomobil icarəsi. Depozit yoxdur", "Saatlıq depozitsiz", "Günlük, depozit var");
check([90], { asrv_type: "construction,generator", asrv_period: "daily" },
  "Günlük tikinti avadanlığı", "Günlük generator", "Günlük proyektor", "Aylıq generator");
check([91], { asrv_type: "logo,print", ...slot },
  "Loqo dizaynı", "Vizitka çapı", "Korporativ üslub", { title: "Loqo dizaynı", ...booked });
check([92], { asrv_type: "website,mobile-app", ...slot },
  "Vebsayt hazırlanması", "Mobil tətbiq hazırlanması", "Şəbəkə xidməti", { title: "Mobil tətbiq hazırlanması", ...booked });
check([93], { asrv_type: "40747,40751", ...slot },
  field("Yükdaşıma", 91, 40747), field("Kuryer", 91, 40751), field("Kuryer", 92, 40751), { ...field("Kuryer", 91, 40751), ...booked });
check([94], { asrv_type: "english,accounting", asrv_channel: "online", asrv_format: "group" },
  "İngilis dili, onlayn qrup dərsi", "1C kursu, onlayn qrup dərsi", "Alman dili, onlayn qrup dərsi",
  "İngilis dili, əyani qrup dərsi", "İngilis dili, onlayn fərdi dərs");
check([95], { asrv_type: "repair,assembly", asrv_onsite: "yes" },
  "Mebel təmiri. Evə gəlirəm", "Mebel yığılması. Ünvana gəlirəm", "Mebel bərpası. Evə gəlirəm", "Mebel təmiri. Evə gəlmirəm");
check([96], { asrv_type: "42339,42338", ...slot },
  field("Diaqnostika", 92, 42339), field("Texniki xidmət", 92, 42338), field("Texniki xidmət", 91, 42338), { ...field("Diaqnostika", 92, 42339), ...booked });
check([97], { asrv_type: "home,carpet", ...slot },
  "Mənzil təmizliyi", "Xalça yuma", "Ofis təmizliyi", "Xalça yuma xidməti göstərilmir", { title: "Xalça yuma", ...booked });
check([98], { asrv_type: "camera,heating", asrv_warranty: "yes" },
  "CCTV quraşdırılması. 1 il zəmanət", "Kombi montajı. Zəmanət verilir", "GPS. Zəmanət verilir", "Kombi montajı. Zəmanət verilmir");
check([99], { asrv_type: "tax,bookkeeping", asrv_channel: "online" },
  "Onlayn vergi məsləhəti", "Onlayn mühasibat uçotu", "Onlayn kadr uçotu", "Vergi xidmətləri, onlayn ödəniş");
check([100], { asrv_type: "dj,music", asrv_event: "birthday" },
  "Ad günü üçün DJ", "Ad günü üçün canlı musiqi", "Ad günü üçün dekor", "Toy üçün DJ");
check([101], { asrv_type: "desserts,meals", asrv_delivery: "1" },
  field("Tort sifarişi", 9, 1), "Ev yeməkləri. Çatdırılma var", field("Banket", 9, 1), field("Tort. Çatdırılma var", 9, 0));
check([102], { asrv_type: "photo,drone", ...slot },
  "Foto çəkilişi", "Dron çəkilişi", "Video çəkilişi", { title: "Foto çəkilişi", ...booked });
check([103], { asrv_type: "hair,nails", asrv_onsite: "yes" },
  "Bərbər. Evə gəlirəm", "Manikür. Evə gəlirəm", "Makiyaj. Evə gəlirəm", "Manikür. Evə gəlmirəm");
check([104], { asrv_type: "child,elderly", asrv_schedule: "night" },
  "Gecə dayə xidməti", "Gecə yaşlılara qulluq", "Gecə xəstə baxımı", "Gündüz dayə xidməti");
check([105], { asrv_type: "nurse,rehabilitation", asrv_onsite: "yes" },
  "Tibb bacısı. Evə gəlirəm", "Fizioterapiya. Evə gəlirəm", "Diş həkimi. Evə gəlirəm", "Tibb bacısı. Evə gəlmirəm");
check([106], { asrv_type: "family,inheritance", ...slot },
  "Ailə hüququ", "Vərəsəlik", "Əmlak mübahisələri", { title: "Vərəsəlik", ...booked });
check([107], { asrv_type: "written,editing", asrv_certification: "notarial" },
  "Yazılı tərcümə. Notarial təsdiq", "Korrektura. Notarial təsdiq", "Şifahi tərcümə. Notarial təsdiq", "Yazılı tərcümə. Notarial təsdiq yoxdur");
check([108], { asrv_type: "motor,property", asrv_cover: "mandatory" },
  "İcbari avtomobil sığortası", "İcbari əmlak sığortası", "İcbari tibbi sığorta", "Könüllü əmlak sığortası");
check([109], { asrv_type: "53832,walking", ...slot },
  "Qruminq", "İt gəzdirmə", "Heyvan pansionatı", { title: "Qruminq", ...booked });
check([110], { asrv_type: "tailoring,handmade", ...slot },
  "Dərzi xidməti", "Sifarişlə əl işləri", "Turizm xidmətləri", { title: "Dərzi xidməti", ...booked });
