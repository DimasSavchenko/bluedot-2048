import styles from "./game.module.css";

interface ScoreBoxProps {
  label: string;
  value: number | null;
  variant?: "best";
}

export const ScoreBox = ({ label, value, variant }: ScoreBoxProps) => {
  return (
    <div
      className={`${styles.scoreBox}${variant === "best" ? ` ${styles.scoreBoxBest}` : ""}`}
    >
      <div className={styles.scoreLabel}>{label}</div>
      <div className={styles.scoreValue}>{value ?? "—"}</div>
    </div>
  );
};
