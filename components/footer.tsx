import styles from "./footer.module.css";
import { UndoButton } from "./undo-button";

interface FooterProps {
  undoDisabled: boolean;
  onUndo: () => void;
}

export const Footer = ({ undoDisabled, onUndo }: FooterProps) => {
  return (
    <footer className={styles.footer}>
      <UndoButton disabled={undoDisabled} onClick={onUndo} />
      <p className={styles.copyright}>
        &copy; 2026 Bluedot. All rights reserved.
      </p>
    </footer>
  );
};
