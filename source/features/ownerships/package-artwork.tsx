import { useId } from "react";


// The buildings share one projection, lighting and storefront palette.
export function PackageArtwork({ tier }: { tier?: string }) {
  const id = useId();
  const paint = (name: string) => "url(#" + id + name + ")";
  const shop = tier === "start" || tier === "plus";
  const tower = tier === "premium" || tier === "enterprise";
  const height = tier === "plus" ? 48 : tier === "pro" ? 43 : tier === "premium" ? 66 : shop ? 34 : tower ? 76 : 55;
  const width = tower ? 44 : 60;
  const depth = 29;
  const floors = tier === "plus" ? 1 : tier === "pro" ? 1 : tier === "premium" ? 4 : tower ? 5 : shop ? 0 : 2;
  const x = tower ? 24 : 12;
  const y = 91 - height;

  return <svg viewBox="0 0 112 100" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={id + "wall"} x2="0.25" y2="1">
        <stop stopColor="white"/><stop offset="1" stopColor="#e3e5ec"/>
      </linearGradient>
      <linearGradient id={id + "side"} x2="0.2" y2="1">
        <stop stopColor="#e6e9ee"/><stop offset="1" stopColor="#a5adbb"/>
      </linearGradient>
      <linearGradient id={id + "glass"} x2="0.65" y2="1">
        <stop stopColor="#505d73"/><stop offset="0.7" stopColor="#99a9bb"/><stop offset="1" stopColor="#ccd6de"/>
      </linearGradient>
    </defs>
    <path d="M4 87 49 70 108 75 76 90 25 96Z" fill="#53617e" opacity=".12"/>
    <g transform={`translate(${x} ${y - width * .18})`}>
      <g transform="skewY(10.2)">
        <rect width={width} height={height} fill={paint("wall")}/>
        {Array.from({ length: floors }, (_, row) =>
          <g key={row} transform={`translate(5 ${(shop ? 16 : 8) + row * (tower ? 10 : 12)})`}>
            <rect width={width - 10} height="7" rx="1" fill={paint("glass")}/>
            {[.25, .5, .75].map(pos => <path key={pos} d={`M${(width - 10) * pos} 0v7`} stroke="#fff" strokeWidth="2"/>)}
          </g>)}
        <rect x="5" y={height - 19} width={width - 10} height="17" rx="1" fill={paint("glass")}/>
        <path d={`M${width / 2 - 6} ${height}v-17h12v17`} fill="#596678" stroke="white" strokeWidth="2"/>
        {shop ? Array.from({ length: 7 }, (_, i) =>
          <g key={i} transform={`translate(${i * 9 - 1} 3)`} fill={i % 2 ? "#fff" : "var(--brand-logo)"}>
            <path d="M0 0H9L4 10v2a4.5 4.5 0 0 1-9 0v-2Z"/>
            <path d="M-5 10h9v2a4.5 4.5 0 0 1-9 0Z" fill="#222" opacity=".15"/>
          </g>) : <rect x="1" y={height - 22} width={width - 2} height="5" rx="1" fill="var(--brand-logo)"/>}
      </g>
      <g transform={`translate(${width} ${width * .18}) skewY(-23)`}>
        <rect width={depth} height={height} fill={paint("side")}/>
        {Array.from({ length: tower ? 3 : 2 }, (_, i) =>
          <rect key={i} x={4 + i * (tower ? 8 : 12)} y="7" width={tower ? 5 : 9} height={height - 12}
            rx=".75" fill={tower && i === 0 ? "var(--brand-logo)" : paint("glass")}/>)}
        <path d={`M0 0h${depth}v4H0Z`} fill={tower ? "var(--brand-logo)" : "#b0b6c1"}/>
      </g>
      <g transform="matrix(1 .18 -1 .425 0 0)">
        <rect y={-depth} width={width} height={depth} fill={tower ? "var(--brand-logo)" : "#f2f3f7"} stroke="#e3e5ec" strokeWidth=".65"/>
        <rect x="4" y={4 - depth} width={width - 8} height={depth - 8} fill={tower ? "white" : "#d8dde5"} opacity=".65"/>
      </g>
      <path d={`M0 0l${width} ${width * .18}v4L0 4Z`} fill="var(--brand-logo)"/>
    </g>
  </svg>;
}
