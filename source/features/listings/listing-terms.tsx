"use client";

import { useId, useRef } from "react";
import { ArrowUpRight, X } from "lucide-react";
import styles from "./listing-terms.module.css";

const points = [
  ["Elan və qiymət", "Uyğun kateqoriyanı seçin. Qiyməti və məhsulun vəziyyətini düzgün göstərin. Eyni elanı təkrar yerləşdirməyin."],
  ["Şəkillər və video", "Elana aid olan və paylaşmağa icazəniz olan şəkil və videolardan istifadə edin."],
  ["Əlaqə məlumatları", "Elanı görənlər əlaqə nömrənizi aça bilərlər. Başqasının şəxsi məlumatlarını icazəsiz paylaşmayın."],
  ["Yoxlama", "Qadağan olunmuş məhsul və xidmətləri elan etməyin. Qaydalara uyğun gəlməyən elan dərc olunmaya və ya silinə bilər."],
  ["Ödənişli xidmətlər", "Elanı önə çıxarmaq istəyə bağlıdır. Ödənişi təsdiqləməzdən əvvəl xidmətin müddətini və yekun məbləği yoxlayın."],
];

export function ListingTerms({ verifying = false }: { verifying?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();
  return <>
    <p className={styles.notice}>
      {verifying ? "Nömrəni təsdiqlədikdə elan yoxlamaya göndərilir. " : ""}
      Elanı göndərməklə <button type="button" aria-haspopup="dialog"
        onClick={() => dialog.current?.showModal()}>istifadə şərtlərini</button> qəbul edirsiniz.
    </p>
    <dialog className={styles.dialog} ref={dialog} aria-labelledby={title}
      onKeyDown={event => event.stopPropagation()}
      onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}>
      <div>
        <header>
          <h3 id={title}>İstifadə şərtləri</h3>
          <button type="button" aria-label="Şərtləri bağla" onClick={() => dialog.current?.close()}><X size={20}/></button>
        </header>
        <dl>{points.map(([heading, text]) => <div key={heading}><dt>{heading}</dt><dd>{text}</dd></div>)}</dl>
        <a href="/page/qaydalar" target="_blank" rel="noopener noreferrer">
          Bütün qaydaları oxu <ArrowUpRight size={16} aria-hidden="true"/>
        </a>
      </div>
    </dialog>
  </>;
}
