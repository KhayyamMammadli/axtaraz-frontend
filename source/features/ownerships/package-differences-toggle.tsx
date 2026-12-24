import styles from "./package-differences-toggle.module.css";

export function DifferencesToggle({ checked, onChange }: {
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return <label className={styles.toggle}>
    Yalnız fərqlər
    <input type="checkbox" role="switch" checked={checked} onChange={event => onChange(event.target.checked)}/>
  </label>;
}
