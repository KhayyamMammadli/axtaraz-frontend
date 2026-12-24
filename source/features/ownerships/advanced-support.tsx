import { useEffect, useState } from "react";
import { Clock3, MessagesSquare, UserRound } from "lucide-react";
import {
  deadline,
  supportOrder,
  validTargets,
  type HelpRequest,
  type HelpTopic,
  type SupportTrial,
  type SupportEvent,
} from "./advanced-support-trial";
import s from "./owner-workspace.module.css";
import c from "./growth-support.module.css";

type Props = {
  has: (id: number) => boolean;
  trial: SupportTrial;
  dispatch: (event: SupportEvent) => boolean;
  queue?: HelpRequest[];
};
const time = new Intl.DateTimeFormat("de-DE", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Baku",
});
const topics = {
  general: "Səhifə və elanlar",
  advice: "İnkişaf üzrə məsləhət",
  custom: "Forma və ya proqram bağlantısı",
};

function deadlines(row: HelpRequest, now: number) {
  const { targets } = row;
  if (!targets) return [];
  return (["response", "resolution"] as const).map((key) => {
    const end = key === "response" ? row.answered : row.resolved;
    return {
      label: key === "response" ? "İlk cavab" : "Həll",
      end,
      ...deadline(row.opened, targets[key], end, now, true),
    };
  });
}

function Case({
  row,
  now,
  dispatch,
  has,
  position,
}: { row: HelpRequest; now: number; position: number } & Pick<Props, "dispatch" | "has">) {
  const [message, write] = useState("");
  const timing = deadlines(row, now);
  const waiting = row.answered == null;
  const late = timing.some((t) => t.state === "Vaxt keçib");
  return (
    <section className={c.case}>
      <div className={c.head}>
        <strong>
          № {row.id} · {topics[row.topic]}
        </strong>
        <span>{row.resolved != null ? "Həll olunub" : waiting ? "Cavab gözləyir" : "Araşdırılır"}</span>
      </div>
      <small>
        {time.format(row.opened)}
        {row.critical ? " · Kritik" : ""}
        {row.priority ? " · Üstün növbə" : ""}
        {waiting && position > 0 ? " · Sıranız " + position : ""}
      </small>
      <p>
        {row.system && <b>{row.system} · </b>}
        {row.text}
      </p>
      {row.manager && <small>Menecer · {row.manager}</small>}
      {!!timing.length && (
        <div className={c.pair}>
          {timing.map((t) => (
            <div key={t.label}>
              <b>
                {t.label} · {t.state}
              </b>
              <small>Son vaxt · {time.format(t.due)}</small>
              {t.end != null && <small>Faktiki vaxt · {time.format(t.end)}</small>}
            </div>
          ))}
        </div>
      )}
      {late && <p role="alert">Müddət keçib. Dəstək rəhbərinin müdaxiləsi lazımdır.</p>}
      {row.reply && (
        <p>
          <b>{row.answeredBy || "Dəstək"} · </b>
          {row.reply}
        </p>
      )}
      {row.solution && (
        <p>
          <b>Həll · </b>
          {row.solution}
        </p>
      )}
      {row.resolved == null &&
        (has(80) && !row.manager ? (
          <small>Əvvəl bu biznesə menecer təyin edin.</small>
        ) : (
          <details key={String(waiting)}>
            <summary>{waiting ? "Cavabı sına" : "Həlli qeyd et"}</summary>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (dispatch({ type: waiting ? "reply" : "resolve", id: row.id, text: message })) write("");
              }}
            >
              <label>
                {waiting ? "Dəstəyin cavabı" : "Problem necə həll olundu?"}
                <textarea required maxLength={800} value={message} onChange={(e) => write(e.target.value)} />
              </label>
              <button disabled={!message.trim()}>{waiting ? "Cavabı saxla" : "Müraciəti bağla"}</button>
            </form>
          </details>
        ))}
    </section>
  );
}

function Manager({ trial, dispatch }: Pick<Props, "trial" | "dispatch">) {
  const [name, rename] = useState("");
  const [first, setFirst] = useState(String(trial.targets?.response ?? ""));
  const [last, setLast] = useState(String(trial.targets?.resolution ?? ""));
  const valid = validTargets(Number(first), Number(last));
  return (
    <section className={c.manager}>
      <div className={c.head}>
        <strong>
          <UserRound size={17} /> Fərdi menecer və texniki dəstək
        </strong>
      </div>
      <p>
        {trial.manager
          ? "Meneceriniz · " + trial.manager
          : "Sınaq üçün bu biznesə menecer təyin edin. Açıq müraciətləri həmin menecer izləyəcək."}
      </p>
      <details open={!trial.manager}>
        <summary>{trial.manager ? "Meneceri dəyiş" : "Menecer təyin et"}</summary>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (dispatch({ type: "manager", name })) rename("");
          }}
        >
          <label>
            Menecerin adı
            <input
              placeholder="Sınaq adı yazın"
              maxLength={60}
              required
              value={name}
              onChange={(e) => rename(e.target.value)}
            />
          </label>
          <button disabled={!name.trim() || name.trim() === trial.manager}>Meneceri yadda saxla</button>
        </form>
      </details>
      <details>
        <summary>Cavab və həll vaxtı</summary>
        <p>
          İş günləri 09:00–18:00, Bakı vaxtı. Hər iki müddət müraciət açıldıqda başlayır. Dəyişiklik yalnız
          yeni sorğulara aiddir.
        </p>
        <small role="status">
          {trial.targets
            ? "İlk cavab · " + trial.targets.response + " saat, həll · " + trial.targets.resolution + " saat"
            : "Adi sorğu üçün 1 və 8 iş saatı, kritik hal üçün 30 dəqiqə və 4 iş saatı."}
        </small>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (valid)
              dispatch({ type: "targets", targets: { response: Number(first), resolution: Number(last) } });
          }}
        >
          <div className={c.inputs}>
            {[first, last].map((value, i) => (
              <label key={i}>
                {i ? "Həll (saat)" : "İlk cavab (saat)"}
                <input
                  inputMode="numeric"
                  value={value}
                  maxLength={3}
                  onChange={(e) => (i ? setLast : setFirst)(e.target.value.replace(/\D/g, ""))}
                />
              </label>
            ))}
          </div>
          {first && last && !valid && (
            <small role="alert">1–720 saat seçin. Həll vaxtı ilk cavabdan tez ola bilməz.</small>
          )}
          <button disabled={!valid}>Sınaq vaxtlarını tətbiq et</button>
        </form>
      </details>
    </section>
  );
}

export function Support({ has, trial, dispatch, queue }: Props) {
  const [now, tick] = useState(Date.now);
  const [topic, choose] = useState<HelpTopic>("general");
  const [text, write] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [notice, setNotice] = useState("");
  const rows = [...trial.requests].sort(supportOrder);
  const line = (queue ?? rows).filter((r) => r.answered == null).sort(supportOrder);
  const active = rows.some((r) => r.resolved == null && r.targets);
  useEffect(() => {
    if (!active) return;
    tick(Date.now());
    const timer = window.setInterval(() => tick(Date.now()), 15000);
    return () => clearInterval(timer);
  }, [active]);
  const late = rows.filter((r) => deadlines(r, now).some((t) => t.state === "Vaxt keçib")).length;
  return (
    <div className={c.support}>
      <small>Sınaq rejimi · Sorğular komandaya göndərilmir. Şəxsi məlumat yazmayın.</small>
      {has(80) && <Manager trial={trial} dispatch={dispatch} />}
      <div className={c.head}>
        <strong>
          <MessagesSquare size={17} />
          {has(58) ? "Sürətli dəstək" : "Dəstək"}
        </strong>
        {!!late && (
          <span role="alert">
            <Clock3 size={15} />
            {late} gecikmə
          </span>
        )}
      </div>
      <p>
        {has(58) ? "Eyni vaciblikdə olan sorğularda paketinizə görə üstünlük alırsınız. " : ""}Sistem
        işləmirsə, kritik müraciətlərə ilk növbədə baxılır.
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          e.stopPropagation();
          const data = new FormData(e.currentTarget);
          if (
            !dispatch({
              type: "create",
              text,
              topic,
              system: String(data.get("system") ?? ""),
              critical: data.has("critical"),
            })
          )
            return;
          setNotice("Müraciət sınaq növbəsinə əlavə olundu.");
          write("");
          choose("general");
          e.currentTarget.reset();
        }}
      >
        {has(74) && (
          <label>
            Mövzu
            <select value={topic} onChange={(e) => choose(e.target.value as HelpTopic)}>
              <option value="general">{topics.general}</option>
              <option value="advice">{topics.advice}</option>
              {has(79) && <option value="custom">{topics.custom}</option>}
            </select>
          </label>
        )}
        {topic === "custom" && (
          <label>
            Forma və ya proqramın adı
            <input
              name="system"
              placeholder="Məsələn, anbar proqramı"
              required
              maxLength={100}
              pattern=".*\S.*"
            />
          </label>
        )}
        <label>
          {topic === "advice" ? "Nə barədə məsləhət istəyirsiniz?" : "Nə baş verib?"}
          <textarea
            rows={2}
            required
            maxLength={800}
            value={text}
            onChange={(e) => {
              write(e.target.value);
              setNotice("");
            }}
            placeholder={
              topic === "advice"
                ? "Məhsulları necə daha yaxşı təqdim edə bilərəm?"
                : "Məsələn, elanım açılmır."
            }
          />
        </label>
        {topic !== "advice" && (
          <label className={s.check}>
            <input type="checkbox" name="critical" />
            Kritik hal · İş tam dayanıb
          </label>
        )}
        <button className={s.primary} disabled={!text.trim()}>
          Sınaq müraciəti yarat
        </button>
        {notice && <small role="status">{notice}</small>}
      </form>
      {!!rows.length && (
        <>
          <small>
            Sıra yalnız bu hesabın sınaq müraciətlərinə əsaslanır. Vaxtlar Bakı vaxtı ilə göstərilir.
          </small>
          {rows.map((row) => (
            <Case
              key={row.id}
              row={row}
              position={line.indexOf(row) + 1}
              has={has}
              now={now}
              dispatch={dispatch}
            />
          ))}
          {confirm ? (
            <div className={c.head}>
              <button type="button" onClick={() => setConfirm(false)}>
                Geri
              </button>
              <button
                type="button"
                onClick={() => {
                  if (dispatch({ type: "clear" })) {
                    setConfirm(false);
                    setNotice("");
                  }
                }}
              >
                Bəli, sorğuları sil
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => setConfirm(true)}>
              Sınaq müraciətlərini təmizlə
            </button>
          )}
        </>
      )}
    </div>
  );
}
