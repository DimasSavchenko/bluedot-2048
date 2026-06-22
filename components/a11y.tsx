import styles from "./game.module.css";

interface A11yProps {
  announcement: string;
}

export const A11y = ({ announcement }: A11yProps) => {
  return (
    <>
      <p id="board-instructions" className={styles.srOnly}>
        Use the arrow keys or W, A, S, D to slide the tiles. Swipe on touch
        devices. Combine tiles with the same number to reach 2048.
      </p>

      <div aria-live="polite" role="status" className={styles.srOnly}>
        {announcement}
      </div>
    </>
  );
};
