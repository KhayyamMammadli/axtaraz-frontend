import { ArrowUpRight, BriefcaseBusiness, CalendarDays, GraduationCap, Handshake, Star } from "lucide-react";
import type { ReactNode } from "react";
import type { Ownership } from "./api";
import type { Listing } from "@/features/listings/data";
import type { BlogPost } from "@/features/posts/api";
import { PostCard } from "@/features/posts/post-card";
import { BusinessListingGrid } from "./business-listing-grid";
import type { Portfolio } from "./portfolio";
import type { profileTrust } from "./profile-trust";
import type { MenuItem } from "./profile-menu";
import type { CourseGroup } from "./course-groups";
import { SectionList, type ProfileRows } from "./section-list";
import { QuestionsPreview } from "./business-discovery-fields";
import { BusinessHours } from "./business-hours";
import { BusinessLocation } from "./business-location";
import styles from "./storefront.module.css";

const benefits = [
  { icon: Handshake, title: "İşgüzar əlaqələr", text: "Ofis ziyarətləri və sahibkarlarla görüşlər" },
  { icon: GraduationCap, title: "Peşəkar inkişaf", text: "Akademiya təlimləri və fərdi biznes məsləhətləri" },
  { icon: BriefcaseBusiness, title: "Biznesin tanıdılması", text: "Tribuna görüşləri və təqdimat imkanları" },
];

type Props = {
  rows: ProfileRows;
  onPhone?: () => void;
  blocks: MenuItem[];
  sections: MenuItem[];
  business: Ownership;
  intro: string;
  featured: Listing[];
  discounts: Listing[];
  catalogCount: number;
  groups: CourseGroup[];
  portfolio: Portfolio;
  partners?: ReactNode;
  reviews: ReturnType<typeof profileTrust>["reviews"];
  posts: BlogPost[];
  gallery: string[];
  open: (section: string) => void;
  preview: (image: string) => void;
};

export function StorefrontView({ rows, onPhone, blocks, sections, business, intro, featured, discounts, catalogCount, groups,
  portfolio, partners, reviews, posts, gallery, open, preview }: Props) {
  const menu = new Map(sections.map(item => [item.id, item.label]));
  const target = menu.has("inventory") ? "inventory" : menu.has("catalog") ? "catalog" : menu.has("membership") ? "membership" : "inventory";
  const count = target === "membership" ? 4 : catalogCount;
  const more = target === "membership" ? "Paketlərə bax" : target === "catalog" && menu.get(target) === "Təlimlər" ? "Bütün təlimlər" : "Bütün elanlar";

  return blocks.map(({ id, label }) => {
    function panel(destination: string, link: string, body: ReactNode) {
      return <section className={styles.panel} data-storefront={id} key={id}>
        <div className={styles.heading}>
          <h2>{label}</h2>
          {menu.has(destination) && <button type="button" data-preview-toggle onClick={() => open(destination)}>
            {link}<ArrowUpRight size={16} aria-hidden="true"/>
          </button>}
        </div>
        {body}
      </section>;
    }
    const items = rows[id as keyof ProfileRows];
    if (items?.length) return panel(id, "Hamısına bax", id === "faq" ? <QuestionsPreview rows={items.slice(0, 4)}/>
      : <SectionList section={id as keyof ProfileRows} rows={items.slice(0, 3)} onPhone={onPhone}/>);
    switch (id) {
      case "intro": return panel("about", "Ətraflı", <p className={styles.intro}>{intro}</p>);
      case "featured": return panel(target, more + " (" + count + ")", <BusinessListingGrid items={featured} profileId={business.id}/>);
      case "discounts": return discounts.length ? panel("discounts", "Bütün kampaniyalar",
        <BusinessListingGrid items={discounts} profileId={business.id}/>) : null;
      case "benefits": return panel("membership", "Paketlərə bax", <div className={styles.benefits}>
        {benefits.map(({ icon: Icon, title, text }) => <article key={title}>
          <Icon size={22} aria-hidden="true"/><h3>{title}</h3><p>{text}</p>
        </article>)}
      </div>);
      case "upcoming": return panel("schedule", "Qrup cədvəli", <ul className={styles.groups}>
        {groups.slice(0, 3).map(group => <li key={group.key}><CalendarDays size={18} aria-hidden="true"/>
          <div><strong>{group.title}</strong><span>{group.schedule}</span></div></li>)}
      </ul>);
      case "portfolio": return panel("portfolio", "Hamısına bax", partners ?? <>
        {portfolio.projects.length > 0 && <div className={styles.tiles}>
          {portfolio.projects.slice(0, 2).map(project => <article key={project.id}>
            <h3>{project.title}</h3><p>{project.result || project.description}</p>
          </article>)}
        </div>}
        {portfolio.clients.length > 0 && <ul className={styles.clients}>
          {portfolio.clients.slice(0, 6).map(client => <li key={client.id}>
            {client.logo && <img src={client.logo} alt={client.name} referrerPolicy="no-referrer" loading="lazy"
              onError={event => { event.currentTarget.hidden = true; event.currentTarget.nextElementSibling?.removeAttribute("hidden"); }}/>}
            <span hidden={!!client.logo}>{client.name}</span>
          </li>)}
        </ul>}
      </>);
      case "ratings": return panel("ratings", "Bütün rəylər", <div className={styles.tiles}>
        {reviews.slice(0, 2).map(review => <article key={review.id}>
          <h3><Star size={16} aria-hidden="true"/> {review.stars}/5 · {review.author || "İstifadəçi"}</h3>
          <p>{review.text}</p>
        </article>)}
      </div>);
      case "contact": return panel("contact", "Əlaqə məlumatları", <div className={styles.contact}>
        <BusinessLocation business={business}/><BusinessHours business={business}/>
      </div>);
      case "gallery": return panel(menu.has("portfolio") ? "portfolio" : "gallery", "Hamısına bax", <div className={styles.photos}>
        {gallery.slice(0, 4).map((src, index) => <button key={src} type="button" onClick={() => preview(src)}>
          <img src={src} loading="lazy" alt={business.title + " · " + (index + 1)}/></button>)}
      </div>);
      case "posts": return panel("posts", "Bütün bloqlar", <div className={styles.tiles}>
        {posts.slice(0, 2).map(post => <PostCard key={post.id} post={post}/>)}
      </div>);
    }
  });
}
