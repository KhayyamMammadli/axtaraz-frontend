"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, Eye, Pencil, SlidersHorizontal } from "lucide-react";
import { useTrialMemberships } from "./use-trial-memberships";
import { contactRate } from "./profile-metrics";
import { adEnd } from "./trial-ads";
import { currentMembership, termEnd, membershipSummary, type TrialMembership } from "./trial-membership";
import { TrialContext } from "./package-trial";
import { loadPublished, publishSnapshot } from "./trial-publication";
import {
  contactLabels,
  type ContactChannel,
  attachProfile,
  activeListings,
  pageAction,
  profilePath,
  trialProducts,
  type PageRef,
} from "./trial-page";
import { Contents, Inbox, type Run } from "./trial-interactions";
import { PersonalCard, TrialVisitor } from "./trial-visitor";
import { BusinessEditor } from "./business-editor";
import { Support } from "./advanced-support";
import { TrialTools } from "./trial-tools";
import { GrowthReport } from "./growth-report";
import { trialInsights } from "./business-insights";
import { PriceSync } from "./shop-price-sync";
import type { PackageQuote } from "./package-match";
import type { Trial } from "./package-trial-data";
import s from "./trial-page.module.css";

type Section = "edit" | "manage" | "visit";
type Loaded = { business: TrialMembership; value: Trial; plan: PackageQuote; run: Run; now: number };
function Tools({ business, value, plan, run, now }: Loaded) {
  const { rows, href } = useTrialMemberships();
  useEffect(() => {
    const hash = window.location.hash;
    if (hash !== "#support" && hash !== "#growth") return;
    const frame = requestAnimationFrame(() =>
      document.querySelector(hash)?.scrollIntoView({ block: "start" }),
    );
    return () => cancelAnimationFrame(frame);
  }, []);
  const inbox = useRef<HTMLDetailsElement>(null);
  const has = (id: number) => plan.ids.has(id);
  const support = business.activity?.support ?? { requests: [] };
  const queue = rows.flatMap((r) =>
    r.profile?.id === business.profile?.id ? support.requests : (r.activity?.support?.requests ?? []),
  );
  const { views = {}, reveals = 0, calls = 0, tickets = [], articles = [] } = business.activity ?? {};
  const { reviews = [], contacts = {}, trackedVisits = 0, contactVisits = 0 } = business.activity ?? {};
  const products = trialProducts(activeListings(business, now));
  const total = Object.values(views).reduce((a, b) => a + b, 0);
  return (
    <section className={s.wrap} aria-label="Biznesin idarə edilməsi">
      <h1>{business.name}</h1>
      <p>{plan.name} · Sınaq rejimi</p>
      <div className={s.metrics}>
        <div>
          Ümumi baxış<strong>{total}</strong>
        </div>
        <div>
          Nömrə açılıb<strong>{reveals}</strong>
        </div>
        <div>
          Zəngə klik<strong>{calls}</strong>
        </div>
        <div>
          Açıq müraciət<strong>{tickets.filter((t) => !t.closed).length}</strong>
        </div>
      </div>
      <div className={s.form}>
        <TrialTools business={business} plan={plan} value={value} now={now} />
        {has(35) && <details>
          <summary>Müştərilər necə əlaqə saxlayır?</summary>
          {has(57) && <p>Əlaqəyə keçid · {contactRate(contactVisits, trackedVisits) ?? "—"} ({contactVisits} / {trackedVisits} ziyarət).
            Hər ziyarətdə yalnız ilk əlaqə cəhdi sayılır. Nömrəni açmaq bu faizə daxil deyil.</p>}
          <p>Zəng · {calls}</p>
          {(Object.keys(contactLabels) as ContactChannel[]).map((key) =>
            <p key={key}>{contactLabels[key]} · {contacts[key] ?? 0}</p>
          )}
          <small>Hər üsul üzrə düyməyə kliklər sayılır. Klik mesajın göndərildiyini və ya zəngin baş tutduğunu göstərmir.</small>
        </details>}
        {has(23) && <details>
          <summary>Rəylər · {reviews.length}</summary>
          {!reviews.length && <p>Hələ rəy yoxdur.</p>}
          {reviews.map((r) => <form key={r.user + ":" + r.text} className={s.form} onSubmit={(event) => {
            event.preventDefault();
            const text = String(new FormData(event.currentTarget).get("reply") ?? "");
            run({ type: "reply", user: r.user, review: r.text, text });
          }}>
            <p>★ {r.stars} · {r.text}</p>
            <label>Biznesin cavabı<textarea name="reply" rows={3} required maxLength={800} defaultValue={r.reply} /></label>
            <button>{r.reply ? "Cavabı yenilə" : "Sınaq cavabını saxla"}</button>
            {r.reply && <p role="status">Sınaq cavabı · {r.reply}</p>}
          </form>)}
        </details>}
        {has(74) && (
          <GrowthReport
            data={trialInsights(business, value, now)}
            edit={profilePath(business.profile!.id) + "?view=edit"}
            listings={href}
            inbox={() => {
              if (inbox.current) {
                inbox.current.open = true;
                inbox.current.querySelector("summary")?.focus();
                inbox.current.scrollIntoView({ block: "center" });
              }
            }}
          />
        )}
        {has(19) && (
          <details
            style={{ scrollMarginTop: "clamp(84px, 15vw, 165px)" }}
            id="support"
            open={typeof window !== "undefined" && window.location.hash === "#support"}
          >
            <summary>
              {has(58) ? "Sürətli dəstək" : "Dəstək"}
              {has(80) ? " və fərdi menecer" : ""} ·{" "}
              {support.requests.filter((row) => row.resolved == null).length} açıq
            </summary>
            <Support
              has={has}
              trial={support}
              queue={queue}
              dispatch={(event) => run({ type: "help", event })}
            />
          </details>
        )}
        <details>
          <summary>Baxışların bölgüsü</summary>
          <p>Biznes səhifəsi · {views.profile ?? 0}</p>
          {business.listings?.map((a) => (
            <p key={a.id}>
              {a.title} · {views[a.id] ?? 0}
            </p>
          ))}
          <small>
            Bir səhifə açılışında hər elan bir dəfə sayılır. Zəng düyməsinə klik danışığın baş tutduğunu
            göstərmir.
          </small>
        </details>
        <details ref={inbox} open>
          <summary>Müraciətlər · {tickets.length}</summary>
          <Inbox business={business} run={run} owner />
        </details>
        {plan.ids.has(28) && (
          <details>
            <summary>{plan.ids.has(39) ? "Kampaniyalar və bloqlar" : "Kampaniyalar"}</summary>
            <Contents items={articles} posts={plan.ids.has(39)} run={run} />
          </details>
        )}
        {plan.ids.has(70) && (
          <details>
            <summary>Elan qiymətlərini Excel ilə yenilə</summary>
            {products.length ? (
              <PriceSync
                offers={products}
                applyListings={(next) => run({ type: "prices", previous: products, products: next })}
              />
            ) : (
              <p>Əvvəl məhsul elanı yerləşdirin.</p>
            )}
          </details>
        )}
        {plan.ids.has(31) && <PersonalCard id={business.profile!.id} value={value} plan={plan} />}
      </div>
    </section>
  );
}

function Revision({ business, value, plan }: Loaded) {
  const { save } = useTrialMemberships();
  const [draft, setDraft] = useState(value);
  const back = profilePath(business.profile!.id);
  async function approve() {
    const error = await publishSnapshot(draft, business.profile, (ref) =>
      save(
        (rows) => attachProfile(rows, business, ref, draft.name, Date.now()),
        "Biznesin adı, paketi və ya saxlanmış məlumatı dəyişib. Səhifəni yeniləyin.",
      ),
    );
    if (!error) location.assign(back);
    return error;
  }
  return (
    <TrialContext.Provider value={{ trial: draft, status: "saved", update: setDraft }}>
      <BusinessEditor
        initialPlan={plan.slug}
        initialPeriod={plan.days}
        draft={{ plan, back }}
        onApprove={approve}
      />
    </TrialContext.Provider>
  );
}

function Published({
  business,
  profile,
  section,
  now,
}: {
  business: TrialMembership;
  profile: PageRef;
  section: Section;
  now: number;
}) {
  const { save, href } = useTrialMemberships();
  const [value, setValue] = useState<Trial>();
  const [error, setError] = useState("");
  const { plan, currentDays } = membershipSummary(business, now);
  useEffect(() => {
    let active = true;
    loadPublished(profile)
      .then((trial) => {
        if (active) setValue(trial);
      })
      .catch(() => {
        if (active) setError("Saxlanmış məlumat tapılmadı.");
      });
    return () => {
      active = false;
    };
  }, [profile.version]);
  const run: Run = (action) => {
    const issue = save((rows) => {
      const row = rows.find((r) => r.profile?.id === profile.id && r.profile.version === profile.version);
      if (!row) return;
      const at = Date.now();
      const current = currentMembership(row, at);
      if (current.slug !== business.slug || current.term.start !== business.term.start) return;
      const updated = pageAction(current, action, at);
      if (updated) return rows.map((r) => (r === row ? updated : r));
    }, "Məlumat saxlanmadı. Daxil etdiyiniz məlumatı və paketin müddətini yoxlayın.");
    setError(issue ?? "");
    return !issue;
  };
  const path = profilePath(profile.id);
  const props = value && { business, value, plan, run, now: Math.max(now, Date.now()) };
  return (
    <>
      <nav className={s.nav} aria-label="Sınaq biznesi">
        <Link href={href}>
          <ArrowLeft size={16} />
          Bizneslərim
        </Link>
        <Link aria-current={section === "visit" ? "page" : undefined} href={path}>
          <Eye size={16} />
          Müştəri görünüşü
        </Link>
        <Link aria-current={section === "manage" ? "page" : undefined} href={path + "?view=manage"}>
          <SlidersHorizontal size={16} />
          İdarə et
        </Link>
        <Link aria-current={section === "edit" ? "page" : undefined} href={path + "?view=edit"}>
          <Pencil size={16} />
          Redaktə et
        </Link>
        <small>Sınaq · Yalnız bu brauzerdə</small>
      </nav>
      {error && (
        <p className={s.wrap} role="alert">
          {error}
        </p>
      )}
      {!currentDays ? (
        <p className={s.wrap}>Paketin müddəti bitib. Bizneslərim bölməsində paketi yeniləyin.</p>
      ) : props ? (
        section === "edit" ? (
          <Revision {...props} />
        ) : section === "visit" ? (
          <TrialVisitor {...props} />
        ) : (
          <Tools {...props} />
        )
      ) : (
        !error && <p className={s.wrap}>Səhifə açılır…</p>
      )}
    </>
  );
}

export function TrialWorkspace({ id, section }: { id: string; section: Section }) {
  const { rows, ready, href, error } = useTrialMemberships();
  const [now, setNow] = useState(0);
  useEffect(() => {
    const tick = () => setNow(Date.now());
    if (!now) tick();
    const start = Date.now();
    const expiries = rows.flatMap((row) => [
      termEnd(row.term),
      row.next ? termEnd(row.next) : 0,
      ...(row.activity?.articles ?? []).map((article) => article.until ?? 0),
      ...(row.listings ?? []).map((ad) => adEnd(ad)),
    ]);
    const delay = expiries.reduce((ms, at) => (at > start ? Math.min(ms, at - start) : ms), 60000);
    const timer = window.setTimeout(tick, delay);
    window.addEventListener("focus", tick);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("focus", tick);
    };
  }, [rows, now]);
  const row = rows.find((item) => item.profile?.id === id);
  if (!ready || !now) return <p className={s.wrap}>Yüklənir…</p>;
  if (!row?.profile)
    return (
      <div className={s.wrap}>
        <p>{error || "Bu sınaq biznesi yalnız yaradıldığı hesabda və brauzerdə açılır."}</p>
        <Link href={href}>Bizneslərim</Link>
      </div>
    );
  const business = currentMembership(row, now);
  return (
    <Published
      key={id + row.profile.version + business.slug + business.term.start}
      business={business}
      profile={row.profile}
      section={section}
      now={now}
    />
  );
}
