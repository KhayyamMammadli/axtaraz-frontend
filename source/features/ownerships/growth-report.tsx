import { ArrowUpRight, ChartNoAxesColumn, Lightbulb } from "lucide-react";
import type { Insights } from "./business-insights";
import s from "./growth-support.module.css";

export function GrowthReport({
  data,
  edit,
  listings,
  inbox,
}: {
  data: Insights;
  edit?: string;
  listings?: string;
  inbox?: () => void;
}) {
  const { ranked, period, tips, inquiries } = data;
  return (
    <section id="growth" className={s.report} aria-label="Biznesin inkişafı üzrə tövsiyələr">
      <header>
        <span>
          <Lightbulb size={19} />
          İnkişaf tövsiyələri
        </span>
        <small>{period}</small>
      </header>
      <p>
        {data.profileViews != null && data.profileViews + " profil baxışı · "}
        {inquiries} müştəri müraciəti
        {ranked.length > 0 && " · " + ranked.length + " elana baxılıb"}
      </p>
      {tips.map((t) => (
        <div className={s.tip} key={t.title}>
          <strong>{t.title}</strong>
          <p>{t.text}</p>
          {t.action === "inbox" && inbox && (
            <button type="button" onClick={inbox}>
              Müraciətlərə bax <ArrowUpRight size={15} />
            </button>
          )}
          {t.action === "profile" && edit && (
            <a href={edit}>
              Profili redaktə et <ArrowUpRight size={15} />
            </a>
          )}
          {t.action === "ads" && listings && (
            <a href={listings}>
              Bizneslərimə keç <ArrowUpRight size={15} />
            </a>
          )}
        </div>
      ))}
      {!!ranked.length && (
        <details>
          <summary>
            <ChartNoAxesColumn size={17} /> Elanlar üzrə nəticələr
          </summary>
          {ranked.map((ad, i) => (
            <div className={s.rank} key={i}>
              <b>{ad.title}</b>
              <span>
                {ad.views} baxış{ad.inquiries != null && " · " + ad.inquiries + " qiymət sorğusu"}
              </span>
              <i style={{ width: (100 * ad.views!) / ranked[0].views! + "%" }} />
            </div>
          ))}
          <small>Yalnız qeydə alınan baxışlar göstərilir. Eyni şəxs bir neçə dəfə baxa bilər.</small>
        </details>
      )}
    </section>
  );
}
