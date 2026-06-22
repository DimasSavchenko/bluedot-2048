import type { CSSProperties } from "react";
import type { TileModel } from "@/lib/game-engine";
import styles from "./tiles.module.css";

const colorClass: Record<number, string> = {
  2: styles["tile-2"],
  4: styles["tile-4"],
  8: styles["tile-8"],
  16: styles["tile-16"],
  32: styles["tile-32"],
  64: styles["tile-64"],
  128: styles["tile-128"],
  256: styles["tile-256"],
  512: styles["tile-512"],
  1024: styles["tile-1024"],
  2048: styles["tile-2048"],
};

interface TileProps {
  tile: TileModel;
}

export const Tile = ({ tile }: TileProps) => {
  const { value, row, col, isNew, merged, mergedAway } = tile;

  const cls = colorClass[value] ?? styles["tile-super"];
  const digits = String(value).length;
  const sizeClass = digits >= 5 ? styles.len5 : digits === 4 ? styles.len4 : "";

  const innerClass = [
    styles.tileInner,
    cls,
    sizeClass,
    isNew ? styles.appear : "",
    merged ? styles.mergePop : "",
  ]
    .filter(Boolean)
    .join(" ");

  const style = {
    "--row": row,
    "--col": col,
    // Ghost tiles slide under the merged result, then unmount on the next render.
    zIndex: merged ? 10 : mergedAway ? 1 : 5,
  } as CSSProperties;

  return (
    <div
      className={styles.tile}
      style={style}
      aria-hidden={mergedAway}
      data-testid="tile"
    >
      <div className={innerClass}>{value}</div>
    </div>
  );
};
