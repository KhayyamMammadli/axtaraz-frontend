"use client";

import { useEffect, useId, useRef, useState, useMemo, useLayoutEffect } from "react";
import { createPortal } from "react-dom";
import { QRCodeSVG } from "qrcode.react";
import { ContactRound, Download, LockKeyhole, X } from "lucide-react";
import type { Ownership } from "./api";
import { type LocalProfile, cardDestination, contactNumber, cardDomain, profileWebsite } from "./profile-card-data";
import { cardPdf, drawCard, makeVCard, type CardData } from "./card-export";
import { useCardAccess } from "./use-card-access";
import type { CardMode } from "./profile-card-button";
import { newCardId, registerCard } from "./card-registry";
import styles from "./profile-card.module.css";

function save(blob: Blob, fileName: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = fileName;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 60000);
}

function png(canvas: HTMLCanvasElement) {
  return new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(), "image/png"));
}

async function qrPng(svg: string) {
  const image = new Image();
  image.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1024;
  canvas.getContext("2d")!.drawImage(image, 0, 0, 1024, 1024);
  return png(canvas);
}

type Props = {
  business: Ownership;
  localProfile?: LocalProfile;
  initialMode: CardMode;
  demoOwner?: boolean;
  onDownload?: () => void;
  onClose: () => void;
};

const templates = { classic: "Klassik", graphite: "Müasir", blush: "Zərif" } as const;

export function ProfileCardDialog(props: Props) {
  const access = useCardAccess(props.business, props.demoOwner);
  // Changing account or losing access must discard the previous employee's entire draft.
  const actor = access.demo ? "demo" : access.ownerId ?? "guest";
  return <CardWorkspace key={props.business.id + "/" + actor} {...props} access={access}/>;
}

function CardWorkspace({ business, localProfile, initialMode, access, onClose, onDownload }: Props & { access: ReturnType<typeof useCardAccess> }) {
  const title = useId();
  const modal = useRef<HTMLDialogElement>(null);
  const qr = useRef<SVGSVGElement>(null);
  const form = useRef<HTMLFormElement>(null);
  const [mode, setMode] = useState(initialMode);
  const [template, setTemplate] = useState<keyof typeof templates>("classic");
  const [doubleSided, setDoubleSided] = useState(false);
  const [back, setBack] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [preview, setPreview] = useState("");
  const revision = useRef(0);
  const [token, setToken] = useState(newCardId);
  const [personal, setPersonal] = useState(false);
  const [custom, setCustom] = useState("");
  const [domain, setDomain] = useState(profileWebsite(business.website ?? business.url) ? "website" : "none");
  const personalMode = mode === "personal";
  const locked = personalMode && !access.allowed;
  const editing = personalMode && access.allowed;
  const individual = editing && access.demo;
  const destination = cardDestination(business, window.location.origin, localProfile);
  const sample = destination?.preview ?? true;
  const homepage = profileWebsite(business.website ?? business.url);
  const [fields, setFields] = useState({
    name: "", role: "", personalPhone: "", phone: contactNumber(business.mobile_number),
    email: business.email ?? "", address: business.address ?? "",
  });
  const website = !editing ? homepage : domain === "custom" ? cardDomain(custom)
    : domain === "subdomain" ? access.subdomain : domain === "website" ? homepage : "";
  const url = (destination?.url ?? "") + (individual ? "?card=" + token : "?via=qr");
  const card = useMemo<CardData>(() => ({
    business: business.title, logo: business.main_image_full || business.main_image || undefined,
    template, doubleSided, url, website,
    name: editing ? fields.name.trim() : locked ? "Ad və soyad" : "", role: editing ? fields.role.trim() : locked ? "Vəzifə" : "",
    phone: contactNumber(editing ? fields.phone : business.mobile_number),
    personalPhone: editing && personal ? contactNumber(fields.personalPhone) : undefined,
    email: editing ? fields.email.trim() : business.email ?? "",
    address: editing ? fields.address.trim() : business.address ?? "",
  }), [business, template, doubleSided, url, website, editing, locked, fields, personal]);

  useEffect(() => {
    const dialog = modal.current!;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialog.showModal();
    return () => { dialog.close(); document.body.style.overflow = previous; };
  }, []);

  // Revoke pending exports immediately if the private phone opt-in or any input changes.
  useLayoutEffect(() => {
    return () => { revision.current++; };
  }, [card, mode, back]);

  const serialize = () => new XMLSerializer().serializeToString(qr.current!);
  useEffect(() => {
    if (mode === "qr") return;
    let active = true;
    const timer = setTimeout(async () => {
      try {
        const canvas = await drawCard(card, serialize(), back ? "back" : "front");
        if (active) setPreview(canvas.toDataURL("image/png"));
      } catch { if (active) setError("Kartın önizləməsi alınmadı."); }
    }, 90);
    return () => { active = false; clearTimeout(timer); };
  }, [card, mode, back]);

  async function download(kind: "svg" | "png" | "pdf" | "vcf") {
    if (busy || locked || !destination) return;
    if (editing && !form.current?.reportValidity()) return;
    if (editing && !card.name) return setError("Ad və soyadınızı daxil edin.");
    if (editing && fields.phone.trim() && !card.phone) return setError("İş telefonunu yoxlayın.");
    if (editing && personal && !card.personalPhone) return setError("Şəxsi telefonu yoxlayın.");
    if (editing && personal && card.personalPhone === card.phone) return setError("Telefon nömrələri eynidir. Şəxsi nömrəni dəyişin və ya seçimi söndürün.");
    if (editing && domain === "subdomain" && !website) return setError("Premium subdomen artıq aktiv deyil. Başqa seçim edin.");
    if (editing && domain === "custom" && !website) return setError("Yalnız domeni daxil edin. Məsələn, aveoacademy.az");
    const version = revision.current;
    setBusy(true);
    setError("");
    try {
      if (editing && !await access.confirm(domain === "subdomain" ? website : undefined)) {
        setError("Kart üçün icazə və ya subdomen dəyişib. Məlumatları yenidən yoxlayın.");
        return;
      }
      if (version !== revision.current) return;
      const svg = serialize();
      const side = back ? "back" : "front";
      const name = mode === "qr" && kind !== "vcf" ? "qr" : editing ? "korporativ-kart" : "biznes-karti";
      const suffix = kind === "png" && mode !== "qr" && doubleSided ? back ? "-arxa" : "-on" : "";
      const fileName = (sample ? "sinaq-" : "") + name + suffix + "." + kind;
      let blob: Blob;
      if (kind === "vcf") blob = new Blob([makeVCard({ ...card, url: destination.url })], { type: "text/vcard;charset=utf-8" });
      else if (kind === "svg") blob = new Blob([svg], { type: "image/svg+xml" });
      else if (mode === "qr") blob = await qrPng(svg);
      else if (kind === "pdf") {
        const front = await drawCard(card, svg);
        blob = await cardPdf(front, doubleSided ? await drawCard(card, svg, "back") : undefined);
      } else blob = await png(await drawCard(card, svg, side));
      if (version !== revision.current) return;
      if (individual && !registerCard(token, card.name, card.role)) {
        setToken(newCardId());
        return setError("Kart qeydə alınmadı. Brauzerdə yaddaşa icazəni yoxlayıb yenidən cəhd edin.");
      }
      save(blob, fileName);
      if (mode === "public") onDownload?.();
    } catch { setError("Faylı hazırlamaq mümkün olmadı. Yenidən cəhd edin."); }
    finally { setBusy(false); }
  }

  function field(key: keyof typeof fields, label: string, type = "text") {
    return <label className={key === "address" ? styles.full : undefined}>{label}<input type={type} name={key} required={key === "name" || key === "personalPhone"}
      maxLength={type === "tel" ? 24 : key === "address" ? 120 : 64}
      value={fields[key]} onChange={event => {
        if (individual && (key === "name" || key === "role")) setToken(newCardId());
        setError(""); setFields({ ...fields, [key]: event.target.value });
      }}/></label>;
  }

  return createPortal(<dialog ref={modal} className={styles.dialog} data-wide={editing || undefined} aria-labelledby={title}
    onCancel={event => { event.preventDefault(); onClose(); }}
    onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
    <div className={styles.content}>
      <header><h2 id={title}>{mode === "qr" ? "Biznesin QR kodu" : "Vizit kartı"}</h2>
        <button type="button" aria-label="Bağla" onClick={onClose}><X size={19}/></button></header>
      <div className={styles.segments} role="group" aria-label="Kartın növü">
        {(["public", "personal", "qr"] as const).map(option =>
          <button key={option} type="button" disabled={busy} aria-pressed={mode === option} onClick={() => {
            if (option === mode) return;
            setMode(option); setError(""); setPreview(""); setBack(false);
          }}>
            {option === "personal" && !access.allowed && <LockKeyhole size={14} aria-hidden="true"/>}
            {{public: "Biznes", personal: "Korporativ", qr: "QR kod"}[option]}
          </button>)}
      </div>
      <div hidden={mode !== "qr"} className={styles.code}>
        <QRCodeSVG ref={qr} value={card.url} size={208} level="M" marginSize={4} title={business.title} fgColor="#16191f"/>
        <strong>{business.title}</strong>
        <p>Kodu oxutduqda Axtar.az-da biznes profili açılır.</p>
      </div>
      {mode !== "qr" && <div className={styles.workspace}>
        <div className={styles.design}>
          <div className={styles.preview}>
            {preview ? <img src={preview} alt={business.title + " vizit kartının " + (back ? "arxa" : "ön") + " üzü"}/> : <span>Hazırlanır…</span>}
          </div>
          {locked ? <div className={styles.locked}>
            <strong><LockKeyhole size={17}/>Fərdi korporativ kart</strong>
            <p>{access.checking ? "Səlahiyyət yoxlanılır…" : access.failed ? "Səlahiyyəti yoxlamaq mümkün olmadı. Pəncərəni yenidən açın." :
              "Ad, vəzifə və şəxsi telefon əlavə etmək yalnız biznes sahibinə və onun səlahiyyət verdiyi nümayəndəyə açıqdır."}</p>
            <button type="button" onClick={() => {setMode("public"); setError("");}}>Biznes kartına keç</button>
          </div> : <>
            <div className={styles.choices} role="group" aria-label="Dizayn">
              {(Object.keys(templates) as (keyof typeof templates)[]).map(key =>
                <button type="button" key={key} aria-pressed={key === template} onClick={() => setTemplate(key)}>
                  <i data-style={key}/>{templates[key]}
                </button>)}
            </div>
            <div className={styles.segments} role="group" aria-label="Çap">
              {[false,true].map(two => <button type="button" key={String(two)} aria-pressed={two === doubleSided}
                onClick={() => { setDoubleSided(two); setBack(false); }}>{two ? "İkiüzlü" : "Birüzlü"}</button>)}
            </div>
            {doubleSided && <div className={styles.turn}>
              <button type="button" onClick={() => setBack(!back)}>{back ? "Ön üzü göstər" : "Arxa üzü göstər"}</button>
              <p>PDF hər iki üzü, PNG görünən üzü saxlayır.</p>
            </div>}
            {!editing && <p>Biznesin açıq əlaqə məlumatları ilə hazır kartı yükləyin.</p>}
          </>}
        </div>
        {editing && <form autoComplete="off" ref={form} onSubmit={event => event.preventDefault()}>
          {field("name", "Ad və soyad *")}{field("role", "Vəzifə")}
          {field("phone", "İş telefonu", "tel")}{field("email", "İş e-poçtu", "email")}
          <label className={styles.check}><input type="checkbox" checked={personal} onChange={event => {
            if (!event.target.checked) {
              setFields(current => ({ ...current, personalPhone: "" }));
              setPreview("");
            }
            setPersonal(event.target.checked); setError("");
          }}/>Şəxsi telefonu kartda göstər</label>
          {personal && <div className={styles.full}>{field("personalPhone","Şəxsi telefon","tel")}
            <p>Bu nömrə fayla daxil edilir. İctimai profildə görünməyəcək.</p></div>}
          <label className={styles.full}>Kartdakı sayt
            <select value={domain} onChange={event => {setDomain(event.target.value); setError("");}}>
              {homepage && <option value="website">{homepage}</option>}
              {access.subdomain && <option value="subdomain">{access.subdomain} · Premium</option>}
              <option value="custom">Öz domenimi yazım</option>
              <option value="none">Göstərmə</option>
            </select>
          </label>
          {domain === "custom" && <label className={styles.full}>Biznesin domeni
            <input inputMode="url" value={custom} required maxLength={253} placeholder="aveoacademy.az"
              onChange={event => {setCustom(event.target.value); setError("");}}/>
          </label>}
          {field("address", "Ünvan")}
          <p className={styles.full}>Sayt kartda yazılır. QR kod Axtar.az profilini açır.</p>
          {individual && <p className={styles.full}>Yükləyəndə ad, vəzifə və kart kodu yalnız bu brauzerdə saxlanır.</p>}
        </form>}
      </div>}
      {sample && <p className={styles.note}>Yerli sınaq · QR kod bu kompüterdə işləyir. Çap üçün canlı profili gözləyin.</p>}
      {error && <p role="alert">{error}</p>}
      {!locked && <div className={styles.downloads}>
        <button type="button" disabled={busy} onClick={() => download("png")}><Download size={16}/> PNG</button>
        <button type="button" disabled={busy} onClick={() => download(mode === "qr" ? "svg" : "pdf")}><Download size={16}/> {mode === "qr" ? "SVG" : "PDF"}</button>
        <button type="button" disabled={busy} onClick={() => download("vcf")}><ContactRound size={17}/> Kontakt</button>
      </div>}
    </div>
  </dialog>, document.body);
}
