// Match the subject and category, not incidental mentions in a description.
// The same vocabulary applies across the catalogue, independent of brand or price.
const partsCategory = /\b(?:ehtiyy?at hiss\w*|aksesuar\w*|komplektlesdirici\w*|spare parts|accessories|zapcast\w*)\b/;
const labels = [
  partsCategory,
  /\bbaqaj (?:rezini|kilidi|ortuyu|amortizatoru)\b/,
  /\b(?:eylec\w*|bufer\w*|bamper\w*|amortizator\w*|radiator\w*|stup[is]\w*|muherrik dayag\w*|diski?|farasi|guzgusu|qapisi|tekeri|sini|susesi|silg[ei]c\w*)\b/,
  /\b(?:qabi?|keys|case|cover|cexol|kabeli?|adapteri?|qoruyucu\w*|plyonka|sumka(?:si)?|displeyi?|ekrani?|batareya(?:si)?|akkumulyatoru?|sarj cihazi|pultu?|korpusu?)\b/,
  /\b(?:filtri?|kartrici?|basliq|basligi|firca(?:si)?|qapaq|qapagi|qilifi?|uzluk|uzluyu|yagisliq|temiri?|servisi?)\b/,
  /\b(?:replika|replica|kopya|kopiya|imitasiya)\b/,
];
const specs = /\b(?:\d+ (?:duym|inc) ekran\w*|\d+ mah batareya\w*|\d+ gb disk\w*)\b/g;
const hasLabel = (text: string) => labels.some(label => label.test(text));

export function relatedToProduct(query: string) {
  if (hasLabel(query) || query.includes("ucun ")) return () => false;
  return (heading: string, category: string) => {
    if (partsCategory.test(category)) return true;
    const subject = heading.replace(specs, "").replace(/\s+\S+ (?:hediyye|daxildir|ile birlikde)\b.*$/, "");
    return hasLabel(subject) || subject.includes(query + " ucun ");
  };
}
