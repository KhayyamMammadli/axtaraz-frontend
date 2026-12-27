// Existing leaf IDs accepted by the posting API. Only branches with named
// alternatives need a catch-all. Jobs keep their two distinct intents.
const otherLabels = new Map<number, string>([
  [29, "Digər nəqliyyat"], [30, "Digər elektronika"], [31, "Digər daşınmaz əmlak"],
  [34, "Digər şəxsi əşyalar"], [36, "Ev və bağ üçün digər məhsullar"], [45, "Digər hobbi və asudə məhsulları"],
]);

export function otherLabel(id: number) {
  return otherLabels.get(id);
}

export function otherChoice(label: string) {
  return /(?:^|\/\s*)Digər(?: |$)/i.test(label) || label.endsWith("Ev və bağ üçün digər məhsullar");
}

// A topic refines a real leaf. Use the same visible "Mövzu" line as the
// description editor so the choice survives editing and searching.
export const postingTopics = [
  { id: 30, key: "phone-cases", title: "Telefon aksesuarları", words: "kabro telefon qabı telefon üzü powerbank power bank adapter şarj cihazı qoruyucu şüşə kabel" },
  { id: 30, key: "phone-parts", title: "Telefon ehtiyat hissələri", words: "telefon ekranı displey batareya akkumulyator iphone samsung detal" },
  { id: 30, key: "drones", title: "Dronlar", words: "dron drone kvadrokopter DJI mavic" },
  { id: 29, key: "campers", title: "Karavanlar və avtoevlər", words: "karavan təkərli ev motorhome kemper kamper avtokemper" },
  { id: 29, key: "e-scooters", title: "Elektrik skuterləri", words: "elektrik skuter elektrikli skuter elektrosamokat elektrik samokat elektroskuter" },
  { id: 29, key: "e-bikes", title: "Elektrik velosipedləri", words: "elektrikli velosiped elektrovelosiped e bike" },
];

export function hasPostingTopics(category: number) {
  return postingTopics.some(item => item.id === category);
}

export function postingTopic(category: string, key?: string) {
  return postingTopics.find(topic => String(topic.id) === category && topic.key === key);
}

export function topicLine(category: string, key?: string) {
  const topic = postingTopic(category, key);
  return topic ? "\nMövzu: " + topic.title : "";
}

export function readPostingTopic(category: string, description: string) {
  const topic = postingTopics.find(item => String(item.id) === category && description.endsWith("\nMövzu: " + item.title));
  return topic ? { topic: topic.key, description: description.slice(0, -topicLine(category, topic.key).length) }
    : { topic: undefined, description };
}
