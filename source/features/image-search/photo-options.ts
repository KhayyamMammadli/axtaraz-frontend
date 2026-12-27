export function imageProblem(file: Pick<File, "type" | "size">) {
  if (!file.size) return "Fayl boşdur. Başqa şəkil seçin.";
  const mime = file.type.split(";", 1)[0].trim().toLowerCase();
  if (!mime.startsWith("image/") || mime === "image/svg+xml") return "JPG, PNG və ya WebP kimi rastr şəkil seçin.";
  if (file.size > 20 * 1024 * 1024) return "Şəkil 20 MB-dan böyükdür. Daha kiçik bir fayl seçin.";
  return "";
}

export function photoContext(params: URLSearchParams, allCategories = false) {
  const query = new URLSearchParams();
  const common = ["title", "location", "metro", "price_from", "price_to", "sort", "seller", "type"];
  for (const [key, value] of params) {
    if (["page", "photo", "match"].includes(key) || (allCategories && !common.includes(key))) continue;
    query.append(key, value);
  }
  return query;
}

// These are independent reads. A transient facet failure should not repeat image matching.
export async function retryPhotoCriterion<T>(read: () => Promise<T>) {
  try {
    return await read();
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") throw error;
    return read();
  }
}
