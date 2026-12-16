import type { PageLayer } from "./api";
import { pageHtml, pageUrl } from "./page-content";

const text = (value: unknown) => (typeof value === "string" ? value : "");
const embedUrl = (url: string) => {
  const youtube = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{6,})/);
  if (youtube) return `https://www.youtube.com/embed/${youtube[1]}`;
  const vimeo = url.match(/vimeo\.com\/(\d+)/);
  return vimeo ? `https://player.vimeo.com/video/${vimeo[1]}` : null;
};

/** Shared by the full page and the mobile information menu. */
export function PageLayers({ layers }: { layers: PageLayer[] }) {
  return <>{layers.map((layer, index) => {
    if (!layer?.content || typeof layer.content !== "object") return null;
    const { type, content } = layer;
    const align = ["left", "center", "right"].includes(text(content.align)) ? text(content.align) : "left";
    switch (type) {
      case "header": {
        const Tag = (["h1", "h2", "h3", "h4", "h5", "h6"].includes(text(content.level)) ? text(content.level) : "h2") as "h2";
        return <Tag key={index} style={{ textAlign: align as "left" }}>{text(content.text)}</Tag>;
      }
      case "text":
      case "html": {
        // Earlier editors used content.html for formatted text blocks too.
        if (type === "text" && typeof content.text === "string") {
          return <div key={index} className="builder-text">{content.text}</div>;
        }
        return <div key={index} className="builder-text" dangerouslySetInnerHTML={{ __html: pageHtml(text(content.html)) }} />;
      }
      case "image": {
        const images = Array.isArray(content.images) ? content.images : [];
        return (
          <figure key={index} className="builder-images">
            {images.map((image, position) => {
              const src = pageUrl(image, "media");
              return src && <img key={position} src={src} alt={text(content.alt)} style={{ aspectRatio: "auto 16 / 9", objectFit: "contain" }} loading="lazy" />;
            })}
            {text(content.caption) && <figcaption>{text(content.caption)}</figcaption>}
          </figure>
        );
      }
      case "button": {
        const href = pageUrl(content.url, "link");
        if (!href) return null;
        return <p key={index} style={{ textAlign: align as "left" }}><a className="builder-button" href={href} target={content.target === "_blank" ? "_blank" : undefined} rel="noopener noreferrer">{text(content.label)}</a></p>;
      }
      case "video": {
        const url = pageUrl(content.url, "media");
        if (!url) return null;
        const embed = embedUrl(url);
        return <div key={index}>{embed
          ? <div key={index} className="builder-video"><iframe src={embed} title="Video" allowFullScreen loading="lazy" /></div>
          : <video key={index} className="builder-video-file" src={url} controls preload="metadata" style={{ aspectRatio: "16 / 9" }} />}
          <a href={url} target="_blank" rel="noopener noreferrer">Videonu ayrıca aç</a>
        </div>;
      }
      case "divider":
        return <hr key={index} />;
      case "spacer":
        return <div key={index} style={{ height: Math.min(Math.max(Number(content.height) || 24, 0), 400) }} aria-hidden="true" />;
      default:
        return null;
    }
  })}</>;
}
