import { memo } from "react";
import styles from "./board-cells.module.css";

const CELL_INDEXES = Array.from({ length: 16 }, (_, i) => i);

export const BoardCells = memo(() => {
  return (
    <div className={styles.cellGrid} aria-hidden="true">
      {CELL_INDEXES.map((i) => (
        <div key={i} className={styles.cell} />
      ))}
    </div>
  );
});
