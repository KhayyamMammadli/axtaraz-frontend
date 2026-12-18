// The draft uses an object replacement character between editable text areas.
// Published positions refer only to uploaded attachments, never to a URL supplied in the article.
export const imageSlot = "\uFFFC";
export const maxPostImages = 40;
const marker = /^\[\[axtar-image:([1-9]\d?)\]\]$/;
export const plainArticle = (text?: string | null) =>
  (text ?? "").replace(/^\[\[axtar-image:[1-9]\d?\]\]$/gm, "").replace(/\n{3,}/g, "\n\n").trim();

export function articleDescription(content: string) {
  let index = 0;
  return content.replaceAll(imageSlot, () => "\n\n[[axtar-image:" + (++index) + "]]\n\n").trim();
}

export function insertPhoto(text: string, cursor: number) {
  const before = text.slice(0, cursor).trimEnd();
  const after = text.slice(cursor).trimStart();
  return before + imageSlot + after;
}

export function articleLayout(description: string, images: string[]) {
  const used = new Set<number>();
  const blocks: ({ text: string } | { src: string })[] = [];
  for (const block of description.split(/\r?\n\s*\r?\n/)) {
    const match = marker.exec(block.trim());
    if (!match) {
      if (block.trim()) blocks.push({ text: block });
      continue;
    }
    const index = Number(match[1]) - 1;
    if (images[index] && !used.has(index)) {
      blocks.push({ src: images[index] });
      used.add(index);
    }
  }
  return { blocks, gallery: images.filter((src, i) => src && !used.has(i)) };
}
