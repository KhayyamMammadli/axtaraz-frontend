import type { PageLayer } from "./api";

const text = (value: unknown) => (typeof value === "string" ? value : "");
const embedUrl = (url: string) => {
  const youtube = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{6,})/);
  if (youtube) return `https://www.youtube.com/embed/${youtube[1]}`;
  const vimeo = url.match(/vimeo\.com\/(\d+)/);
  return vimeo ? `https://player.vimeo.com/video/${vimeo[1]}` : null;
};

/** Layers of a page builder page; html layers are written by the panel admins, so they are rendered as they are */
export function PageLayers({ layers }: { layers: PageLayer[] }) {
  return <>{layers.map(({ type, content }, index) => {
    const align = ["left", "center", "right"].includes(text(content.align)) ? text(content.align) : "left";
    switch (type) {
      case "header": {
        const Tag = (["h1", "h2", "h3", "h4", "h5", "h6"].includes(text(content.level)) ? text(content.level) : "h2") as "h2";
        return <Tag key={index} style={{ textAlign: align as "left" }}>{text(content.text)}</Tag>;
      }
      case "text":
      case "html":
        return <div key={index} className="builder-text" dangerouslySetInnerHTML={{ __html: text(content.html) }} />;
      case "image":
        return <figure key={index} className="builder-images">{((content.images as string[]) ?? []).map((src) => <img key={src} src={src} alt={text(content.alt)} loading="lazy" />)}{text(content.caption) && <figcaption>{text(content.caption)}</figcaption>}</figure>;
      case "button":
        return <p key={index} style={{ textAlign: align as "left" }}><a className="builder-button" href={text(content.url) || "#"} target={text(content.target) === "_blank" ? "_blank" : undefined} rel="noreferrer">{text(content.label)}</a></p>;
      case "video": {
        const url = text(content.url);
        const embed = embedUrl(url);
        return embed
          ? <div key={index} className="builder-video"><iframe src={embed} title="Video" allowFullScreen loading="lazy" /></div>
          : <video key={index} className="builder-video-file" src={url} controls />;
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
