"use client";

import { ArrowUpRight, Eye, Heart, Phone } from "lucide-react";
import { periodChange } from "@/features/account/report-values";
import { validCount } from "./profile-metrics-counts";
import { ownerProfileStats, ownerMetrics, type OwnerMetrics } from "./profile-metrics";
import styles from "./profile-analytics.module.css";


const groups = [
  { title: "Görünürlük", icon: Eye, fields: [
    "profile_views", "products_views_sum",
    "profile_unique_visitors", "views",
  ] },
  { title: "Müştəri marağı", icon: Heart, fields: [
    "card_downloads",
    "follow_clicks", "favorites",
    "followers", "inquiries",
  ] },
  { title: "Əlaqə", icon: Phone, fields: [
    "phone_reveals", "phone_clicks", "message_clicks",
    "whatsapp_clicks", "email_clicks", "telegram_clicks",
    "connected_calls", "messages_sent",
  ] },
  { title: "Keçidlər", icon: ArrowUpRight, fields: [
    "website_clicks", "qr_visits",
    "social_clicks",
  ] },
] as const;

function fmt(value: unknown) {
  return validCount(value)?.toLocaleString("az-AZ") ?? "—";
}

type ReportProps = {
  data: OwnerMetrics;
  previous?: OwnerMetrics;
  networks?: { name: string; clicks: number }[];
};

export function BusinessAnalytics({ data, previous, networks }: ReportProps) {
  const { visits: rate, visitors: people, hasValue } = ownerProfileStats(data);
  const contacted = data.profile_contact_visits;
  const knownSocial = networks?.reduce((total, item) => total + item.clicks, 0) ?? 0;
  return <section className={styles.analytics} aria-label="Biznes göstəriciləri">
    <div className={styles.rate} aria-live="polite">
      <div>
        <h3>Əlaqəyə keçid</h3>
        <p>{rate ? <>Ümumi ziyarət sayı {fmt(data.profile_views)} olub. Əlaqə düyməsinə {fmt(contacted)} ziyarətdə basılıb.</>
          : data.profile_views === 0 ? "Profilə ilk ziyarətdən sonra faiz görünəcək." : "Faizi hesablamaq üçün məlumat çatmır."}</p>
        {people && <p>Fərqli ziyarətçilər üzrə bu göstərici {people} təşkil edir.</p>}
      </div>
      <strong>{rate ?? "—"}</strong>
      <small>Bir ziyarətdə bir neçə əlaqə düyməsinə basılsa da, həmin ziyarət bir dəfə sayılır.</small>
    </div>
    <div className={styles.grid}>
      {groups.map(({ title, icon: Icon, fields }) => {
        const rows = fields.filter(hasValue);
        return <section className={styles.group} key={title} aria-label={title}>
          <h3><span><Icon size={18} aria-hidden="true"/></span>{title}</h3>
          {rows.length ? <dl>{rows.map((key) => {
            const delta = previous && periodChange(data[key]!, previous[key]);
            return <div key={key}>
              <dt>{ownerMetrics[key]}</dt>
              <dd>{delta && <small>{delta}</small>}{fmt(data[key])}</dd>
            </div>;
          })}</dl> : <p>Hələ məlumat yoxdur.</p>}
          {title === "Görünürlük" && data.profile_unique_visitors == null &&
            <p>Eyni adam profili yenidən açanda baxış sayı artır.</p>}
          {title === "Əlaqə" && data.phone_reveals != null &&
            <p>Nömrəni açmaq əlaqə faizinə daxil olmur.</p>}
          {title === "Əlaqə" && <p>Klik zəngin baş tutduğunu və ya mesajın göndərildiyini təsdiqləmir.</p>}
          {title === "Keçidlər" && Boolean(networks?.length) && <details>
            <summary>Şəbəkələr üzrə bax</summary>
            <dl>{networks?.map(({ name, clicks }) => <div key={name}><dt>{name}</dt><dd>{fmt(clicks)}</dd></div>)}
              {(data.social_clicks ?? 0) > knownSocial &&
                <div><dt>Şəbəkəsi qeydə alınmayan</dt><dd>{fmt(data.social_clicks! - knownSocial)}</dd></div>}
            </dl>
          </details>}
        </section>;
      })}
    </div>
  </section>;
}
