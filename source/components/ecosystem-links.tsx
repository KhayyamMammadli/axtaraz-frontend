import { ArrowUpRight, BookOpen, Cpu, GraduationCap } from "lucide-react";
import styles from "./ecosystem-links.module.css";

type Placement = "footer" | "mobile-menu";

const projects: { name: string; description: string; href: string; icon: typeof BookOpen; only?: Placement }[] = [
  { name: "TEDU.az", description: "Kurs və təlim axtar", href: "https://tedu.az/", icon: BookOpen },
  { name: "AveoAcademy", description: "Peşəkar təlimlər", href: "https://aveoacademy.az/", icon: GraduationCap },
  { name: "Gentense.com", description: "Texnoloji həllər", href: "https://gentense.com/", icon: Cpu, only: "footer" },
];

export function EcosystemLinks({ placement }: { placement: Placement }) {
  return (
    <nav className={styles.links} data-placement={placement} aria-label={placement === "footer" ? "Tərəfdaş platformalar" : "Təhsil platformaları"}>
      {projects.filter(project => !project.only || project.only === placement).map(({ name, description, href, icon: Icon }) => (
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
