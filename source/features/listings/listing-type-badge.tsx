import { useId } from "react";
import styles from "./listing-type-badge.module.css";

// Keep the logo paths inline so the badge can paint without an external SVG fragment.
const letterA = "M255 185 C343 185 412 248 412 331 V456 Q412 474 395 474 H363 Q346 474 346 456 V444 C319 464 285 474 251 474 C165 474 98 414 98 330 C98 246 167 185 255 185 Z M256 244 C204 244 163 280 163 330 C163 380 204 418 256 418 C308 418 350 380 350 330 C350 280 308 244 256 244 Z";
const letterR = "M1437 187 H1479 Q1496 187 1496 204 V215 C1514 196 1540 185 1573 185 C1602 185 1628 195 1648 208 Q1653 211 1649 218 L1627 258 Q1624 264 1617 261 C1603 255 1589 251 1573 251 C1525 251 1497 281 1497 333 V457 Q1497 474 1481 474 H1437 Q1421 474 1421 457 V204 Q1421 187 1437 187 Z";

const letterT = "M832 77 H887 Q903 77 903 94 V187 H974 Q989 187 989 202 V227 Q989 242 974 242 H903 V363 C903 396 913 412 941 412 Q955 412 973 405 Q982 402 987 411 L1009 449 Q1015 459 1003 465 C982 473 958 477 934 477 C858 477 816 434 816 360 V242 H778 Q763 242 763 227 V202 Q763 187 778 187 H816 V94 Q816 77 832 77 Z";

function WantedWordmark() {
  const cutId = useId();
  return (
    <svg width="76" height="15" viewBox="90 65 2280 430" role="img" aria-label="Axtarılır" fill="currentColor">
      <defs>
        <clipPath id={cutId}>
          <path clipRule="evenodd" d="M0 0 H430 V515 H0 Z M304 408 Q296 399 305 391 L319 379 Q327 372 336 382 L424 481 L347 485 Q348 464 339 445 Z" />
        </clipPath>
      </defs>
      <path fillRule="evenodd" d={letterA} />
      <path d="M466 187 H525 Q536 187 542 196 L597 270 L651 196 Q658 187 669 187 H729 Q743 187 736 199 L642 325 L747 459 Q757 474 740 474 H680 Q668 474 661 465 L597 383 L532 465 Q525 474 513 474 H457 Q440 474 449 459 L552 325 L458 199 Q450 187 466 187 Z" />
      <path d={letterT} />
      <g transform="translate(946)">
        <path fillRule="evenodd" d={letterA} clipPath={"url(#" + cutId + ")"} />
        <path d="M192 294 C204 273 226 259 250 257 C260 256 267 260 267 267 C267 275 259 280 248 281 C231 283 221 293 210 308 C204 315 195 316 190 310 C186 305 188 300 192 294 Z" />
      </g>
      <path d={letterR} />
      <rect x="1689" y="187" width="70" height="287" rx="15" />
      <path d="M1834 77H1874Q1889 77 1889 92V367Q1889 409 1933 409H1941Q1952 409 1952 421V461Q1952 474 1939 474H1923Q1819 474 1819 373V92Q1819 77 1834 77Z" />
      <rect x="1990" y="187" width="70" height="287" rx="15" />
      <path d={letterR} transform="translate(686)" />
    </svg>
  );
}
function LetterI() {
  return (
    <>
      <circle cx="50" cy="111" r="40" />
      <rect x="15" y="187" width="70" height="287" rx="15" />
    </>
  );
}

function LostWordmark() {
  return (
    <svg width="39" height="15" viewBox="0 65 1100 430" role="img" aria-label="İtkin" fill="currentColor">
      <LetterI />
      <path d={letterT} transform="translate(-642)" />
      <path d="M424 77 H462 Q478 77 478 93 V294 L590 193 Q596 187 605 187 H667 Q680 187 671 198 L536 321 L679 461 Q690 474 674 474 H609 Q598 474 591 466 L478 353 V458 Q478 474 462 474 H424 Q408 474 408 458 V93 Q408 77 424 77 Z" />
      <g transform="translate(704)"><LetterI /></g>
      <path d="M849 187 H887 Q903 187 903 203 V217 Q935 185 986 185 C1053 185 1090 231 1090 302 V458 Q1090 474 1074 474 H1036 Q1020 474 1020 458 V310 Q1020 249 965 249 Q903 249 903 318 V458 Q903 474 887 474 H849 Q833 474 833 458 V203 Q833 187 849 187 Z" />
    </svg>
  );
}

export function ListingTypeBadge({ label }: { label: string }) {
  if (label !== "AXTARILIR" && label !== "İTKİN") return <span>{label}</span>;
  return (
    <span className={styles.badge}>
      {label === "AXTARILIR" ? <WantedWordmark /> : <LostWordmark />}
    </span>
  );
}
