function normalize(text: string) {
  return text.normalize("NFKD").replace(/\p{M}/gu, "").toLowerCase().replace(/ı/g, "i").replace(/ə/g, "e").trim();
}

export function declaredDelivery(value: string): boolean | undefined {
  const text = normalize(value);
  if (/^(?:1|true|yes|beli|var|mumkundur|on)$/.test(text)) return true;
  if (/^(?:0|false|no|xeyr|yox|yoxdur|off)$/.test(text)) return false;
}

export function describedDelivery(title: string, description: string): boolean | undefined {
  const clauses = normalize(`${title}. ${description}`.replace(/<\/?(?:p|div|li|br)\b[^>]*>/gi, "\n")
    .replace(/<[^>]+>|&nbsp;|&#160;|&#xa0;/gi, " "))
    .split(/[.!?;\n]+/)
    .map(clause => clause.replace(/[^\p{L}\p{N}]+/gu, " ").trim());
  const negative = /\bcatdirilma(?:si)? (?:yoxdur|yox|olmur|(?:edil|olun)mur|mumkun deyil|nezere tutulmayib)\b/;
  const positive = /\bcatdirilma(?:si)? (?:var|movcuddur|mumkundur|(?:ve (?:yigilma|qurasdirilma) )?(?:pulsuz|odenisli)(?:dur|dir)?(?! (?:deyil|olmur))|(?:[a-z]+ ){1,5}(?:pulsuzdur|odenislidir))\b|^(?:pulsuz|odenisli) catdirilma$/;
  const unavailable = clauses.some(clause => negative.test(clause));
  const available = clauses.some(clause => positive.test(clause));
  return available === unavailable ? undefined : available;
}
