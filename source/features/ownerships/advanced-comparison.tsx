import { useState } from "react";
import { amountInCoins, money } from "./owner-workspace";
import { distribution, comparableTraffic, comparablePrices, pricesById, perHundred } from "./advanced-analysis";
import type { Product } from "./shop-trial";
import s from "./owner-workspace.module.css";
import c from "./advanced.module.css";

const scenarios = [
  { title: "Təlim mərkəzləri · Bakı", visits: 250, contacts: 25, peers: [[200, 12], [250, 20], [100, 10], [300, 22], [150, 16]] },
  { title: "Gözəllik salonları · Bakı", visits: 300, contacts: 24, peers: [[300, 36], [400, 44], [150, 15], [200, 20], [150, 17]] },
  { title: "Avtoservislər · Gəncə", visits: 120, contacts: 9, peers: [[150, 12], [200, 10]] },
];
const weekSamples = [
  { visits: 60, contacts: 9, peers: [[55, 7], [40, 4], [30, 3], [45, 4], [30, 2]] },
  { visits: 80, contacts: 10, peers: [[70, 10], [80, 7], [60, 5], [45, 6], [45, 5]] },
  { visits: 32, contacts: 3, peers: [[30, 2], [42, 3]] },
];
const cohort = scenarios.flatMap((sample, index) => {
  const [sector, region] = sample.title.split(" · ");
  return [sample, weekSamples[index]].flatMap((data, period) => data.peers.map(([visits, contacts], i) => ({
    id: index + "-" + i, visits, contacts, sector, region, period: period ? 7 : 30,
  })));
});

const decimal = (n: number) => Number(n.toFixed(2)).toString().replace(".", ",");
const digits = (v: string) => v.replace(/\D/g, "");
function Bar({ label, value, scale }: { label: string; value: number; scale: number }) {
  return <div className={c.bar}>
    <div className={s.inline}><span>{label}</span><b>{decimal(value)}%</b></div>
    <div><i style={{ width: (100 * value / scale) + "%" }}/></div>
  </div>;
}

export function PeerComparison() {
  const [index, select] = useState(0);
  const [visits, visit] = useState(String(scenarios[0].visits));
  const [contacts, contact] = useState(String(scenarios[0].contacts));
  const [period, setPeriod] = useState(30);
  const [sector, region] = scenarios[index].title.split(" · ");
  const { rate: benchmark, count } = comparableTraffic(cohort, "own", { sector, region, period });
  function show(id: number, days: number) {
    const sample = days === 7 ? weekSamples[id] : scenarios[id];
    select(id); setPeriod(days); visit(String(sample.visits)); contact(String(sample.contacts));
  }
  const own = visits && contacts ? perHundred({ visits: Number(visits), contacts: Number(contacts) }) : undefined;
  const max = Math.max(1, own ?? 0, benchmark ?? 0);
  return <>
    <p>100 ziyarətdən neçəsində müştəri əlaqə düyməsinə basıb? Eyni ziyarət bir dəfə sayılır.</p>
    <div className={c.switcher}>{[7, 30].map(days =>
      <button key={days} type="button" aria-pressed={period === days} onClick={() => show(index, days)}>{days} gün</button>
    )}</div>
    <label>Sınaq nümunəsi · {period} gün<select value={index} onChange={e => {
      const id = Number(e.target.value);
      show(id, period);
    }}>{scenarios.map((g, i) => <option key={i} value={i}>{g.title}</option>)}</select></label>
    <div className={c.pair}>
      <label>Ziyarət sayı<input inputMode="numeric" maxLength={8} value={visits} onChange={e => visit(digits(e.target.value))}/></label>
      <label>Əlaqə cəhdləri<input inputMode="numeric" maxLength={8} value={contacts} onChange={e => contact(digits(e.target.value))}/></label>
    </div>
    {own === undefined ? <p role="alert">Ziyarət sayını və əlaqə cəhdlərini yoxlayın. Cəhd sayı ziyarət sayından çox ola bilməz.</p> :
      <div className={c.summary} role="status">
        <Bar label="Sizin nəticəniz" value={own} scale={max}/>
        {benchmark === undefined ? <p>Müqayisə üçün ən azı 5 oxşar biznes lazımdır.</p> : <>
          <Bar label={count + " oxşar biznes"} value={benchmark} scale={max}/>
          <strong>{decimal(own) === decimal(benchmark) ? "Nəticələr eynidir" :
            decimal(Math.abs(own - benchmark)) + " faiz bəndi " + (own > benchmark ? "yuxarı" : "aşağı")}</strong>
        </>}
      </div>}
    <small>Rəqəmlər sınaq üçündür. Oxşar bizneslərin bütün əlaqə cəhdləri ümumi ziyarət sayına bölünür.</small>
  </>;
}

const samples = [
  { name: "Toyota Prius · 2015 · işlənmiş", price: "18200", prices: "16900 17300 17500 17800 17900 18200 18900" },
  { name: "iPhone 15 · 128 GB · yeni", price: "1290", prices: "1250 1290 1320 1330 1340 1390" },
  { name: "Konsultasiya · 60 dəqiqə", price: "45", prices: "35 40 40 45 50" },
];
function pricesForSample(sample: typeof samples[number]) {
  const rows = sample.prices.split(" ").map((value, i) => ({
    id: String(i), owner: "seller-" + i, variant: sample.name, price: amountInCoins(value)!, active: true,
  }));
  return comparablePrices(rows, { owner: "own", variant: sample.name }).map(price => price / 100).join(" ");
}

export function PriceComparison({ products, ownIds }: { products: Product[]; ownIds: ReadonlySet<string> }) {
  const [item, setItem] = useState("0");
  const [price, change] = useState(samples[0].price);
  const [peers, enter] = useState(() => pricesForSample(samples[0]));
  const [byCode, setByCode] = useState(false);
  const [lines, setLines] = useState("");
  const entries = byCode ? pricesById(lines, ownIds) : undefined;
  const parsed = peers.trim().split(/[\s;]+/).map(amountInCoins);
  const amounts = entries?.amounts ?? parsed.filter((n): n is number => n !== undefined && n > 0);
  const valid = byCode ? !!entries : amounts.length === parsed.length;
  const stats = valid ? distribution(amounts) : undefined;
  const own = amountInCoins(price);
  return <>
    <label>Müqayisə üçün məhsul<select value={item} onChange={e => {
      const value = e.target.value;
      setItem(value); setByCode(false); setLines("");
      const sample = samples[Number(value)];
      const product = products.find(row => "p-" + row.sku === value);
      change(sample?.price ?? (product ? String(product.price / 100) : ""));
      enter(sample ? pricesForSample(sample) : "");
    }}>
      <optgroup label="Sınaq nümunələri">{samples.map((sample, i) => <option key={i} value={i}>{sample.name}</option>)}</optgroup>
      {!!products.length && <optgroup label="Siyahınızdakı məhsullar">{products.map(row =>
        <option key={row.sku} value={"p-" + row.sku}>{row.title}</option>)}</optgroup>}
      <option value="manual">Qiymətləri özüm daxil edim</option>
    </select></label>
    <label>Sizin qiymətiniz (₼)<input inputMode="decimal" maxLength={10} value={price} onChange={e => change(e.target.value.replace(/[^\d.,]/g, ""))}/></label>
    <div className={c.switcher}>
      <button type="button" aria-pressed={!byCode} onClick={() => setByCode(false)}>Yalnız qiymət</button>
      <button type="button" aria-pressed={byCode} onClick={() => setByCode(true)}>Elan kodu və qiymət</button>
    </div>
    {byCode ? <>
      <label>Hər sətirdə bir elan<textarea rows={5} maxLength={5000} placeholder={"10201 1250\n10202 1300"}
        value={lines} onChange={e => setLines(e.target.value)}/></label>
      <small>Oxşar aktiv elanın kodunu, sonra qiymətini manatla yazın. Eyni kod bir dəfə sayılır.</small>
      {entries && <small>{entries.amounts.length} elan · Təkrar və ya bu profilin siyahısındakı {entries.ignored} elan çıxıldı.</small>}
    </> : <>
    <label>Oxşar elanların qiymətləri (₼)<textarea rows={2} maxLength={600} placeholder="Məsələn, 45 50 50 55 65" value={peers}
      onChange={e => enter(e.target.value.replace(/[^\d.,;\s]/g, ""))}/></label>
    <small>Eyni model, il və vəziyyətdə olan ən azı 5 aktiv elanın qiymətini boşluqla ayırın. Əl ilə yazanda öz elanınızı və eyni elanı təkrar daxil etməyin.</small>
    </>}
    {!own || !stats ? <p role="status">{!own ? "Qiymətinizi yazın." : byCode && !entries ? "Hər sətirdə kodu və qiyməti boşluqla ayırın." : peers.trim() && !valid ? "Qiymətləri yoxlayın." : "Müqayisə üçün ən azı 5 elan lazımdır."}</p> :
      <div className={c.summary} role="status">
        <small>{stats.count} elan · Ortadakı qiymət</small><b className={c.amount}>{money(stats.median)}</b>
        <p>{money(stats.low)} – {money(stats.high)}</p>
        <strong>{own === stats.median ? "Qiymətiniz ortadakı qiymətə bərabərdir." :
          "Qiymətiniz " + money(Math.abs(own - stats.median)) + (own > stats.median ? " yüksəkdir." : " aşağıdır.")}</strong>
      </div>}
    <small>Hazır nümunələr sınaq üçündür. Müqayisə elan qiymətini göstərir. Faktiki satış qiyməti fərqli ola bilər.</small>
  </>;
}
