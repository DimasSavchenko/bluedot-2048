import UndoIcon from "@/icons/undo.svg";
import styles from "./undo-button.module.css";

interface UndoButtonProps {
  disabled: boolean;
  onClick: () => void;
}

export const UndoButton = ({ disabled, onClick }: UndoButtonProps) => {
  return (
    <div className={styles.undoButtonWrapper}>
      <button
        type="button"
        onClick={onClick}
        disabled={disabled}
        aria-label="Undo last move"
        className={styles.undoButton}
      >
        <UndoIcon />
      </button>
    </div>
  );
};
