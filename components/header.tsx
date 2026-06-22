"use client";

import { useCallback, useEffect, useId, useState } from "react";
import LogoIcon from "@/icons/logo.svg";
import MenuIcon from "@/icons/menu.svg";
import { ScoreBox } from "./score-box";
import gameStyles from "./game.module.css";
import styles from "./header.module.css";

interface HeaderProps {
  score: number;
  best: number | null;
  ready: boolean;
  onNewGame: () => void;
}

export const Header = ({ score, best, ready, onNewGame }: HeaderProps) => {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuId = useId();

  const closeMenu = useCallback(() => setMenuOpen(false), []);

  const handleNewGame = useCallback(() => {
    onNewGame();
    closeMenu();
  }, [closeMenu, onNewGame]);

  useEffect(() => {
    if (!menuOpen) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeMenu();
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [closeMenu, menuOpen]);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 640px)");
    const onChange = () => {
      if (mq.matches) closeMenu();
    };

    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, [closeMenu]);

  return (
    <header className={styles.header}>
      <div className={styles.mobileBar}>
        <button
          type="button"
          className={styles.menuButton}
          aria-expanded={menuOpen}
          aria-controls={menuId}
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <MenuIcon />
        </button>

        <ScoreBox label="Score" value={score} />
      </div>

      <div className={styles.desktopBar}>
        <LogoIcon />

        <div className={styles.scoreRow}>
          <ScoreBox label="Score" value={score} />
          <ScoreBox label="Best" value={best} variant="best" />
        </div>

        <button
          type="button"
          onClick={onNewGame}
          disabled={!ready}
          className={gameStyles.primaryButton}
        >
          New Game
        </button>
      </div>

      {menuOpen && (
        <>
          <button
            type="button"
            className={styles.backdrop}
            aria-label="Close menu"
            onClick={closeMenu}
          />
          <nav id={menuId} className={styles.menuPanel} aria-label="Game menu">
            <div className={styles.menuLogo}>
              <LogoIcon />
            </div>

            <ScoreBox label="Best" value={best} variant="best" />

            <button
              type="button"
              onClick={handleNewGame}
              disabled={!ready}
              className={`${gameStyles.primaryButton} ${styles.menuNewGame}`}
            >
              New Game
            </button>
          </nav>
        </>
      )}
    </header>
  );
};
