import styles from "./board-overlay.module.css";
import gameStyles from "./game.module.css";

interface BoardOverlayProps {
  over: boolean;
  showWin: boolean;
  onKeepGoing: () => void;
  onNewGame: () => void;
}

function overlayTitle(showWin: boolean, over: boolean): string {
  if (showWin && over) return "You Win!";
  if (over) return "Game Over!";
  return "You Win!";
}

export const BoardOverlay = ({
  over,
  showWin,
  onKeepGoing,
  onNewGame,
}: BoardOverlayProps) => {
  const wonAndOver = showWin && over;

  return (
    <div className={styles.overlay} data-testid="game-overlay">
      <div className={styles.overlayMessage}>
        <p className={styles.overlayTitle} data-testid="overlay-title">
          {overlayTitle(showWin, over)}
        </p>
        {wonAndOver && (
          <p className={styles.overlaySubtitle} data-testid="overlay-subtitle">
            No moves left.
          </p>
        )}
      </div>
      <div className={styles.overlayActions}>
        {showWin && !over && (
          <button
            type="button"
            onClick={onKeepGoing}
            className={`${gameStyles.primaryButton} ${styles.overlayButton}`}
          >
            Keep Going
          </button>
        )}
        <button
          type="button"
          onClick={onNewGame}
          className={`${gameStyles.primaryButton} ${styles.overlayButton}`}
        >
          Try Again
        </button>
      </div>
    </div>
  );
};
