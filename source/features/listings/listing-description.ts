export const descriptionLimit = 3000;
const heading = "\n\nXüsusiyyətlər:\n";

// The current API stores the seller's text and supplementary fields in one string.
export function withAttributes(text: string, lines?: string[]) {
  return lines?.length ? text + heading + lines.join("\n") : text;
}

export function splitAttributes(text: string) {
  const index = text.lastIndexOf(heading);
  if (index !== -1) {
    const lines = text.slice(index + heading.length).split("\n");
    if (lines.every(line => /^[^:\n]{1,100}: .{1,200}$/u.test(line))) {
      return { description: text.slice(0, index), attributeLines: lines };
    }
  }
  return { description: text };
}
