import type { CSSProperties } from "react";
import { Check } from "lucide-react";
import { palette, profileColors } from "./profile-brand";
import c from "./profile-brand.module.css";

type Props = { name: string; logo?: string; cover?: string; color: string; change: (color: string) => void };
export function ProfileBrandEditor({ name, logo, cover, color, change }: Props) {
  const colors = profileColors(color);
  return <section id="profile-brand" className={c.editor} aria-label="Şirkətin üslubu">
    <strong>Şirkətin üslubu</strong>
    <p>Profil üçün rəng seçin. Loqo tam görünəcək, örtük şəkliniz dəyişməyəcək.</p>
    <div className={c.card} style={colors as CSSProperties}>
      <div className={c.cover}>{cover && <img src={cover} alt=""/>}</div>
      <div className={c.row}>
        <span>{logo ? <img src={logo} alt=""/> : (name.trim()[0] || "B")}</span>
        <strong>{name.trim() || "Biznesin adı"}</strong>
      </div>
      <div className={c.line}><b>Ana səhifə</b>Haqqımızda</div>
    </div>
    <div className={c.colors} role="group" aria-label="Profil rəngi">
      {palette.map(([hex, title]) => <button type="button" key={hex} title={title} aria-label={title}
        aria-pressed={color === hex} onClick={() => change(hex)}>
        <span style={{ backgroundColor: hex }}>{color === hex && <Check size={17}/>}</span>
      </button>)}
      <input type="color" aria-label="Başqa rəng seç" value={colors?.["--profile-color"] || "#15375c"}
        onChange={event => change(event.target.value)}/>
    </div>
    {colors && <div className={c.footer}><span>{color.toUpperCase()}</span>
      <button type="button" onClick={() => change("")}>Standart rəngə qayıt</button>
    </div>}
    <p>Sınaq seçimi qaralamada qalır. Açıq rəng seçəndə yazılar oxunaqlı olsun deyə bir qədər tündləşir.</p>
  </section>;
}
