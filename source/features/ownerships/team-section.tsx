"use client";

import { useId } from "react";
import type { Ownership } from "./api";
import { publicTeam } from "./team-members";
import styles from "./team-section.module.css";

export function TeamSection({ business, title }: { business: Ownership; title?: string }) {
  const heading = useId();
  const members = publicTeam(business);
  if (!members.length) return null;

  return <section className={styles.section} aria-labelledby={heading}>
    {title ? <h2 id={heading}>{title}</h2> : <h3 id={heading}>Komandamız</h3>}
    <ul className={styles.grid}>
      {members.map(person => <li key={person.id}>
        <div className={styles.identity}>
          <span className={styles.portrait} aria-hidden="true">
            {person.name[0].toLocaleUpperCase("az")}
            {person.photo && <img key={person.photo} src={person.photo} alt="" width={56} height={56}
              referrerPolicy="no-referrer" loading="lazy" onError={event => { event.currentTarget.hidden = true; }}/>}
          </span>
          <div>
            <h4>{person.name}</h4>
            <p>{person.role}</p>
          </div>
        </div>
        {person.bio && <p className={styles.bio}>{person.bio}</p>}
      </li>)}
    </ul>
  </section>;
}
