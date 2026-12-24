import type { PackageQuote } from "./package-match";

type AdvisorPlan = Pick<PackageQuote, "name" | "price" | "tier" | "ads" | "ids" | "days">;
export type Answers = { goals?: number[]; volume?: number; wants: number[] };

export const goals = [
  { label: "Biznesimi tanıtmaq", ids: [1], benefit: "Biznes səhifənizi yarada və elan yerləşdirə bilərsiniz." },
  { label: "İş nümunələrimi göstərmək", ids: [20, 21], benefit: "İş nümunələrinizi şəkil və videolarla göstərə bilərsiniz." },
  { label: "Müraciətləri idarə etmək", ids: [46], benefit: "Cavabsız sorğuları və hansı müraciətin satışla bitdiyini görürsünüz." },
  { label: "Məhsulları və anbarı idarə etmək", ids: [60, 61], benefit: "Məhsulları birlikdə yeniləyə və anbar qalığını izləyə bilərsiniz." },
];
export const extras: [number, string, string][] = [
  [31, "Vizit kartı", "Biznes və əməkdaş kartlarını QR kodla paylaşın."],
  [32, "Qiymət sorğuları", "Müştəri qiymət soruşur və ya ona zəng etməyinizi xahiş edir."],
  [50, "Onlayn qeydiyyat", "Müştəri xidmətə səhifənizdən yazılır."],
  [54, "İşçilər üçün ayrıca hesab", "Əməkdaşlar öz hesabları ilə səhifəni idarə edir. Adları avtomatik göstərilmir."],
  [59, "Excel-dən yükləmə", "Məhsul siyahısını bir fayldan əlavə edin."],
  [69, "Axtar.az-da qısa ünvan", "Premium və Enterprise paketlərində biznesiniz.axtar.az kimi ünvan seçə bilərsiniz. Ad yoxlanır və təsdiqdən sonra aktivləşir."],
  [70, "Mağazadan qiymətləri yeniləmək", "Mağaza proqramınız qoşulanda qiyməti orada dəyişmək kifayətdir."],
  [78, "İşçilərə ayrı icazələr", "Satıcı elanları dəyişir, maliyyə hesabatını yalnız rəhbər görür."],
  [76, "Anbar və müştəri məlumatlarını ötürmək", "Sifariş anbar proqramınıza, müraciət isə müştəri siyahınıza düşür."],
];

export function bestPackage<T extends AdvisorPlan>(options: T[], goal: number | number[], ads: number, wants: number[]) {
  const ids = (Array.isArray(goal) ? goal : [goal]).flatMap(i => goals[i].ids);
  const required = new Set([1, 9, ...ids, ...wants]);
  return options.filter(p => p.ads >= ads && [...required].every(id => p.ids.has(id)))
    .sort((a, b) => a.price - b.price || a.tier - b.tier)[0];
}

function estimate<T extends AdvisorPlan>(plans: T[], answers?: Answers) {
  if (!answers || (!answers.goals?.length && answers.volume === undefined && !answers.wants.length)) return;
  return bestPackage(plans, answers.goals ?? [], answers.volume ?? 0, answers.wants);
}

// Compare two answers against the same prices and duration.
// The difference belongs to the entire plan, never to an individual add-on.
export function advise<T extends AdvisorPlan>(plans: T[], answers: Answers, before?: Answers) {
  const match = estimate(plans, answers);
  const previous = estimate(plans, before);
  const complete = !!answers.goals?.length && !!answers.volume;
  const max = Math.max(...plans.map(plan => plan.ads));
  if (!match) {
    const empty = !answers.goals?.length && answers.volume === undefined && !answers.wants.length;
    const reason = empty ? "Məqsədlərinizi və elan sayını seçin."
      : (answers.volume ?? 0) > max ? "Bu həcm üçün fərdi təklif lazımdır. Bizimlə əlaqə saxlayın."
      : "Bu tələblərə uyğun paket tapılmadı. Bizimlə əlaqə saxlayın.";
    return { complete, reason };
  }
  const changed = previous !== undefined && previous.tier !== match.tier;
  const diff = previous && match.price - previous.price;
  const difference = diff === undefined ? "" : diff === 0 ? "Qiymət dəyişmir"
    : (diff > 0 ? "+" : "−") + Math.abs(diff) + " ₼";
  const prior = changed ? previous.name + " " + previous.price + " ₼" : "";
  const chosen = answers.goals ?? [];
  const old = before?.goals ?? [];
  const addedGoal = chosen.find(i => !old.includes(i));
  const goal = addedGoal !== undefined ? goals[addedGoal] : undefined;
  const volumeChanged = before?.volume !== answers.volume;
  const extra = before && extras.find(([id]) => before.wants.includes(id) !== answers.wants.includes(id));
  const added = extra && answers.wants.includes(extra[0]);
  const capacity = match.name + " paketində " + match.days + " gün ərzində " + match.ads + " elan yerləşdirə bilərsiniz.";
  let reason = capacity;
  if (extra) {
    const label = "«" + extra[1] + "»";
    if (added) {
      reason = changed ? label + " əvvəlki paketə daxil deyildi. " + match.name + " paketinə daxildir."
        : label + " " + match.name + " paketinə daxildir.";
    } else {
      reason = label + " seçimini ləğv etdiniz. " + (changed ? "Qalan tələbləriniz üçün " + match.name + " kifayətdir."
        : "Digər seçimləriniz üçün bu paket hələ də lazımdır.");
    }
  } else if (volumeChanged) {
    if (!answers.volume) reason = "Elan sayı nəzərə alınmır. " + capacity;
    else if (previous && answers.volume > previous.ads) reason = "Əvvəlki limit " + previous.ads + " elan idi. " + capacity;
    else reason = (changed ? "Daha az elan üçün bu paket kifayətdir. " : "") + capacity;
  } else if (goal) {
    reason = changed && previous && !goal.ids.every(id => previous.ids.has(id))
      ? (previous.name + " paketində bu imkan yoxdur. " + goal.benefit)
      : (changed ? "Yeni məqsədiniz üçün " + match.name + " kifayətdir. " : "") + goal.benefit;
  } else if (old.length > chosen.length) {
    reason = "Qalan seçimləriniz üçün " + match.name + " kifayətdir.";
  }
  return { match, complete, prior, difference, reason };
}
