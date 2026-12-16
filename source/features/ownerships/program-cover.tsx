import type { TrainingProgram } from "./training-programs";
import styles from "./program-cover.module.css";

export function ProgramCover({ program }: { program: TrainingProgram }) {
  const size = program.cover.length;
  return <div className={styles.cover} data-tone={program.id % 5} aria-hidden="true">
    <svg viewBox="0 0 320 320" preserveAspectRatio="xMidYMid slice">
      <g fill="none" stroke="currentColor" strokeWidth="1.6">
        {Array.from({ length: 21 }, (_, i) => <ellipse key={i}
          cx={220 + (program.id % 3) * 22} cy="315" rx={110 + i * 4} ry={41 + i * 5}
          transform={`rotate(${i * 3 - 42} 230 290)`} opacity={0.32 + i * 0.024}/>)}
      </g>
    </svg>
    <span className={styles.brand}>AveoAcademy</span>
    <strong style={{ fontSize: size > 13 ? "9cqw" : size > 9 ? "10cqw" : size > 6 ? "13cqw" : "17cqw" }}>{program.cover}</strong>
    <span className={styles.format}>{program.package ? "Self-Study" : program.group ? "Canlı təlim" : "Təlim proqramı"}</span>
  </div>;
}
