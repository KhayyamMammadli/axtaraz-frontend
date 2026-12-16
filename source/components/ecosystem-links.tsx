import { ArrowUpRight, BookOpen, GraduationCap } from "lucide-react";
import styles from "./ecosystem-links.module.css";

const projects = [
  { name: "TEDU.az", description: "Kurs və təlim axtar", href: "https://tedu.az/", icon: BookOpen },
  { name: "AveoAcademy", description: "Peşəkar təlimlər", href: "https://aveoacademy.az/", icon: GraduationCap },
];

export function EcosystemLinks({ placement }: { placement: "footer" | "mobile-menu" }) {
  return (
    <nav className={styles.links} data-placement={placement} aria-label="Təhsil platformaları">
      {projects.map(({ name, description, href, icon: Icon }) => (
        <a key={name} href={href} target="_blank" rel="noopener noreferrer">
          <span className={styles.icon}><Icon size={20} strokeWidth={1.8} aria-hidden="true" /></span>
          <span><strong>{name}</strong><small>{description}</small></span>
          <ArrowUpRight size={16} aria-hidden="true" />
          <span className="sr-only">Yeni vərəqdə açılır</span>
        </a>
      ))}
    </nav>
  );
}
