import { useId, type ReactNode } from "react";

type Gradient = readonly [light: string, dark: string];
type Illustration = {
  colors: readonly Gradient[];
  scene: (paint: readonly string[]) => ReactNode;
};

const illustrations: Partial<Record<number, Illustration>> = {
  // Nəqliyyat
  1: {
    colors: [["#ee8b89", "#bd4257"], ["#7597b2", "#2c4565"], ["#57646f", "#222d3b"]],
    scene: ([body, glass, tire]) => <>
      <path d="M6 37c0-4 3-8 8-9l7-8c2-2 5-3 9-3h11c4 0 6 1 9 5l5 7c4 2 5 5 5 10v4l-52 3-2-5Z" fill={body}/>
      <path d="M16 29l8-8c1-1 3-1 5-1h12c3 0 5 1 7 4l4 5-18 1Z" fill={glass}/>
      <path d="m34 20-1 10m-10-8-5 6" stroke="#d2e9f5" strokeOpacity=".58" strokeWidth="1.7" strokeLinecap="round"/>
      <path d="M7 38c16 1 31-2 52-3l1 8c-15 4-38 4-52 3Z" fill="#96364e" opacity=".6"/>
      <path d="M9 35c11-3 25-3 36-4" stroke="#ffc5b6" strokeOpacity=".87" strokeWidth="1.5" strokeLinecap="round"/>
      <ellipse cx="17.5" cy="45" rx="7.1" ry="7.1" fill={tire}/><ellipse cx="49.4" cy="44" rx="7.1" ry="7.2" fill={tire}/>
      <circle cx="17.5" cy="45" r="3.35" fill="#b7c7d6"/><circle cx="49.4" cy="44" r="3.35" fill="#b7c7d6"/>
      <path d="M55 32.3h2.9a2 2 0 1 1 0 4H53Z" fill="#fff4d5"/><path d="M6.4 36.5h3v2.5h-3Z" fill="#f8ab75"/>
    </>,
  },
  // Elektronika
  2: {
    colors: [["#bacbd9", "#617e9c"], ["#86d1ef", "#355a9d"], ["#b1a7df", "#695d9e"]],
    scene: ([shell, screen, speaker]) => <>
      <path d="M8 13h37a4 4 0 0 1 4 4v25H8a3 3 0 0 1-3-3V16a3 3 0 0 1 3-3Z" fill={shell}/>
      <rect x="8.5" y="16.5" width="36.5" height="22" rx="2.5" fill="#263b55"/>
      <rect x="10.5" y="18.5" width="32.5" height="18" rx="1.4" fill={screen}/>
      <path d="M10.5 33c10.5-6 18 2 32.5-9v5.7c-12 9-20.5 4.2-32.5 7Z" fill="#c9edf4" opacity=".7"/>
      <path d="M9 42h36l6 6c.8.9.4 2.5-1.2 2.5h-45c-1.6 0-2-1.6-.9-2.7Z" fill="#6885a0"/>
      <path d="M15 45h25" stroke="#dce9f2" strokeWidth="1.6" strokeLinecap="round"/>
      <path d="M44 31h13a3 3 0 0 1 3 3v17a2.7 2.7 0 0 1-2.7 2.7H44a2.5 2.5 0 0 1-2.5-2.5V33.5A2.5 2.5 0 0 1 44 31Z" fill={speaker}/>
      <circle cx="50.7" cy="42.5" r="5.5" fill="#38375a"/><circle cx="50.7" cy="42.1" r="3.55" fill="#dfd9ef"/>
      <path d="M49 36h3.4m-3.4 14h3.4" stroke="#c9c0ea" strokeWidth="1.35" strokeLinecap="round"/>
    </>,
  },
  // Daşınmaz Əmlak
  3: {
    colors: [["#afd0e0", "#7395b6"], ["#ffecd0", "#e5bc94"], ["#e98d87", "#ab435c"]],
    scene: ([building, wall, roof]) => <>
      <path d="m34 14 15-5 10 6v36H34Z" fill={building}/>
      <path d="m49 9 10 6v36H49Z" fill="#6084a8"/>
      <path d="M38.2 19.2h6.8v6.5h-6.8zm0 10.2h6.8v6.5h-6.8zm0 10h6.8v6.5h-6.8z" fill="#e0f4f5" opacity=".9"/>
      <path d="m51.8 17.2 4 2.2v6.7l-4-1.9Zm0 10 4 1.8v6.4l-4-1.4Zm0 10 4 1.3v6.4l-4-.8Z" fill="#a4c3da"/>
      <path d="M8 34 25 22l15 12v17H8Z" fill={wall}/>
      <path d="m32 31 8 3v17h-8Z" fill="#d5a77f"/>
      <path d="m4 34 19-15c1-.7 2.5-.9 3.6 0L44 33l-3.5 4-15.6-12-17 13Z" fill={roof}/>
      <path d="m6 34 18.5-14 13.7 10.5" stroke="#ffb9a6" strokeWidth="1.65" strokeLinecap="round" fill="none"/>
      <path d="M16 51V39h7v12" fill="#965567"/><path d="M28 37h5v6h-5Z" fill="#ffeeda"/>
      <path d="M9 51h31" stroke="#c99973" strokeWidth="1.3" strokeLinecap="round"/>
    </>,
  },
  // Xidmətlər
  4: {
    colors: [["#9ecbd7", "#507eab"], ["#c3b3e2", "#7968a8"], ["#ffd9b2", "#d29272"]],
    scene: ([left, right, skin]) => <>
      <path d="m4 17 13 4 12 13-8 12L4 37Z" fill={left}/>
      <path d="m60 17-14 5-12 12 9 12 17-10Z" fill={right}/>
      <path d="m14 23 6-3 9 11-5 7Z" fill="#e7f4f1"/><path d="m49 23-6-3-9 11 6 7Z" fill="#f3edf9"/>
      <path d="M17 32c3-8 9-12 16-10l8 4 7 10-9 12c-3 4-7 5-11 2l-13-10Z" fill="#b77962"/>
      <path d="m17 31 9-7 8 .8-7 7a3.2 3.2 0 0 0 4.3 4.7l4-3 10 8.7-5 7a5.7 5.7 0 0 1-8.2 1l-13-10-5-4Z" fill={skin}/>
      <path d="m47.3 31-6.8-6.1-6.8-.8-7.3 6.5c-2.1 1.8-.4 4.1 1.7 3.5l6.7-3.3 9.5 8.5Z" fill="#e5a786"/>
      <path d="m36 41 6 5.2m-10.4-2 6.7 5.5m-10.8-3.4 5.5 4.5" stroke="#aa6e5d" strokeWidth="1.25" strokeLinecap="round"/>
      <path d="m7 20 8 2.4m42-2.4-8 2.4" stroke="#eaf1fa" strokeWidth="1.4" strokeLinecap="round" opacity=".6"/>
    </>,
  },
  // Telefonlar
  5: {
    colors: [["#809db9", "#263c5b"], ["#acdaf2", "#5c79b3"], ["#ffd1b1", "#e47c84"]],
    scene: ([shell, screen, sunset]) => <g transform="rotate(-11 32 33)">
      <rect x="19" y="7" width="31" height="50" rx="7" fill="#1f324c"/>
      <rect x="15" y="6" width="31" height="50" rx="7" fill={shell}/>
      <rect x="18.3" y="9.5" width="24.4" height="43" rx="5" fill={screen}/>
      <path d="M18.3 36.2c8.4-10.9 17.7-11 24.4-9.7v21.1c0 2.6-2.2 4.9-4.8 4.9H23c-2.6 0-4.7-2.3-4.7-4.9Z" fill={sunset}/>
      <path d="M18.3 42.3c10-4.7 16.3-5.9 24.4-3.8v8.8c0 2.9-2.2 5.2-4.8 5.2H23c-2.6 0-4.7-2.3-4.7-5.2Z" fill="#615e9e" opacity=".68"/>
      <circle cx="30.7" cy="14" r="1.5" fill="#324b6a"/>
      <path d="M26.4 48.2H35" stroke="#faf2f6" strokeWidth="1.35" strokeLinecap="round" opacity=".9"/>
      <path d="M17.2 13.4c0-3.5 1.9-5.2 4.7-5.2" fill="none" stroke="#d4e7f2" strokeWidth="1.2" strokeLinecap="round" opacity=".75"/>
    </g>,
  },
  // Şəxsi Əşyalar
  6: {
    colors: [["#efbc8f", "#bd7959"], ["#e9a384", "#ac604f"], ["#6a608c", "#302d51"]],
    scene: ([leather, seam, lens]) => <>
      <path d="M17 24v-5.7a9.5 9.5 0 0 1 19 0V24" fill="none" stroke="#a86d5b" strokeWidth="4.4" strokeLinecap="round"/>
      <path d="M17.5 19c0-4.7 3.8-8.4 8.4-8.4" fill="none" stroke="#f7c79c" strokeWidth="1.6" strokeLinecap="round"/>
      <path d="M14 22h26l6.5 25a4 4 0 0 1-4 5H10.3a4 4 0 0 1-4-5Z" fill={leather}/>
      <path d="m38 22 8.5 25a4 4 0 0 1-4 5h-7.2Z" fill="#a36353" opacity=".82"/>
      <path d="M13 24h25l-2.5 13-10 5-10-5Z" fill={seam}/>
      <path d="m14 26 1.7 9.1 9.7 4.3 9.3-4.5" fill="none" stroke="#f6c196" strokeWidth="1.35" strokeLinecap="round"/>
      <rect x="22.5" y="35" width="6" height="4.1" rx="1.25" fill="#f6d292"/>
      <g transform="rotate(-7 43 45)">
        <path d="M27 43h31m-18 2c2-2 4-2 6 0m11.5-2 3-2" stroke="#4b3d64" strokeWidth="2.2" strokeLinecap="round" fill="none"/>
        <rect x="27" y="42" width="13.5" height="9.8" rx="4.1" fill={lens}/><rect x="45.9" y="42" width="13" height="9.8" rx="4.1" fill={lens}/>
        <path d="M29.8 44h6.6m12.2 0h6.6" stroke="#aeb9e0" strokeWidth="1.35" strokeLinecap="round" opacity=".76"/>
      </g>
    </>,
  },
  // Kompüterlər
  7: {
    colors: [["#9aafd0", "#526682"], ["#a3d9df", "#527eab"], ["#6a7899", "#283a59"]],
    scene: ([metal, screen, tower]) => <>
      <path d="M8 15h34a3.5 3.5 0 0 1 3.5 3.5V41H5.5V18A3 3 0 0 1 8 15Z" fill={metal}/>
      <rect x="8.8" y="18.5" width="33.4" height="19" rx="2" fill={screen}/>
      <path d="M10 21c11 5 21-1 31 6v-7H10Z" fill="#d3f0e8" opacity=".42"/>
      <path d="M23 40h5v9h-5z" fill="#667d9c"/><path d="M15 49h21l1 3H14Z" fill="#afbdcf"/>
      <path d="m47 10 10 2 3 4v34l-3 3H47Z" fill={tower}/><path d="M48.5 13h8v37h-8Z" fill="#92a5c0" opacity=".62"/>
      <path d="M50 19h5m-5 4h5" stroke="#344862" strokeWidth="1.4" strokeLinecap="round"/><circle cx="53" cy="44" r="1.45" fill="#95dfb7"/>
    </>,
  },
  // Ev və bağ üçün
  8: {
    colors: [["#bbd3ab", "#648c77"], ["#e1aa89", "#b56c55"], ["#acd495", "#598665"]],
    scene: ([sofa, pot, leaves]) => <>
      <path d="M9 24a6 6 0 0 1 6-6h23a6 6 0 0 1 6 6v20H9Z" fill={sofa}/>
      <path d="M16 21h11v12H14v-8a4 4 0 0 1 2-4Zm13 0h9a4 4 0 0 1 4 4v9H29Z" fill="#c5dbb7" opacity=".7"/>
      <path d="M7 30h3a4 4 0 0 1 4 4v3h26v-3a4 4 0 0 1 4-4h2a3 3 0 0 1 3 3v11a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4V33a3 3 0 0 1 2-3Z" fill={sofa}/>
      <path d="M9 46h36v3H9Z" fill="#567963"/><path d="M11 49v3m31-3v3" stroke="#a3755c" strokeWidth="2.6" strokeLinecap="round"/>
      <path d="M52 38c.8-12 2-17 4-24" stroke="#6e9b71" strokeWidth="1.65" strokeLinecap="round"/>
      <path d="M54 29c-6-.7-9-4.4-9-9 5 .4 9 3.6 9 9Zm1-7c.6-6 2.6-9.7 7-11 .7 4.5-2.2 9.1-7 11Zm-2 13c1.7-5 5.6-7.8 9.3-7.2-1.2 4.2-4 7.3-9.3 7.2Z" fill={leaves}/>
      <path d="M48 37.6h12L58 51.5h-8Z" fill={pot}/><ellipse cx="54" cy="37.7" rx="6" ry="1.9" fill="#e7b79d"/>
    </>,
  },
  // Məişət texnikası
  9: {
    colors: [["#edf2f4", "#a7b8c5"], ["#b8d5de", "#627f9a"], ["#8ba9c7", "#3b5d7b"]],
    scene: ([enamel, side, glass]) => <>
      <path d="m10 8 13-2 7 5v41H8V11a3 3 0 0 1 2-3Z" fill={enamel}/>
      <path d="m23 6 7 5v41h-6V9Z" fill={side}/>
      <path d="M8 24h16m-12-9v5m0 10v9" stroke="#8ba0b1" strokeWidth="1.7" strokeLinecap="round"/>
      <path d="m27 23 22-4 8 5v27l-7 3H27Z" fill={side}/>
      <path d="M27 23h24a3 3 0 0 1 3 3v24a4 4 0 0 1-4 4H27Z" fill={enamel}/>
      <path d="M28 29h24" stroke="#8da2b3" strokeWidth="1.4"/><circle cx="32" cy="26.2" r="1.55" fill="#7893ad"/>
      <ellipse cx="40.5" cy="41" rx="9" ry="9.3" fill="#58748c"/><ellipse cx="40.5" cy="41" rx="6.8" ry="6.8" fill={glass}/>
      <path d="M36 40c4-5.3 8.3-3.2 9.6-.5" fill="none" stroke="#c9e7f0" strokeWidth="1.35" strokeLinecap="round" opacity=".6"/>
    </>,
  },
  // Təmir tikinti
  10: {
    colors: [["#ffd67d", "#e09646"], ["#cbd8df", "#647c8d"], ["#c98868", "#9a5045"]],
    scene: ([helmet, metal, grip]) => <>
      <path d="M8 40v-5c0-10 8-18 18-19h5c11 0 18 8 18 19v5Z" fill={helmet}/>
      <path d="M23 17v15m10-15v15" stroke="#f3b167" strokeWidth="3" strokeLinecap="round"/>
      <path d="M14 31c2-7 7-10 11-11" fill="none" stroke="#ffecae" strokeWidth="1.8" strokeLinecap="round"/>
      <path d="M6 37h45a3.5 3.5 0 0 1 0 7H6a3.5 3.5 0 0 1 0-7Z" fill="#dc8d44"/>
      <path d="m35 50 15-16 4 3-14 17a3 3 0 1 1-5-4Z" fill={grip}/>
      <path d="m47 35 4-9 5-2-1 5 3 2 5-1-3 5-6 2Z" fill={metal}/>
    </>,
  },
  // Zoo məhsullar
  11: {
    colors: [["#aad2d2", "#5d9caa"], ["#eebe9b", "#c58260"], ["#caa180", "#8c624a"]],
    scene: ([bag, bowl, food]) => <>
      <path d="M10 12h26l-2 8 4 26a5 5 0 0 1-5 5H12a5 5 0 0 1-5-5l4-26Z" fill={bag}/>
      <path d="M12 16h22m-23 5h24" stroke="#d8efea" strokeWidth="1.35" strokeLinecap="round" opacity=".8"/>
      <path d="M20 34c1.7-1 2.8-1 4.5 0 2.2 1.4 5 5 1.8 6.1-1.4.4-2.9-.7-4.1-.7-1.3 0-2.8 1.2-4.1.5-2.4-1.2-.4-4.3 1.9-5.9Z" fill="#f5ebd4"/>
      <ellipse cx="17" cy="31.5" rx="1.6" ry="2.1" fill="#f5ebd4"/><ellipse cx="23" cy="28.6" rx="1.65" ry="2.2" fill="#f5ebd4"/><ellipse cx="28.1" cy="31.6" rx="1.65" ry="2.2" fill="#f5ebd4"/>
      <path d="m34 43 22-.2 4 8A2 2 0 0 1 58 54H32a2 2 0 0 1-2-3Z" fill={bowl}/>
      <ellipse cx="45" cy="43.3" rx="11" ry="3.6" fill="#eaaf8b"/><ellipse cx="45" cy="43.4" rx="8.4" ry="2.3" fill={food}/>
      <path d="M38 42.9h4m4 .1h3" stroke="#e5b88f" strokeWidth="1.2" strokeLinecap="round"/>
    </>,
  },
  // Bazarlıq
  12: {
    colors: [["#b6d6bb", "#649a89"], ["#f5b982", "#c67b58"], ["#b3cd95", "#688d63"]],
    scene: ([basket, bread, greens]) => <>
      <path d="m19 22 8-9m19 9-8-9" stroke="#627f6a" strokeWidth="3" strokeLinecap="round"/>
      <path d="m15 31 2-9 6-5 3 3 4-7 3 8 6 2 5 11Z" fill={greens}/>
      <path d="M33 33c1-7 4-13 8-20 2-3 5-5 9-3 3 2 4 6 2 10l-8 15Z" fill={bread}/>
      <path d="m42 16 4 2m-7 3 4 2m-7 3 4 2" stroke="#fde0a9" strokeWidth="1.35" strokeLinecap="round"/>
      <path d="M7 31h50l-6 18a5 5 0 0 1-4.7 3.7H17.7A5 5 0 0 1 13 49Z" fill={basket}/>
      <path d="M7.5 30.5h49a2 2 0 1 1 0 4h-49a2 2 0 1 1 0-4Z" fill="#c3dec4"/>
      <path d="m18 39 2 7m8-7 1 7m7-7-1 7m9-7-2 7" stroke="#4c8275" strokeWidth="2.3" strokeLinecap="round"/>
    </>,
  },
  // Avadanlıqlar
  13: {
    colors: [["#a2c6c9", "#537e8c"], ["#dce7e2", "#9fb8b9"], ["#bbaa88", "#6f846f"]],
    scene: ([shell, dial, cable]) => <>
      <path d="M21 22v-5a5 5 0 0 1 5-5h12a5 5 0 0 1 5 5v5" fill="none" stroke="#627f88" strokeWidth="3.7"/>
      <path d="m11 21 35-3 9 7v22l-8 5H9V26a5 5 0 0 1 2-5Z" fill={shell}/>
      <path d="m48 21 7 4v22l-8 5V24Z" fill="#486e7b"/>
      <rect x="12" y="24.5" width="33" height="22" rx="3.5" fill="#486978"/>
      <path d="M18 40a10.4 10.4 0 1 1 20.8 0Z" fill={dial}/>
      <path d="M22 37a7.2 7.2 0 0 1 12-4" fill="none" stroke="#8bac9f" strokeWidth="1.25"/>
      <path d="m28 39 4.6-6.1" stroke="#a16660" strokeWidth="1.85" strokeLinecap="round"/>
      <path d="M50 47c3 3 5 4 9 2" stroke={cable} strokeWidth="2.45" strokeLinecap="round" fill="none"/>
    </>,
  },
  // Ehtiyyat Hissəsləri və Aksessuarlar
  14: {
    colors: [["#d4e3ea", "#839caf"], ["#a7bcc8", "#405972"], ["#e6c9a4", "#ba8961"]],
    scene: ([teeth, center, plug]) => <>
      <path d="M24 12h9l1.5 4 3.5 2 4.3-.5 4.5 7.8-2.5 3.4v4.4l2.5 3.3-4.5 7.8-4.3-.7-3.5 2.1-1.5 4.2h-9l-1.5-4.2-3.4-2.1-4.4.7-4.5-7.8 2.6-3.3v-4.4l-2.6-3.4 4.5-7.8 4.4.5 3.4-2Z" fill={center} transform="translate(2 2)"/>
      <path d="M24 12h9l1.5 4 3.5 2 4.3-.5 4.5 7.8-2.5 3.4v4.4l2.5 3.3-4.5 7.8-4.3-.7-3.5 2.1-1.5 4.2h-9l-1.5-4.2-3.4-2.1-4.4.7-4.5-7.8 2.6-3.3v-4.4l-2.6-3.4 4.5-7.8 4.4.5 3.4-2Z" fill={teeth}/>
      <circle cx="28.5" cy="31" r="12.7" fill="#bdced8"/><circle cx="28.5" cy="31" r="8.2" fill={center}/><circle cx="28.5" cy="31" r="5.4" fill="#f0f3f6"/>
      <g transform="rotate(35 47 42)">
        <rect x="43.8" y="28" width="6.4" height="21" rx="1.6" fill={plug}/>
        <path d="M42.4 39h9.2v7h-9.2Z" fill="#788e9f"/><path d="M45 50h4v5h-4Z" fill="#647b8c"/>
        <path d="M44 32h6m-6 4h6" stroke="#fbebd3" strokeWidth="1.25"/>
      </g>
    </>,
  },
  // Geyimlər
  15: {
    colors: [["#bcaee0", "#8374ac"], ["#dbc2aa", "#ab896f"], ["#e3d6f5", "#b4a4d7"]],
    scene: ([shirt, pants, fabric]) => <>
      <path d="m34 23 16-1 4 26-6 5-4-14-3 14-6-2Z" fill={pants}/>
      <path d="m37 23 13-.3m-6.8 8 .7 6" stroke="#f1d9bb" strokeWidth="1.35" strokeLinecap="round"/>
      <path d="m20 13 8 2.2 7.6-2.2 8.5 5.2 5 10-8 4-4-6v23H18V26l-4 6-8-4 5-10Z" fill={shirt}/>
      <path d="M20 13.2c1.6 4.5 4.2 6.4 8 6.4 4 0 6.5-2.3 7.6-6.3-3.2 1.5-4.7 2-7.6 2s-5-.6-8-2.1Z" fill={fabric}/>
      <path d="M18 45.8h19v3H18Z" fill="#766a9e"/><path d="m13 18 5 3m24-3-5 3" stroke="#d4c8ed" strokeWidth="1.2" strokeLinecap="round"/>
    </>,
  },
  // Gözəllik və Sağlamlıq
  16: {
    colors: [["#e7b2bf", "#b8738e"], ["#bcdbc7", "#789e91"], ["#e6d4b8", "#aa937f"]],
    scene: ([bottle, tube, metallic]) => <>
      <path d="M20 17V9h11v3h-7v5" fill={metallic}/>
      <path d="M20 15h4v8h-4Z" fill="#ac8093"/>
      <rect x="9.5" y="22" width="26" height="30" rx="5.5" fill={bottle}/>
      <rect x="14" y="30.5" width="17" height="13.6" rx="2.3" fill="#f5e4e1" opacity=".88"/>
      <path d="M19 35.5h7m-6.5 3.8h6" stroke="#c893a1" strokeWidth="1.2" strokeLinecap="round"/>
      <path d="m39 20 16 1-1.8 27-13.7.4Z" fill={tube}/>
      <rect x="39.5" y="48" width="13.5" height="5.2" rx="1.6" fill="#628979"/>
      <path d="M43 31h8v3h-8Zm2.5-2.5h3v8h-3Z" fill="#ecf4e8"/>
      <path d="M11.7 27c1-2 2.9-3 4.6-3" fill="none" stroke="#f1c9cf" strokeWidth="1.4" strokeLinecap="round"/>
    </>,
  },
  // Hobbi və Asudə
  17: {
    colors: [["#aabbdc", "#687da5"], ["#f4e2c0", "#cead86"], ["#e4ab7e", "#ae664d"]],
    scene: ([cover, paper, wood]) => <>
      <g transform="rotate(28 44 31)">
        <path d="M42 24V8.5a2 2 0 0 1 4 0V24Z" fill="#a76a52"/><path d="M41 8h6v7h-6Z" fill="#d4a37c"/>
        <path d="M41 24c-6.4-4-9.5 2.5-5.4 7.4 3.3 4-2.2 4.4-1.4 9.9A9.9 9.9 0 0 0 44 49c6.2 0 10.2-3.4 10.2-8.9 0-5.1-5.1-5.1-2.4-8.7 3.6-5-1.2-11.3-5.6-7.4Z" fill={wood}/>
        <circle cx="44" cy="34" r="3.6" fill="#835647"/><path d="M44 14v24" stroke="#f7dcb8" strokeWidth=".9"/>
      </g>
      <path d="M6 34c7-2 13 .5 21 4 7-3.5 13-6 19-4v18c-7-2-14 0-19 3-6-3-14-5-21-3Z" fill={cover}/>
      <path d="M8 32c7-.7 13 1.1 19 5v15c-6-3.2-12-4.2-19-3Zm19 5c6-3.9 12-5.7 18-5v17c-7-1.2-12-.2-18 3Z" fill={paper}/>
      <path d="M12 38c4 0 8 .8 11 2m-11 2c3.7-.1 8 .7 11 2m8-4c3-1.2 7.1-2 10.8-2m-10.8 6c3-1.3 7-2 10.8-2" fill="none" stroke="#ae947a" strokeWidth="1.1" strokeLinecap="round"/>
    </>,
  },
  // İş elanları
  18: {
    colors: [["#d0a38c", "#975e58"], ["#8a6c75", "#513b54"], ["#fff0d6", "#dfc8a8"]],
    scene: ([leather, edge, paper]) => <>
      <path d="M15 23v-4a4 4 0 0 1 4-4h12a4 4 0 0 1 4 4v4" fill="none" stroke="#9b6b64" strokeWidth="3.4"/>
      <path d="M7 22h35a4.5 4.5 0 0 1 4.5 4.5v21A4.5 4.5 0 0 1 42 52H7a4.5 4.5 0 0 1-4.5-4.5v-21A4.5 4.5 0 0 1 7 22Z" fill={leather}/>
      <path d="M3 38c14 5 23 5 43 0v8a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6Z" fill={edge}/>
      <rect x="20.5" y="35" width="8.5" height="6.5" rx="1.6" fill="#e3b980"/>
      <g transform="rotate(10 47 30)">
        <path d="M34.5 11h17l6 6v29H34.5Z" fill={paper}/><path d="M51.5 11v6h6Z" fill="#cfb595"/>
        <circle cx="41.8" cy="23" r="3.4" fill="#94aeae"/>
        <path d="M46 22h8m-8 3.7h6.5m-14 7h15.5m-15.5 4h15.5m-15.5 4h11.2" stroke="#aa9b8c" strokeWidth="1.2" strokeLinecap="round"/>
      </g>
    </>,
  },
  // Outlet
  19: {
    colors: [["#f2ac9d", "#bd5e70"], ["#efdbc2", "#ba9a7f"], ["#f3cb9f", "#b78368"]],
    scene: ([tag, backing, loop]) => <>
      <path d="m12 29 24-17 12 2 5 12-24 25a4 4 0 0 1-5.5 0l-12-16a4 4 0 0 1 .5-6Z" fill={backing}/>
      <path d="m15 36 22-25 15-.3 5 13-22.5 25a4 4 0 0 1-5.8.2L15 41a3.7 3.7 0 0 1 0-5Z" fill={tag}/>
      <path d="m17 37 21-23 12-.3" stroke="#f7c9bd" strokeWidth="1.3" fill="none" strokeLinecap="round"/>
      <circle cx="47.5" cy="18" r="2.8" fill="#7f5365"/>
      <path d="M48 18c6-3 10-5 10-9" fill="none" stroke={loop} strokeWidth="2.3" strokeLinecap="round"/>
      <path d="m28 36 13-7" stroke="#fff0dc" strokeWidth="2.6" strokeLinecap="round"/>
      <circle cx="29.8" cy="29.2" r="2.3" stroke="#fff0dc" strokeWidth="1.6"/><circle cx="38.6" cy="35.7" r="2.3" stroke="#fff0dc" strokeWidth="1.6"/>
    </>,
  },
  // İtmiş əşyalar
  20: {
    colors: [["#a5c4db", "#607e9a"], ["#cce6ed", "#7ba8c9"], ["#f6d38e", "#bb8a58"]],
    scene: ([rim, glass, key]) => <>
      <path d="m34.5 36.5 18 16a3.6 3.6 0 0 0 4.8-5.2L39 30.6Z" fill={rim}/>
      <circle cx="27" cy="25.2" r="17.5" fill={rim}/><circle cx="27" cy="24.8" r="13.7" fill={glass}/>
      <path d="M16 24c0-5.5 4.1-9.5 9-10.2" fill="none" stroke="#ebf7f6" strokeWidth="1.8" strokeLinecap="round" opacity=".8"/>
      <path d="M24 21.2a5 5 0 1 1 7.2 7l-3.4 3.4-2.3-.1v2.3l-3.5.1-.1-4.3 4-4a5 5 0 0 1-1.9-4.4Z" fill={key}/>
      <circle cx="28.2" cy="23.5" r="1.7" fill="#e0f0ee"/>
    </>,
  },
  // Uşaq üçün
  21: {
    colors: [["#c8c1e0", "#8b80aa"], ["#eec4b5", "#cb898e"], ["#a2bcc8", "#688493"]],
    scene: ([canopy, shell, frame]) => <>
      <path d="m10 21 7 5 9 18h21" stroke={frame} strokeWidth="3.1" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M25 14c13-2 27 4 30 16H25Z" fill={canopy}/><path d="M25 16v14h13c-.6-8.7-4.3-12.1-13-14Z" fill="#ded5ea" opacity=".7"/>
      <path d="M18 29h38c-1.9 9.5-6.9 14.4-16.5 14.4H27Z" fill={shell}/>
      <path d="M23 31.2h29" stroke="#f6d3c7" strokeWidth="1.5" strokeLinecap="round"/>
      <circle cx="28" cy="49" r="5.3" fill="#556a7b"/><circle cx="48" cy="49" r="5.3" fill="#556a7b"/>
      <circle cx="28" cy="49" r="2.55" fill="#c5d7de"/><circle cx="48" cy="49" r="2.55" fill="#c5d7de"/>
      <path d="M8 43h9.5l3 4v6h-12Z" fill="#a7c8b2"/><path d="M8 43h9.5l3 4h-9.5Z" fill="#c2dbc1"/>
    </>,
  },
  // Heyvanlar
  22: {
    colors: [["#eac2a0", "#bf886c"], ["#bdab9f", "#897779"], ["#f0c9a6", "#d29882"]],
    scene: ([dog, cat, muzzle]) => <>
      <path d="M12.5 23c-4.5-4.2-9 0-8.5 6.2l.5 8c.2 3 2.6 4.8 5 3.4l7.2-4.6 13.4-1 6.6 5.8c2.2 1.8 5.4.4 5.6-2.6l.5-7c.5-6.2-4.3-10.6-8.3-7l-3 3H15Z" fill="#9d7265"/>
      <path d="M10.1 34a13 13 0 0 1 13-13h1.6a13 13 0 0 1 13 13v3.2a12.7 12.7 0 0 1-12.7 12.7H23a12.7 12.7 0 0 1-12.9-12.7Z" fill={dog}/>
      <ellipse cx="24" cy="40.8" rx="7.2" ry="5" fill={muzzle}/><circle cx="18.4" cy="33.8" r="1.35" fill="#543e4b"/><circle cx="29.4" cy="33.8" r="1.35" fill="#543e4b"/>
      <path d="M21 39.5c0-1.8 6-1.8 6 0 0 1.2-1.5 2.4-3 2.4s-3-1.2-3-2.4Z" fill="#694b50"/>
      <path d="m33 37 1-13 7.2 6.6 6.8-1 7-6.1 2 12.1c3 10.1-2.8 17-11.8 17S31.7 46.2 33 37Z" fill={cat}/>
      <path d="m35.9 29.2 4 4.7-4.4 2Zm17.8 0 .5 6.5-4.6-1.7Z" fill="#e6bfba"/>
      <path d="M42 38.8h.1m8.3 0h.1m-6.1 4 1.8 1.1 1.8-1.1" stroke="#564652" strokeWidth="1.7" strokeLinecap="round" fill="none"/>
    </>,
  },
  // Hazır Bizneslər
  23: {
    colors: [["#efdbbe", "#c5a583"], ["#dba2a1", "#ad647a"], ["#bad7d8", "#769caa"]],
    scene: ([walls, awning, window]) => <>
      <path d="m12 18 35-3 8 6v30l-8 3H12Z" fill={walls}/>
      <path d="M47 17l8 4v30l-8 3Z" fill="#af9074"/>
      <path d="M17 32h12v16H17Z" fill={window}/><path d="M31 34h12v20H31Z" fill="#77929d"/>
      <path d="M19 34v12m4-12v12m-5-7h10m8-3v14" stroke="#eaf0e6" strokeWidth="1.25"/>
      <path d="M14 15h30l5 12c0 4-4 5.8-7 3-2 2.8-5.8 2.8-8 0-2 2.8-5.8 2.8-8 0-2 2.8-5.8 2.8-8 0-3 2.8-7 1-7-3Z" fill={awning}/>
      <path d="m21 16-3 11v3m8-14v14m8-14v14m6-14 2 11v3" stroke="#f3c6b3" strokeWidth="2" opacity=".7"/>
      <path d="M16 14h26" stroke="#fae8cd" strokeWidth="1.5" strokeLinecap="round"/>
    </>,
  },
  // Tibbi Məhsullar
  24: {
    colors: [["#faf0d8", "#cfbbab"], ["#e7a39e", "#b76b7b"], ["#b8d8cb", "#6e9e98"]],
    scene: ([caseFill, cross, capsule]) => <>
      <path d="M22 20v-5a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4v5" fill="none" stroke="#9c9fa0" strokeWidth="3.7"/>
      <path d="m10 20 39-2 6 6v23l-5 5H9Z" fill="#af9c92"/>
      <rect x="7.5" y="20" width="43.5" height="31.4" rx="6" fill={caseFill}/>
      <path d="M13 24h32" stroke="#fff7e6" strokeWidth="1.6" strokeLinecap="round"/>
      <path d="M26 27h7v6h6v7h-6v6h-7v-6h-6v-7h6Z" fill={cross}/>
      <g transform="rotate(-26 47 51)">
        <rect x="35.5" y="46" width="24" height="10" rx="5" fill={capsule}/>
        <path d="M47.5 46v10h7a5 5 0 1 0 0-10Z" fill="#faedcf"/>
        <path d="M39 48h6.8" stroke="#dff2df" strokeWidth="1.2" strokeLinecap="round"/>
      </g>
    </>,
  },
  // Qızıl Zinət Əşyaları
  25: {
    colors: [["#ffe3a3", "#be875b"], ["#c8ceee", "#828ac0"], ["#eee9fa", "#a19fca"]],
    scene: ([gold, jewel, facet]) => <>
      <path d="M33 25c-9 0-16 5.4-16 13.1 0 8.1 7.1 14.6 16 14.6 8.8 0 16-6.5 16-14.6C49 30.4 42 25 33 25Zm0 5.3c6.4 0 10.1 3.8 10.1 8.3 0 4.8-3.8 8.8-10.1 8.8s-10.1-4-10.1-8.8c0-4.5 3.7-8.3 10.1-8.3Z" fill={gold} fillRule="evenodd"/>
      <path d="M20 38.1c1.5-6.8 7-9.5 12.5-9.6" fill="none" stroke="#ffe8b9" strokeWidth="1.7" strokeLinecap="round"/>
      <path d="m17.5 19 6.7-8h17l6 8-14.7 14Z" fill={jewel}/>
      <path d="m24 11 3.5 8h10l3.7-8Zm3.5 8 5 14 5-14Z" fill={facet}/>
      <path d="M17.5 19h29.7" stroke="#e6e1f7" strokeWidth="1.1"/>
      <path d="M50 11v6m-3-3h6" stroke="#eac296" strokeWidth="1.6" strokeLinecap="round"/>
    </>,
  },
  // Restoranlar, Kafelər
  26: {
    colors: [["#bbd2c0", "#7c9f9a"], ["#eee5cb", "#baa996"], ["#c8aa90", "#815a4d"]],
    scene: ([ceramic, steel, coffee]) => <>
      <ellipse cx="37" cy="49.6" rx="21.5" ry="5" fill="#97b4aa"/><ellipse cx="37" cy="48.1" rx="21.5" ry="4.5" fill={ceramic}/>
      <path d="M54 27h2a6.1 6.1 0 1 1 0 12.2h-6" fill="none" stroke="#80a79e" strokeWidth="3.8"/>
      <path d="M20 26c0-2.5 8.5-4.7 17.2-4.7 8.7 0 17.3 2.2 17.3 4.7 0 17-6 22-17.3 22C26.2 48 20 43 20 26Z" fill={ceramic}/>
      <ellipse cx="37.2" cy="26.4" rx="16.4" ry="4" fill="#e3e9d7"/><ellipse cx="37.2" cy="26.4" rx="13.2" ry="2.65" fill={coffee}/>
      <path d="M24 31c.8 7 3.4 10.3 6.5 12" fill="none" stroke="#deead6" strokeWidth="1.5" strokeLinecap="round"/>
      <path d="M9.5 16v10.2c0 3.5 1.7 5.2 4 5.5v18m3.5-33.6v10.2c0 3.5-1.7 5.2-3.5 5.5m0-16v11" fill="none" stroke={steel} strokeWidth="2.6" strokeLinecap="round"/>
    </>,
  },
  // Qida Məhsulları
  27: {
    colors: [["#dfa393", "#b55a69"], ["#dae0a3", "#97ac71"], ["#f2d1a4", "#c79b70"]],
    scene: ([apple, pear, grain]) => <>
      <path d="M34 35c0-10 5-21 11.2-21 6 0 7.2 8.9 9.8 13.4 3.6 5.8 5.5 13.8 1.2 19.8-3.2 4.2-8.5 5.5-12.9 3.3-5.6-2.6-9.3-7.9-9.3-15.5Z" fill={pear}/>
      <path d="M46 15c.2-2.8 2-5.7 4.2-6.3" fill="none" stroke="#96775f" strokeWidth="1.7" strokeLinecap="round"/>
      <path d="M17 23c5.7 0 7.5 2.5 10.2 2.5 3 0 5.2-2.5 10.2-2.5 6.3 0 10.3 5.3 9.6 12-.7 7.2-5.3 16.7-11.7 17.7-3.9.6-5.2-1.8-8.1-1.8-3 0-4.2 2.3-8.1 1.7C12.2 51.5 7.5 43 7.2 35c-.3-6.7 3.3-12 9.8-12Z" fill={apple}/>
      <path d="M27 26v-8.5" stroke="#886457" strokeWidth="2" strokeLinecap="round"/>
      <path d="M26 23c.9-7 5.1-9.2 11.6-9.2-.9 5.8-4.9 9.3-11.6 9.2Z" fill="#86a377"/>
      <path d="M12.9 33.5c1.3-4 4.1-5.9 7.6-5.7" fill="none" stroke="#f4bcab" strokeWidth="1.6" strokeLinecap="round"/>
      <path d="M42 47.5c6.7-4.5 11.8-3.9 16.7-1.2a2.5 2.5 0 0 1-.5 4.4c-5.3 2.3-10.8 2.3-16 .2-1.9-.8-1.7-2.3-.2-3.4Z" fill={grain}/>
    </>,
  },
  // İdman və əyləncə
  28: {
    colors: [["#f1b387", "#bf745e"], ["#a9bad9", "#607aa2"], ["#d3dfeb", "#8399b0"]],
    scene: ([ball, weight, handle]) => <>
      <circle cx="26" cy="31" r="19" fill={ball}/>
      <path d="M10.5 19.3c10.2 4.6 14.5 12.5 16.2 30.5M22.8 12.3c.7 12.1 10.2 21.4 21.7 22.3m-1.8-12.7C24 25.4 17.8 39.4 15.4 46" stroke="#99594f" strokeWidth="1.9" fill="none" strokeLinecap="round" opacity=".9"/>
      <path d="M11.4 28.9c.9-4.8 3-8 5.7-10.3" fill="none" stroke="#f9c8a1" strokeWidth="1.7" strokeLinecap="round"/>
      <g transform="rotate(-21 47 47)">
        <rect x="34" y="44" width="24" height="5.8" rx="2" fill={handle}/>
        <rect x="33" y="39.5" width="7" height="14.5" rx="2.4" fill={weight}/>
        <rect x="53" y="39.5" width="7" height="14.5" rx="2.4" fill={weight}/>
        <path d="M35 42h3m17 0h3" stroke="#c5d2e5" strokeWidth="1.25" strokeLinecap="round"/>
      </g>
    </>,
  },
};

export function hasCatalogRootIllustration(categoryId: number): boolean {
  return Boolean(illustrations[categoryId]);
}

export function CatalogRootIllustration({ categoryId, size }: { categoryId: number; size: number }) {
  const prefix = useId();
  const art = illustrations[categoryId];
  if (!art) return null;

  const ids = art.colors.map((_, index) => `${prefix}-paint-${index}`);
  return <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true" focusable="false">
    <defs>{art.colors.map(([light, dark], index) => <linearGradient key={ids[index]} id={ids[index]} x2="85%" y2="100%">
      <stop stopColor={light}/><stop offset="1" stopColor={dark}/>
    </linearGradient>)}</defs>
    <ellipse cx="32" cy="54" rx="24" ry="3.2" fill="#3a4d66" opacity=".11"/>
    <ellipse cx="32" cy="54" rx="18" ry="1.7" fill="#3a4d66" opacity=".08"/>
    {art.scene(ids.map(id => `url(#${id})`))}
  </svg>;
}
