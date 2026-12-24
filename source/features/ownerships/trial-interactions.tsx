import { normalizeCatalogText } from "../search/catalog-option-matching";
import { useState } from "react";
import { useSession } from "../auth/session";
import { BusinessDialog } from "./business-dialog";
import { paymentTime } from "../payments/payment-review";
import { bakuTimestamp } from "./business-time";
import { businessPhoneNumber } from "./business-contact";
import type { TrialAd } from "./trial-ads";
import type { TrialMembership } from "./trial-membership";
import type { Article, PageAction, Ticket } from "./trial-page";
import { money } from "./owner-workspace";
import s from "./trial-page.module.css";

export type Run = (action: PageAction) => boolean;
export type RequestKind = Ticket["kind"];
const labels = {
  price: "Qiymət soruş",
  callback: "Geri zəng sifariş et",
  message: "Mesaj yaz",
  support: "Problemi bildir",
};
const stamp = (at: number) => paymentTime(new Date(at).toISOString());
export function NewRequest({
  kind,
  ads,
  business,
  initial,
  run,
  close,
}: {
  kind: RequestKind;
  ads: TrialAd[];
  business: string;
  initial?: string;
  run: Run;
  close: () => void;
}) {
  const [ad, setAd] = useState(initial);
  const [sent, setSent] = useState("");
  const [error, setError] = useState("");
  const callback = kind === "callback";
  return (
    <BusinessDialog title={labels[kind]} subtitle={business + " · Sınaq"} onClose={close}>
      {sent ? (
        <div className={s.form}>
          <strong role="status">Müraciət qeydə alındı · № {sent.slice(0, 8)}</strong>
          <p>Cavabı «Müraciətlərim»də izləyə bilərsiniz.</p>
          <button onClick={close}>Oldu</button>
        </div>
      ) : (
        <form
          className={s.form}
          onSubmit={(event) => {
            event.preventDefault();
            const values = new FormData(event.currentTarget);
            const read = (key: string) => String(values.get(key) ?? "").trim();
            const phone = read("phone"),
              when = read("when"),
              text = read("text");
            if (!text) return setError("Müraciəti yazın.");
            if (callback && !businessPhoneNumber(phone)) return setError("Mobil nömrəni yoxlayın.");
            if (callback && !(bakuTimestamp(when) > Date.now())) return setError("Gələcək vaxt seçin.");
            const id = crypto.randomUUID();
            if (
              run({
                type: "ticket",
                item: {
                  id,
                  kind,
                  text,
                  ad,
                  created: Date.now(),
                  ...(callback && { phone, when, consent: values.has("consent") }),
                },
              })
            )
              setSent(id);
            else setError("Müraciət saxlanmadı. Elanı və paketi yoxlayın.");
          }}
        >
          {kind === "price" && ads.length > 0 && (
            <label>
              Elan
              <select value={ad ?? ""} onChange={(e) => setAd(e.target.value || undefined)}>
                <option value="">Ümumi sorğu</option>
                {ads.map((a) => (
                  <option value={a.id} key={a.id}>
                    {a.title}
                  </option>
                ))}
              </select>
            </label>
          )}
          {callback && (
            <>
              <label>
                Telefon
                <input name="phone" type="tel" required maxLength={20} />
              </label>
              <label>
                Uyğun vaxt · Bakı vaxtı ilə
                <input type="datetime-local" required name="when" />
              </label>
              <label>
                <input type="checkbox" name="consent" required /> Mənə zəng edilməsinə razıyam
              </label>
            </>
          )}
          <label>
            Müraciət
            <textarea
              name="text"
              maxLength={1000}
              required
              defaultValue={
                callback
                  ? "Mənə zəng etməyinizi xahiş edirəm."
                  : kind === "price"
                    ? "Qiymət barədə məlumat verə bilərsiniz?"
                    : ""
              }
            />
          </label>
          <p>Sınaq yalnız bu brauzerdədir. Real mesaj göndərilmir.</p>
          {error && <p role="alert">{error}</p>}
          <button>Göndər</button>
        </form>
      )}
    </BusinessDialog>
  );
}

export function Inbox({ business, run, owner }: { business: TrialMembership; run: Run; owner?: boolean }) {
  const [filter, setFilter] = useState("all");
  const all = business.activity?.tickets ?? [];
  const shown = all.filter((t) => filter === "all" || (filter === "closed" ? !!t.closed : !t.closed));
  return (
    <div className={s.form}>
      <label>
        Müraciətlər
        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="all">Hamısı · {all.length}</option>
          <option value="open">Açıq · {all.filter((t) => !t.closed).length}</option>
          <option value="closed">Bağlı · {all.filter((t) => t.closed).length}</option>
        </select>
      </label>
      {!shown.length && <p>Bu siyahı boşdur.</p>}
      {shown.map((t) => (
        <details key={t.id}>
          <summary>
            {labels[t.kind]} · № {t.id.slice(0, 8)} · {t.closed ? "Bağlı" : t.answer ? "Cavab verilib" : "Açıq"}
          </summary>
          <small>
            {stamp(t.created)} {t.ad && " · " + (business.listings?.find((a) => a.id === t.ad)?.title ?? "Elan")}
          </small>
          <p>{t.text}</p>
          {t.phone && (
            <p>
              {t.phone} · {t.when?.replace("T", " ")} · Bakı vaxtı · Zəngə razılıq verilib
            </p>
          )}
          {t.answer && <p>Cavab · {t.answer}</p>}
          {t.closed && <small>Bağlanıb · {stamp(t.closed)}</small>}
          {owner && !t.closed && (
            <form
              className={s.form}
              onSubmit={(e) => {
                e.preventDefault();
                const data = new FormData(e.currentTarget);
                run({ type: "answer", id: t.id, text: String(data.get("reply")), close: data.has("close") });
              }}
            >
              <label>
                {t.kind === "support" ? "Dəstək cavabını sına" : "Cavab"}
                <textarea required name="reply" maxLength={1000} defaultValue={t.answer} />
              </label>
              <label>
                <input type="checkbox" name="close" /> Müraciəti bağla
              </label>
              <button>Cavabı saxla</button>
            </form>
          )}
        </details>
      ))}
    </div>
  );
}

export function Reviews({ business, run }: { business: TrialMembership; run: Run }) {
  const { customer } = useSession();
  const items = business.activity?.reviews ?? [];
  const mine = items.find((item) => item.user === customer?.id);
  const average = items.length ? (items.reduce((sum, r) => sum + r.stars, 0) / items.length).toFixed(1) : "";
  return (
    <div className={s.form}>
      <h2>Rəylər {average && "· ★ " + average}</h2>
      {customer ? (
        <form
          className={s.form}
          onSubmit={(e) => {
            e.preventDefault();
            const fields = new FormData(e.currentTarget);
            run({
              type: "review",
              item: {
                user: customer.id,
                stars: Number(fields.get("stars")),
                text: String(fields.get("text")).trim(),
              },
            });
          }}
        >
          <label>
            Qiymət
            <select name="stars" defaultValue={mine?.stars ?? 5}>
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>
                  {n} ulduz
                </option>
              ))}
            </select>
          </label>
          <label>
            Rəy
            <textarea name="text" defaultValue={mine?.text} required maxLength={700} />
          </label>
          <button>{mine ? "Rəyi yenilə" : "Rəyi saxla"}</button>
        </form>
      ) : (
        <p>Rəy bildirmək üçün hesabınıza daxil olun.</p>
      )}
      {items.map((r) => (
        <p key={r.user}>
          ★ {r.stars} · {r.text}
          {r.reply && <><br /><strong>Biznesin cavabı</strong> · {r.reply}</>}
        </p>
      ))}
    </div>
  );
}

export function Contents({ items, run, posts }: { items: Article[]; run: Run; posts: boolean }) {
  const [campaign, setCampaign] = useState(true);
  const [error, setError] = useState("");
  return (
    <div className={s.form}>
      <form
        className={s.form}
        onSubmit={(e) => {
          e.preventDefault();
          const values = new FormData(e.currentTarget);
          const until = campaign ? bakuTimestamp(String(values.get("until"))) : undefined;
          if (campaign && !(Number(until) > Date.now())) return setError("Gələcək bitmə vaxtını seçin.");
          if (
            run({
              type: "article",
              item: {
                id: crypto.randomUUID(),
                type: campaign ? "campaign" : "post",
                until,
                title: String(values.get("title")).trim(),
                body: String(values.get("body")).trim(),
              },
            })
          ) {
            e.currentTarget.reset();
            setError("");
          }
        }}
      >
        {posts && (
          <label>
            Bölmə
            <select
              value={campaign ? "campaign" : "post"}
              onChange={(e) => setCampaign(e.target.value === "campaign")}
            >
              <option value="campaign">Kampaniyalar</option>
              <option value="post">Bloqlar</option>
            </select>
          </label>
        )}
        <label>
          Başlıq
          <input required name="title" maxLength={120} />
        </label>
        <label>
          Mətn
          <textarea required name="body" maxLength={4000} />
        </label>
        {campaign && (
          <label>
            Bitmə vaxtı · Bakı vaxtı ilə
            <input required name="until" type="datetime-local" />
          </label>
        )}
        {error && <p role="alert">{error}</p>}
        <button>{campaign ? "Kampaniya əlavə et" : "Yazı əlavə et"}</button>
      </form>
      {items
        .filter((item) => posts || item.type === "campaign")
        .map((item) => (
          <details key={item.id}>
            <summary>
              {item.title} {item.until && item.until <= Date.now() && "· Bitib"}
            </summary>
            <p>{item.body}</p>
            <button onClick={() => run({ type: "remove", id: item.id })}>Sil</button>
          </details>
        ))}
    </div>
  );
}

export function Catalog({
  compact,
  ads,
  view,
  ask,
}: {
  compact?: boolean;
  ads: TrialAd[];
  view: (id: string) => void;
  ask?: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<TrialAd>();
  const matched = ads.filter((a) => normalizeCatalogText(a.title).includes(normalizeCatalogText(query)));
  const ad = selected && ads.find((a) => a.id === selected.id);
  return (
    <div className={s.form}>
      {!compact && (
        <input
          aria-label="Biznesin elanlarında axtar"
          type="search"
          placeholder="Biznesin elanlarında axtar"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
      )}
      {!matched.length && <p>Uyğun elan yoxdur.</p>}
      <div className={s.tiles}>
        {matched.map((a) => (
          <button
            key={a.id}
            onClick={() => {
              view(a.id);
              setSelected(a);
            }}
          >
            <small>{a.kind === "job" ? "Vakansiya" : a.kind === "service" ? "Xidmət" : "Məhsul"}</small>
            {a.title}
            <strong>{money(a.price)}</strong>
          </button>
        ))}
      </div>
      {ad && (
        <BusinessDialog
          title={ad.title}
          subtitle={"Sınaq elanı · " + stamp(ad.at)}
          onClose={() => setSelected(undefined)}
        >
          <div className={s.form}>
            <h2>
              {ad.kind === "job" ? "Aylıq maaş · " : ""}
              {money(ad.price)}
            </h2>
            {ask && ad.kind !== "job" && (
              <button
                onClick={() => {
                  setSelected(undefined);
                  ask(ad.id);
                }}
              >
                Qiymət soruş
              </button>
            )}
          </div>
        </BusinessDialog>
      )}
    </div>
  );
}
