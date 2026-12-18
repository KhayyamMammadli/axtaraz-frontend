import sanitizeHtml from "sanitize-html";

const appBase = "https://axtar.az";
const mediaProtocols = new Set(["http:", "https:"]);
const linkProtocols = new Set([...mediaProtocols, "tel:", "mailto:"]);

export function pageUrl(value: unknown, kind: "link" | "media"): string | undefined {
  if (typeof value !== "string") return;
  const href = value.trim();
  if (!href || /[\u0000-\u001f\u007f\\]/.test(href) || href.startsWith("//")) return;
  try {
    const url = new URL(href, appBase);
    const protocols = kind === "media" ? mediaProtocols : linkProtocols;
    if (protocols.has(url.protocol) && !url.username && !url.password) return href;
  } catch {
    return;
  }
}

export function pageHtml(html: string): string {
  return sanitizeHtml(html, {
    allowedTags: [...sanitizeHtml.defaults.allowedTags, "img", "u", "s", "mark", "del", "ins"],
    allowedAttributes: {
      a: ["href", "title", "target", "rel"],
      img: ["src", "alt", "title", "width", "height"],
      td: ["rowspan", "colspan"],
      th: ["rowspan", "colspan", "scope"],
      ol: ["start", "type"],
      "*": ["style", "dir", "lang"],
    },
    allowedStyles: {
      "*": {
        "text-align": [/^(left|right|center|justify|start|end)$/],
        "font-weight": [/^(bold|normal|[1-9]00)$/],
        "font-style": [/^(normal|italic)$/],
        "text-decoration": [/^(underline|line-through|none)$/],
        color: [/^#[0-9a-f]{3,8}$/i, /^rgba?\([\d.,% ]+\)$/i],
      },
    },
    allowedSchemes: ["http", "https", "mailto", "tel"],
    allowProtocolRelative: false,
    transformTags: {
      a(tagName, attribs) {
        if (!pageUrl(attribs.href, "link")) delete attribs.href;
        if (attribs.target === "_blank") attribs.rel = "noopener noreferrer";
        else delete attribs.target;
        return { tagName, attribs };
      },
    },
    exclusiveFilter: frame => frame.tag === "img" && !pageUrl(frame.attribs.src, "media"),
  });
}
