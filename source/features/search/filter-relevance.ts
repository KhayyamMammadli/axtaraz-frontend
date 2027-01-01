import type { SearchFilters } from "./api";

type Options = Readonly<Record<string, readonly string[]>>;
type Requirement = { key: string; values: readonly string[]; choices?: Options; allowEmpty?: boolean };

// A control can be backed by a local form value, an indexed facet, or text
// evidence on older listings. Keep both the UI and URL parser on the same rules.
const rules = new Map<string, Map<string, Requirement[]>>();

function group(categories: string[], ...parents: string[]) {
  return (fields: string[], values: string[], choices?: Options, allowEmpty = false) => {
    for (const category of categories) {
      const controls = rules.get(category) ?? new Map<string, Requirement[]>();
      for (const field of fields) controls.set(field, parents.map(key => ({ key, values, choices, allowEmpty })));
      rules.set(category, controls);
    }
  };
}

const phones = group(["2", "30"], "adx_topic");
phones(["adx_phone_accessory"], ["phone-cases"]);
phones(["adx_phone_part"], ["phone-parts"]);

const audio = group(["66"], "audioType", "a45");
const headphones = ["headphones", "3963"];
const speakers = ["speakers", "3957"];
const portableAudio = [...speakers, ...headphones, "microphones", "45151", "mp3-players", "3956"];
const loudspeakers = [...speakers, "home-theaters", "46625", "stereo-systems", "3960"];
audio(["adx_headphone_style"], headphones);
audio(["adx_bluetooth_version"], portableAudio);
audio(["adx_voice_assistant"], speakers);
audio(["rdx_audio_power"], loudspeakers);
audio(["adx_audio_use", "adx_protection", "rdx_runtime"], portableAudio);
audio(["adx_audio_features"], [...portableAudio, ...loudspeakers], { anc: headphones });

const components = group(["67"], "ael_type", "a48");
components(["ael_screen", "ael_panel", "ael_refresh", "ael_resolution", "rdx_response", "rdx_brightness", "adx_display_features"],
  ["monitorlar-ve-ekranlar", "7395"]);
components(["adx_drive_type"], ["sert-diskler-hdd-ssd", "7397"]);
components(["adx_ram_type"], ["operativ-yaddas-ram", "7396", "ana-platalari", "7401"]);
components(["rdx_core_count"], ["prosessorlar-cpu", "7399"]);
components(["adx_connector"], ["monitorlar-ve-ekranlar", "7395", "video-kartlar", "videokartlar", "7400", "ana-platalari", "7401"]);

const accessories = group(["68"], "ael_type", "a49");
accessories(["adx_keyboard_mechanism", "rdx_mouse_dpi"], ["klaviaturalar-ve-komputer-sicanlari", "7390"]);
accessories(["rdx_battery"], ["ups", "7423", "klaviaturalar-ve-komputer-sicanlari", "7390"]);
accessories(["rdx_charging_power"], ["kabeller-ve-adapterlar", "7391", "ups", "7423"]);

const games = group(["70"], "ael_type", "a51");
games(["adx_console_format", "ael_storage", "adx_wireless", "adx_optical_drive", "rdx_frames", "adx_definition"], ["oyun-konsollari", "3970"]);
games(["ael_platform"], ["oyun-konsollari", "3970", "konsollar-ucun-oyunlar", "3971", "aksesuarlar", "7428", "oyun-hesablari", "7427"]);

const television = group(["72"], "ael_type", "a55");
television(["ael_panel", "ael_resolution", "ael_smart", "ael_screen", "adx_display_features", "rdx_frequency", "adx_wireless", "rdx_hdmi_count", "adx_tv_os", "rdx_audio_power"], ["televizorlar", "25784"]);

const network = group(["73"], "ael_type", "a60");
const routers = ["routerler", "41337", "modemler", "41336", "giris-noqteleri", "41338"];
network(["rdx_lan_ports"], [...routers, "kommutatorlar", "41342", "serverler", "41343"]);
network(["ael_wifi", "adx_wifi_band"], [...routers, "sebeke-adapterleri", "41341", "siqnal-guclendiricileri-ve-antenler", "41340"]);
network(["adx_network_protocol"], [...routers, "sebeke-avadanligi-aksessuarlari", "41346"]);

const printing = group(["74"], "ael_type", "a61");
printing(["adx_printer_functions", "ael_printtype", "ael_duplex", "rdx_print_speed"], ["printerler", "3978"]);
printing(["adx_paper"], ["printerler", "3978", "suret-cixardan-ve-skanerler", "3977"]);
printing(["adx_office_device"], ["diger", "3980"]);

const cameras = group(["75"], "ael_type", "a62");
cameras(["adx_viewfinder", "adx_memory_card", "adx_sensor_format", "adx_definition", "adx_wireless", "rdx_camera_mp"], ["fotoaparatlar", "3982"]);
cameras(["adx_lens_mount", "adx_stabilizer", "ael_camerasystem"], ["fotoaparatlar", "3982", "linzalar", "3984"]);

const watches = group(["76"], "ael_type", "a63");
watches(["adx_watch_compatibility", "adx_features", "rdx_runtime", "rdx_battery", "rdx_diagonal", "adx_display_panel", "adx_wireless", "adx_protection", "adx_watch_case"],
  ["smart-saatlar", "22542", "smart-qolbaqlar", "22543"]);

const tablets = group(["78"], "ael_type", "a66");
tablets(["adx_sim_format", "adx_features", "rdx_camera_mp", "ael_sim", "ael_ram", "rdx_frequency", "adx_os"], ["plansetler", "3975"]);
tablets(["adx_definition", "ael_storage", "ael_connection", "adx_display_panel", "rdx_battery", "rdx_diagonal", "adx_connector"],
  ["plansetler", "3975", "elektron-kitablar", "3976"]);

// Form 105 is the published household appliance type. Older category paths
// lack this form, so their text-derived types use the same option identifiers.
const appliances = group(["117", "37", "9"], "aform_105", "a105", "adx_appliance_type");
const fridge = "3894", washer = "3889", dryer = "45547", dishwasher = "3893", airConditioner = "3895", vacuum = "3888";
const laundry = [washer, dryer];
const cooling = [fridge, airConditioner];
const major = [...cooling, ...laundry, dishwasher];
const ovens = ["3891", "34629", "34628"];
appliances(["rdx_capacity"], [fridge, ...ovens, "7628", "34728", "34671", "7687", "7686", "34627", "38103"]);
appliances(["adx_energy"], [...major, ...ovens, "7657", "3892", vacuum]);
appliances(["adx_fridge_layout", "adx_cooling"], [fridge]);
appliances(["rdx_height", "rdx_width"], [...major, ...ovens, "7657", "3892", "34627"]);
appliances(["rdx_laundry", "adx_loading"], laundry);
appliances(["rdx_spin"], [washer]);
appliances(["adx_dishwasher_size", "rdx_place_settings"], [dishwasher]);
appliances(["rdx_noise"], [...major, vacuum, "7657", "38103", "34725"]);
appliances(["rdx_btu"], [airConditioner]);
appliances(["rdx_room_size"], [airConditioner, "3896", "38103"]);
appliances(["rdx_suction"], [vacuum]);
appliances(["adx_appliance_features"], [...major, vacuum, ...ovens], {
  inverter: major, drying: [...laundry, dishwasher], heating: [airConditioner], lidar: [vacuum],
  cleaning: [washer, airConditioner, ...ovens, vacuum, dishwasher],
});

const hygiene = group(["147"], "aform_132", "a132");
hygiene(["rdx_pack_count", "rdx_diaper_size", "rdx_child_weight", "rdx_child_min_weight"], ["41466"]);
hygiene(["adx_hygiene_features"], ["41465", "41466", "41467"], {
  indicator: ["41466"], folding: ["41465", "41467"], thermometer: ["41465"], removable: ["41467"],
});

const parts = group(["56"], "adx_topic");
parts(["adx_engine_part"], ["engine"]);
parts(["adx_system"], ["parts"]);
const equipment = group(["85"], "adx_topic");
equipment(["adx_software_type"], ["software"]);
equipment(["adx_equipment_detail"], ["food-machines", "industrial"], {
  doner: ["food-machines"], mixer: ["food-machines"], oven: ["food-machines"], grill: ["food-machines"], ice: ["food-machines"],
  milling: ["industrial"], laser: ["industrial"], lathe: ["industrial"], cnc: ["industrial"], line: ["industrial"],
});
group(["110"], "asrv_type", "adx_topic")(["adx_craft"], ["handmade", "tailoring", "ceremonies"], {
  portrait: ["handmade"], souvenir: ["handmade"], flowers: ["handmade"], knitting: ["handmade"],
  sewing: ["tailoring"], alterations: ["tailoring"], tent: ["ceremonies"], car: ["ceremonies"],
});

// Contextual shortcuts remain directly accessible until a native product
// choice rules them out. Opening one via the catalogue needs no second click.
function catalogGroup(category: string, parent: string, keys: string[], values: string[], choices?: Options) {
  group([category], `aform_${parent}`, `a${parent}`)(keys, values, choices, true);
}

catalogGroup("111", "94", ["adx_wedding_item"], ["3932", "3938"], {
  dress: ["3932"], shoes: ["3932"], suit: ["3938"],
});
catalogGroup("114", "103", ["adx_topic", "adx_wedding_item"], ["7384", "35702", "7381"], {
  tray: ["7384", "7381"], veil: ["35702", "7381"],
});
catalogGroup("119", "108", ["adx_topic", "adx_door_type"], ["3876", "54726", "3880"]);
catalogGroup("127", "116", ["adx_topic", "adx_cleaning_product"], ["38163", "38158", "38165"]);
catalogGroup("129", "7", ["adx_topic", "adx_electric_transport"], ["4016", "4018"]);
catalogGroup("133", "121", ["adx_topic", "adx_literature"], ["4020", "4022"]);
catalogGroup("137", "127", ["adx_topic", "adx_toy_transport"], ["41521", "41530", "41520"]);
catalogGroup("139", "129", ["adx_topic", "adx_subject", "rdx_grade"], ["7662"]);
const stringed = ["4005", "4010"], wind = ["37990", "4010"], drums = ["4009", "4010"];
catalogGroup("132", "120", ["adx_topic", "adx_instrument"], ["4005", "37990", "4008", "4009", "4010"], {
  tar: stringed, saz: stringed, oud: stringed, kamancha: ["4008", "4010"],
  drum: drums, gaval: drums, zurna: wind, flute: wind, balaban: wind,
});

const venues = ["restaurant-jobs"], transport = ["couriers"];
group(["165"], "adx_topic")(["adx_role"], [...venues, ...transport], {
  cook: venues, assistant: venues, waiter: venues, barista: venues, administrator: venues, cashier: venues,
  taxi: transport, truck: transport, driver: transport, courier: transport, motorcycle: transport, delivery: transport,
  seller: [], accountant: [],
}, true);
group(["118"], "adx_topic")(["adx_furniture_use"], ["custom", "salon", "restaurant"], {
  restaurant: ["custom", "restaurant"], salon: ["custom", "salon"], medical: ["custom", "salon"],
}, true);

// Local and indexed catalogues use different field names for the same switch.
// An unselected parent must still permit direct searches by fee or pickup.
const deliveryParents = ["ael_delivery", "asrv_delivery", "aform_9", "a9"];
function deliveryRequirements(key: string): Requirement[] | undefined {
  if (key !== "adx_delivery_fee" && key !== "adx_delivery_method") return;
  return deliveryParents.map(parent => {
    const yes = parent === "ael_delivery" ? "var" : "1";
    const no = parent === "ael_delivery" ? "yoxdur" : "0";
    return key === "adx_delivery_fee"
      ? { key: parent, values: [yes], allowEmpty: true }
      : { key: parent, values: [yes, no], choices: { city: [yes], regions: [yes], pickup: [no] }, allowEmpty: true };
  });
}

export function filterRequirement(categoryId: string | undefined, fieldKey: string, availableKeys?: readonly string[]) {
  return (deliveryRequirements(fieldKey) ?? rules.get(categoryId ?? "")?.get(fieldKey))?.find(rule => !availableKeys || availableKeys.includes(rule.key));
}

export function clearIrrelevantFilters(filters: SearchFilters) {
  const category = rules.get(filters.categoryId ?? "");
  const requirementsByField = new Map(category);
  for (const key of ["adx_delivery_fee", "adx_delivery_method"]) {
    if (filters.attrs?.[key.slice(1)]?.length) requirementsByField.set(key, deliveryRequirements(key)!);
  }
  for (const [field, requirements] of requirementsByField) {
    const id = field.slice(1);
    const selections = filters.attrs?.[id];
    if (!selections && !filters.ranges?.[id]) continue;
    for (const { key, values, choices } of requirements) {
      const parent = key === "audioType" ? [filters.audioType ?? []].flat() : filters.attrs?.[key.slice(1)];
      // Old shared URLs can contain a valid specification on its own.
      if (!parent?.length) continue;
      const fits = (allowed: readonly string[]) => parent.some(value => allowed.includes(value));
      if (!fits(values)) {
        delete filters.attrs?.[id];
        delete filters.ranges?.[id];
      } else if (choices && selections) {
        const retained = selections.filter(option => !choices[option] || fits(choices[option]));
        if (retained.length) filters.attrs![id] = retained;
        else delete filters.attrs?.[id];
      }
      break;
    }
  }
}
