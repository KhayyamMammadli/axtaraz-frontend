import { useState } from "react";
import { ArrowUpRight, CalendarDays, UserRound } from "lucide-react";
import { SearchMark } from "@/components/search-mark";
import { academyProgram } from "./academy-programs";
import type { CourseInfo } from "./business-activity";
import { isAcademy } from "./business-cards";
import type { getOwnershipOffers, Ownership } from "./api";
import { BusinessListingGrid } from "./business-listing-grid";
import type { Listing } from "@/features/listings/data";
import type { CourseGroup } from "./course-groups";
import styles from "./activity.module.css";

type Offer = Awaited<ReturnType<typeof getOwnershipOffers>>["contacts"][number];
type Item = Offer & { course?: CourseInfo; href: string };

function destination(item: Offer, profileId?: number) {
  return academyProgram(profileId, { id: String(item.id), business: { id: item.ownerId, name: "" } })
    ?? "/ad/" + encodeURIComponent(item.slug);
}

const formats = [
  { key: "schedule", title: "Canlı təlim" },
  { key: "selfStudy", title: "Self-Study" },
  { key: "interest", title: "Maraq toplanır" },
] as const;

function normalize(text: string) {
  return text.toLocaleLowerCase("az").normalize("NFD").replace(/\p{M}/gu, "").replace(/ı/g, "i").replace(/ə/g, "e");
}

function Catalog({ items, profileId }: { items: { card: Listing; course?: CourseInfo }[]; profileId: number }) {
  const education = items.some(item => item.course);
  const [query, setQuery] = useState("");
  const [format, setFormat] = useState("");
  const [limit, setLimit] = useState(12);
  const terms = normalize(query).trim().split(/\s+/);
  const choices = education ? formats.filter(({ key }) => items.some(item => item.course?.[key])) : [];
  const selected = choices.find(choice => choice.key === format)?.key;
  const filtered = items.filter(item => {
    if (selected && !item.course?.[selected]) return false;
    const text = normalize([item.card.title, item.course?.field, item.course?.trainer].join(" "));
    return terms.every(term => text.includes(term));
  });
  return <>
    <div className={styles.tools}>
      <label className={styles.search}>
        <SearchMark size={16}/>
        <input type="search" aria-label="Kataloqda axtar" value={query} maxLength={120}
          placeholder={education ? "Təlim, sahə və ya təlimçi axtar" : "Kataloqda axtar"}
          onChange={event => { setQuery(event.target.value); setLimit(12); }}/>
      </label>
      {!!choices.length && <div className={styles.filters} role="group" aria-label="Təlim formatı">
        {[{ key: "", title: "Hamısı" }, ...choices].map(({ key, title }) =>
          <button key={key} type="button" aria-pressed={(selected ?? "") === key}
            onClick={() => { setFormat(key === format ? "" : key); setLimit(12); }}>{title}</button>)}
      </div>}
    </div>
    <span className="sr-only" role="status">{filtered.length} nəticə</span>
    <BusinessListingGrid items={filtered.slice(0, limit).map(item => item.card)} profileId={profileId}/>
    {!filtered.length && <div className={styles.empty}>Uyğun nəticə tapılmadı.
      <button type="button" onClick={() => { setQuery(""); setFormat(""); }}>Filtrləri təmizlə</button>
    </div>}
    {filtered.length > limit && <button className={styles.more} type="button" onClick={() => setLimit(limit + 12)}>Daha çox göstər</button>}
  </>;
}

function Schedule({ items }: { items: Item[] }) {
  return <div className={styles.grid}>
    {items.map(({ course, ...item }) => {
      if (!course?.schedule) return null;
      const [date, ...details] = course.schedule.split(", ");
      return <a key={item.id} className={styles.card} href={item.href}>
        <span className={styles.kicker}><CalendarDays size={17} aria-hidden="true"/>{date}</span>
        <h3>{item.title}</h3>
        {details.length > 0 && <p>{details.join(" · ").replace("saat ", "")}</p>}
        {course.trainer && <p><UserRound size={15} aria-hidden="true"/>{course.trainer}</p>}
        <span className={styles.link}>Proqrama bax <ArrowUpRight size={16} aria-hidden="true"/></span>
      </a>;
    })}
  </div>;
}

function Trainers({ items }: { items: Item[] }) {
  const trainers = new Map<string, Item[]>();
  for (const item of items) {
    const name = item.course?.trainer;
    if (name) trainers.set(name, [...(trainers.get(name) ?? []), item]);
  }
  return <div className={styles.trainers}>{Array.from(trainers, ([name, courses]) =>
    <article className={styles.card} key={name}>
      <header><span className={styles.initials} aria-hidden="true">{name.split(" ").map(word => word[0]).slice(0, 2).join("")}</span>
        <div><h3>{name}</h3><p>{courses.length} təlim</p></div>
      </header>
      {courses.map(item => <a className={styles.course} key={item.id} href={item.href}>
        {item.title}<ArrowUpRight size={17} aria-hidden="true"/>
      </a>)}
    </article>)}</div>;
}

export function ActivityCatalog({ active, business, contacts, courses, education, catalog, groups }: {
  active: string; business: Pick<Ownership, "id" | "subdomain">; contacts: Offer[];
  courses: Record<number, CourseInfo>; education: boolean; catalog: Listing[]; groups: CourseGroup[];
}) {
  if (active === "catalog") {
    const live = new Set(groups.map(group => group.id));
    const items = catalog.map(card => {
      const course = education ? courses[Number(card.id)] : undefined;
      if (!course?.schedule || live.has(Number(card.id))) return { card, course };
      return { card, course: { ...course, schedule: undefined } };
    });
    return <Catalog items={items} profileId={business.id}/>;
  }
  const academy = isAcademy(business) ? business.id : undefined;
  const items = contacts.map(item => ({
    ...item, href: destination(item, academy), course: courses[item.id],
  }));
  if (active === "schedule") {
    const byId = new Map(items.map(item => [item.id, item]));
    return <Schedule items={groups.flatMap(group => byId.get(group.id) ?? [])}/>;
  }
  return <Trainers items={items}/>;
}
