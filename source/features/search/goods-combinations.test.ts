import assert from "node:assert/strict";
import { test } from "node:test";
import { filtersToQuery, parseFilters, searchParamsRecord } from "./filter-url";
import { getListingResults } from "./listing-results";
import { getLocalSamples } from "./local-samples";

// Each pair of titles exercises both branches of an OR. Near misses retain
// one of the selected attributes so that a dropped criterion changes the IDs.
type Scenario = [ids: number[], query: Record<string, string>, first: string, second: string, ...misses: string[]];
const goods: Scenario[] = [
  [[6], { adx_wedding_item: "dress,veil", adx_delivery_fee: "free" }, "Gəlinlik", "Duvaq", "Xonça"],
  [[8], { adx_stationery: "folder,board", adx_delivery_fee: "free" }, "Sənəd qovluğu", "Yazı lövhəsi", "Zımbalayıcı"],
  [[34,36,21,49], { adx_delivery_method: "pickup,regions", adx_delivery_fee: "free" }, "Ünvandan götürmə", "Bölgələrə çatdırılma", "Kuryer"],
  [[17,45], {}, "Şahmat dəsti", "Səyahət çantası"],
  [[111,138], { adx_fabric: "cotton,wool", adx_goods_color: "blue" }, "Mavi pambıq köynək", "Göy yun palto", "Qara yun palto", "Göy ipək köynək"],
  [[112], { adx_fragrance: "wood,citrus", rdx_volume_ml: "30~50" }, "Sitrus ətri 30 ml", "Odunsu 50 ml", "Sitrus 51 ml", "Floral 50 ml"],
  [[113], { adx_watch_movement: "quartz,automatic", rdx_dial_mm: "40~42" }, "Kvars, korpus diametri 40 mm", "Avtomatik saat, siferblat diametri 42 mm", "Kvars 42 mm"],
  [[114], { adx_goods_color: "red,black", adx_fabric: "leather" }, "Qara təbii dəri çanta", "Qırmızı təbii dəri kəmər", "Qara süni dəri çanta"],
  [[115], { aform_8: "1", adx_delivery_fee: "free" }, "Qoruyucu qab", "Çanta"],
  [[116], { alost_kind: "keys,bag", alost_place: "metro" }, "Metroda açar", "Metroda çanta", "Taksidə çanta", "Metroda bank kartı"],
  [[117], { adx_loading: "front,top", rdx_laundry: "6~8" }, "Paltaryuyan, öndən yükləmə, 8 kq", "Paltaryuyan, üstdən yükləmə, 6 kq", "Paltaryuyan, öndən yükləmə, 9 kq", "Paltaryuyan 8 kq"],
  [[118,140,144], { adx_base_material: "wood,metal", adx_bed_capacity: "double" }, "İkinəfərlik taxta çarpayı", "2 nəfərlik metal çarpayı", "Birnəfərlik metal çarpayı", "İkinəfərlik MDF çarpayı"],
  [[119,122,123], { adx_tool_source: "battery,mains", adx_delivery_fee: "free" }, "Şarjlı model", "Simli model", "Günəş enerjisi"],
  [[120,126], { adx_vessel: "glass,ceramic", adx_delivery_fee: "free" }, "Şüşə qab", "Keramika qab", "Plastik qab"],
  [[121], { adx_base_material: "wood,metal", adx_delivery_fee: "free" }, "Taxta rəf", "Metal rəf", "Plastik rəf"],
  [[124], { adx_fabric: "cotton,silk", adx_bed_capacity: "single" }, "Birnəfərlik pambıq dəst", "1 nəfərlik ipək dəst", "İkinəfərlik ipək dəst"],
  [[125], { adx_fabric: "wool,silk", adx_rug_dimensions: "large" }, "Yun xalça 2×3 m", "İpək xalça 200 x 300 sm", "Yun xalça 3×4 m"],
  [[127], { adx_detergent: "gel,powder", rdx_volume_ml: "300~500" }, "Gel 300 ml", "Yuyucu toz 500 ml", "Gel 299 ml"],
  [[128], { adx_coffee: "bean,ground", adx_delivery_fee: "free" }, "Dənəli qəhvə", "Üyüdülmüş kofe", "Həll olan qəhvə"],
  [[129,130], { rdx_wheel_inch: "26~28", adx_delivery_fee: "free" }, "Velosiped 26 düym", "Velosiped 27,5 düym", "Velosiped 29 düym"],
  [[131], { adx_coin_material: "silver,gold", adx_delivery_fee: "free" }, "Gümüş sikkə", "Qızıl sikkə", "Qızıl rəngli sikkə"],
  [[132], { adx_sound: "electric,acoustic", adx_delivery_fee: "free" }, "Elektrik gitara", "Akustik gitara", "Rəqəmsal piano"],
  [[133], { adx_book_language: "az,tr", rdx_page_count: "60~90" }, "Azərbaycanca 60 səhifə", "Türkcə 90 səhifə", "Rusca 80 səhifə", "Türkcə 91 səhifə"],
  [[134], { rdx_tent_size: "2~3", adx_delivery_fee: "free" }, "2 nəfərlik çadır", "3 nəfərlik çadır", "4 nəfərlik çadır"],
  [[135], { rform_125: "25~30" }, "25 yaş", "30 yaş", "31 yaş"],
  [[136], { adx_ticket_format: "digital,paper" }, "Elektron bilet", "Kağız bilet", "Bilet"],
  [[137], { adx_toy_transport: "train,car", adx_base_material: "wood" }, "Taxta oyuncaq qatar", "Taxta oyuncaq maşın", "Plastik oyuncaq qatar"],
  [[139], { adx_subject: "math,physics", rdx_grade: "7~8" }, "Riyaziyyat 7-ci sinif", "Fizika 8-ci sinif", "Fizika 9-cu sinif"],
  [[141,145], { adx_goods_color: "blue,black", rdx_wheel_count: "4~4" }, "Mavi 4 təkərli", "Qara 4 təkər", "Qara 3 təkərli"],
  [[142], { adx_ride_drive: "pedal,battery", adx_goods_color: "red" }, "Qırmızı pedallı", "Qırmızı elektrikli", "Mavi pedallı"],
  [[143], { adx_chair_feature: "fold,tray", adx_base_material: "wood" }, "Taxta qatlanan stul", "Taxta stul, çıxarılan nimçə", "Metal qatlanan stul"],
  [[146], { adx_seat_mount: "isofix,belt", adx_seat_direction: "rear" }, "ISOFIX üzü arxaya", "Avtomobil kəməri ilə üzü arxaya", "ISOFIX üzü irəli"],
  [[147], { adx_hygiene_features: "folding,thermometer", adx_delivery_fee: "free" }, "Qatlanan vanna", "Termometr ilə vanna", "Uşaq vannası"],
  [[148], { adx_vessel: "glass,plastic", rdx_volume_ml: "100~200" }, "Şüşə 100 ml", "Plastik 200 ml", "Plastik 250 ml"],
  [[149], { adx_carrier_kind: "sling,hip", adx_fabric: "cotton" }, "Pambıq slinq", "Pambıq bel oturacağı", "İpək slinq"],
  [[150], { adx_playpen_kind: "bed,folding", adx_goods_color: "white" }, "Ağ çarpayı-manej", "Ağ qatlanan manej", "Qara qatlanan manej"],
  [[151], { adx_playground_kind: "slide,swing", adx_base_material: "plastic" }, "Plastik sürüşkən", "Plastik yelləncək", "Taxta yelləncək"],
  [[152], { adx_child_textile: "blanket,pillow", adx_fabric: "wool" }, "Yun yorğan", "Yun yastıq", "Pambıq yorğan"],
  [[153], { adx_child_misc: "mat,bag", adx_delivery_fee: "free" }, "Oyun xalçası", "Ana çantası", "Uşaq monitoru"],
  [[22,50], { adx_animal_sex: "female" }, "Dişi quş", "Pişik dişidir", "Erkək quş"],
  [[154], { adx_bird_species: "parrot,pigeon", adx_animal_sex: "male" }, "Erkək tutuquşu", "Erkək göyərçin", "Dişi göyərçin"],
  [[155,158], { adx_animal_sex: "female", adx_pet_vaccine: "yes" }, "Dişi peyvəndli", "Dişi peyvəndi var", "Dişi peyvəndli deyil", "Erkək peyvəndli"],
  [[156], { adx_feed_form: "wet,dry", adx_delivery_fee: "free" }, "Quru yem", "Yaş pişik yemi", "Yem qabı"],
  [[157], { adx_tank_shape: "round,rectangle", rdx_aquarium_litres: "50~80" }, "Yumru 50 litr", "Düzbucaqlı 80 l", "Yumru 50 l/saat"],
  [[159], { adx_farm: "sheep,goat", adx_animal_sex: "female" }, "Dişi qoyun", "Dişi keçi", "Erkək keçi"],
  [[160], { adx_rabbit_breed: "rex,angora", adx_animal_sex: "male" }, "Erkək reks", "Erkək angora", "Dişi angora"],
  [[161], { adx_rodent_species: "hamster,guinea", adx_animal_sex: "male" }, "Erkək hamster", "Erkək dəniz donuzu", "Dişi hamster"],
  [[162], { adx_horse_breed: "karabakh,dilbaz", adx_animal_sex: "male" }, "Erkək Qarabağ atı", "Erkək Dilbaz atı", "Dişi Qarabağ atı"],
  [[163], { adx_turtle_type: "aquatic,land", adx_animal_sex: "male" }, "Erkək su tısbağası", "Erkək quru tısbağası", "Dişi su tısbağası"],
  [[164], { adx_other_pet: "snail,hedgehog" }, "İlbiz", "Kirpi", "Gekkon"],
];

const specialties: Scenario[] = [
  [[10,38], { adx_construction_type: "tools,electrical", adx_sale_lot: "bulk" }, "Topdan drel", "Topdan kabel", "Pərakəndə kabel", "Topdan sement"],
  [[11,39], { adx_pet_for: "dog,cat", adx_feed_form: "dry" }, "İt üçün quru yem", "Pişik üçün quru yem", "Quş üçün quru yem", "Pişik üçün yaş yem"],
  [[12,40,27,55], { adx_grocery_type: "dairy,nuts", adx_sale_lot: "retail" }, "Pərakəndə pendir", "Pərakəndə fındıq", "Pərakəndə bal", "Topdan pendir"],
  [[13,41], { adx_equipment_use: "restaurant,office", adx_equipment_deal: "rent" }, "Restoran sobası icarəyə verilir", "Ofis avadanlığı icarəyə verilir", "Ofis avadanlığı satılır"],
  [[15,43], { adx_apparel_for: "women,men", adx_apparel_size: "m", adx_goods_color: "white" }, "Qadın köynəyi ağ M ölçü", "Kişi köynəyi ağ M ölçü", "Kişi köynəyi ağ L ölçü", "Qadın köynəyi qara M ölçü"],
  [[16,44], { adx_beauty_type: "fragrance,hair", rdx_volume_ml: "30~50" }, "Qadın ətri 30 ml", "Şampun 50 ml", "Ətirsiz üz kremi 50 ml", "Şampun 51 ml"],
  [[19,47], { adx_outlet_reason: "display,stock", rdx_outlet_discount: "20~50" }, "Vitrin nümunəsi 20% endirim", "Stok qalığı 50% endirim", "Stok qalığı 20% pambıq", "Vitrin nümunəsi 55% endirim"],
  [[23,51], { adx_enterprise_type: "dining,shop", adx_enterprise_assets: "stock" }, "Kafe mal qalığı ilə", "Mağaza mal qalığı daxil", "Kafe mal qalığı daxil deyil", "Ferma mal qalığı ilə"],
  [[24,52], { adx_medical: "posture,thermometer", adx_medical_setting: "home" }, "Ev üçün qamət korrektoru", "Ev üçün termometr", "Klinika üçün termometr"],
  [[25,53], { adx_jewel_type: "ring,earrings", adx_gold_fineness: "585", rdx_jewel_weight: "2~3" }, "585 əyarlı sırğa 2,4 qramdır", "585 əyar üzük 3 q", "Üzük 585 AZN 3 q", "585 əyar üzük 4 q", "585 əyar sep 2 q"],
  [[26,54], { adx_venue_type: "cafe,restaurant", adx_cuisine: "local", rdx_venue_capacity: "20~50" }, "Kafe 20 yerlik milli mətbəx", "Restoran 50 nəfərlik milli mətbəx", "Restoran 60 nəfərlik milli mətbəx", "Kafe 20 yerlik türk mətbəxi"],
  [[28], { adx_recreation: "bikes,electric", rdx_wheel_inch: "20~26" }, "Velosiped 26 düym", "Elektrikli skuter 20 düym", "Velosiped 29 düym"],
];

const cities = [{ id: 3, title: "Şəki" }, { id: 4, title: "Quba" }, { id: 5, title: "Lənkəran" }];
const forms = [
  { id: 8, type: "checkbox", title: "Yeni" },
  { id: 125, type: "field", title: "Yaş" },
];

for (const [ids, query, first, second, ...misses] of [...goods, ...specialties]) {
  for (const id of ids) test(`category ${id} combines its own fields, seller and either city in results and counts`, async t => {
    const category = String(id);
    const applied = parseFilters({ category, ...query, seller: "individual" });
    const params = new URLSearchParams(filtersToQuery(new URLSearchParams(), applied));
    for (const [key, expected] of Object.entries(query)) assert.equal(params.get(key), expected, key);
    const filters = parseFilters(searchParamsRecord(params));

    const product = (id: number, title: string, city_id = 3) => ({
      id, title, city_id, ownership_id: null, ad_type: "offer", category_id: category,
      fields: [{ field_id: 8, value: true }], description: query.adx_delivery_fee ? "Pulsuz çatdırılma" : "",
    });
    const data = [
      product(1, first), product(2, second, 4), product(3, first, 5),
      { ...product(4, second), ownership_id: undefined },
      ...misses.map((title, i) => product(10 + i, title)),
    ];
    if (query.adx_delivery_fee) data.push({ ...product(5, first), description: "Çatdırılma ödənişlidir" });
    if (query.aform_8) data.push({ ...product(6, second), fields: [{ field_id: 8, value: false }] });

    t.mock.method(globalThis, "fetch", async (url: string | URL) => {
      const path = new URL(url).pathname;
      if (path.endsWith("/places/cities")) return Response.json({ success: true, data: cities });
      if (path.endsWith("/form-elements/inputs")) return Response.json({ data: { form_elements: forms } });
      assert(path.endsWith("/listings/products"), path);
      return Response.json({ success: true, data });
    });
    const locations = ["Şəki", "Quba"];
    const result = await getListingResults("", filters, locations);
    assert.deepEqual(result.items.map(item => item.id), ["1", "2"]);
    assert.equal(result.count, 2);
    assert.equal((await getListingResults("", filters, locations, { countOnly: true })).count, 2);
  });
}

test("specialty filters include the relevant local sample IDs and exclude misleading matches", async t => {
  if (!getLocalSamples().length) return t.skip("local samples disabled");
  t.mock.method(globalThis, "fetch", async () => Response.json({ success: true, data: [] }));
  const examples: Array<[string, Record<string, string>, string[]]> = [
    ["43", { adx_apparel_size: "m", adx_fabric: "linen", adx_goods_color: "white" }, ["sample-43-1"]],
    ["44", { adx_beauty_type: "fragrance", rdx_volume_ml: "50~50" }, []],
    ["44", { adx_beauty_type: "face", rdx_volume_ml: "50~50" }, ["sample-44-1"]],
    ["51", { adx_enterprise_type: "dining", adx_enterprise_assets: "equipment" }, ["sample-51-1"]],
    ["53", { adx_gold_fineness: "585", rdx_jewel_weight: "1.8~2.4" }, ["sample-53-1", "sample-53-2"]],
    ["143", { adx_chair_feature: "tray", price_to: "110" }, ["sample-143-1"]],
  ];
  for (const [category, query, expected] of examples) {
    const result = await getListingResults("", parseFilters({ category, ...query }), []);
    assert.deepEqual(result.items.map(item => item.id), expected, category);
    assert.equal(result.count, expected.length);
  }
});
