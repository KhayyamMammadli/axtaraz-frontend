import type { ChangeEvent } from "react";
import styles from "./business-editor.module.css";

type Binding = {
  id?: string;
  value: string;
  onChange: (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => void;
};

export function BusinessTextFields({ name, slogan, about, showSlogan = true, showAbout = true }: Record<"name" | "slogan" | "about", Binding> & { showSlogan?: boolean; showAbout?: boolean }) {
  return <>
    <label>Biznes adı <em>*</em><input required maxLength={100} placeholder="Məs: Modern Home" {...name}/></label>
    {showSlogan && <label>Sloqan <em>*</em><span className={styles.count}>{slogan.value.length > 80 ? "Yeni mətn üçün limit 80 simvoldur" : slogan.value.length + "/80"}</span><input required maxLength={80} placeholder="Məs: Eviniz üçün ən yaxşı seçimlər" {...slogan}/></label>}
    {showAbout && <label>Haqqımızda <em>*</em><span className={styles.count}>{about.value.length}/1000</span><textarea required maxLength={1000} placeholder="Biznesiniz haqqında məlumat yazın..." {...about}/></label>}
  </>;
}
