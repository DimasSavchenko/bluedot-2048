"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  type Direction,
  type TileModel,
  boardFromTiles,
  canMove,
  createInitialTiles,
  hasWon,
  liveTiles,
  moveTiles,
  spawnTileModel,
} from "@/lib/game-engine";
import { createMulberry32, setRng } from "@/lib/rng";
import { A11y } from "./a11y";
import { BoardCells } from "./board-cells";
import { BoardOverlay } from "./board-overlay";
import { Footer } from "./footer";
import { Header } from "./header";
import boardStyles from "./board.module.css";
import styles from "./game.module.css";
import { Tile } from "./tile";

const BEST_KEY = "best-score-2048";

interface HistoryEntry {
  tiles: TileModel[];
  nextId: number;
  score: number;
  won: boolean;
  dismissedWin: boolean;
  over: boolean;
}

const DIRECTION_LABEL: Record<Direction, string> = {
  up: "up",
  down: "down",
  left: "left",
  right: "right",
};

function resolveSeed(): number | undefined {
  if (typeof window === "undefined") return undefined;

  if (window.__GAME2048_SEED__ !== undefined) {
    return window.__GAME2048_SEED__ >>> 0;
  }

  const seedParam = new URLSearchParams(window.location.search).get("seed");
  if (seedParam === null) return undefined;

  const parsed = Number(seedParam);
  return Number.isNaN(parsed) ? undefined : parsed >>> 0;
}

export const Game = () => {
  const [tiles, setTiles] = useState<TileModel[]>([]);
  const [nextId, setNextId] = useState(1);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState<number | null>(null);
  const [ready, setReady] = useState(false);
  const [won, setWon] = useState(false);
  const [dismissedWin, setDismissedWin] = useState(false);
  const [over, setOver] = useState(false);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [announcement, setAnnouncement] = useState("");

  const boardRef = useRef<HTMLDivElement>(null);
  const historyRef = useRef<HistoryEntry[]>([]);
  historyRef.current = history;

  useEffect(() => {
    const seed = resolveSeed();
    if (seed !== undefined) {
      setRng(createMulberry32(seed));
    }

    const stored = Number(localStorage.getItem(BEST_KEY) || "0");
    if (!Number.isNaN(stored)) setBest(stored);
    const initial = createInitialTiles(1);
    setTiles(initial.tiles);
    setNextId(initial.nextId);
    setReady(true);
  }, []);

  useEffect(() => {
    if (best !== null && score > best) {
      setBest(score);
      localStorage.setItem(BEST_KEY, String(score));
    }
  }, [score, best]);

  const handleMove = useCallback(
    (direction: Direction) => {
      if (!ready || over || (won && !dismissedWin)) return;
      const result = moveTiles(tiles, direction, nextId);
      if (!result.moved) return;

      setHistory((h) => [
        ...h,
        { tiles: liveTiles(tiles), nextId, score, won, dismissedWin, over },
      ]);

      const spawned = spawnTileModel(result.tiles, result.nextId);
      setTiles(spawned.tiles);
      setNextId(spawned.nextId);

      const newScore = score + result.gained;
      setScore(newScore);

      const board = boardFromTiles(spawned.tiles);
      const justWon = !won && hasWon(board);
      const isOver = !canMove(board);
      if (justWon) setWon(true);
      if (isOver) setOver(true);

      const parts: string[] = [`Moved ${DIRECTION_LABEL[direction]}.`];
      if (result.gained > 0) {
        parts.push(`Merged tiles for ${result.gained} points.`);
      }
      parts.push(`Score ${newScore}.`);
      if (justWon && isOver) {
        parts.push("You reached 2048! You win, but no moves remain.");
      } else if (justWon) {
        parts.push("You reached 2048! You win.");
      } else if (isOver) {
        parts.push("No moves left. Game over.");
      }
      setAnnouncement(parts.join(" "));
    },
    [ready, over, won, dismissedWin, tiles, nextId, score],
  );

  const newGame = useCallback(() => {
    const initial = createInitialTiles(1);
    setTiles(initial.tiles);
    setNextId(initial.nextId);
    setScore(0);
    setWon(false);
    setDismissedWin(false);
    setOver(false);
    setHistory([]);
    setAnnouncement("New game started.");
    boardRef.current?.focus();
  }, []);

  const undo = useCallback(() => {
    const h = historyRef.current;
    if (h.length === 0) return;

    const last = h[h.length - 1];
    setTiles(last.tiles);
    setNextId(last.nextId);
    setScore(last.score);
    setWon(last.won);
    setDismissedWin(last.dismissedWin);
    setOver(last.over);
    setAnnouncement(`Move undone. Score ${last.score}.`);
    setHistory(h.slice(0, -1));
  }, []);

  const onKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (!ready) return;
      const map: Record<string, Direction> = {
        ArrowUp: "up",
        ArrowDown: "down",
        ArrowLeft: "left",
        ArrowRight: "right",
        w: "up",
        s: "down",
        a: "left",
        d: "right",
      };
      const dir =
        map[e.key] ??
        (e.key.length === 1 ? map[e.key.toLowerCase()] : undefined);
      if (dir) {
        e.preventDefault();
        handleMove(dir);
      }
    },
    [ready, handleMove],
  );

  const touchStart = useRef<{ x: number; y: number } | null>(null);

  const onTouchStart = (e: React.TouchEvent) => {
    if (!ready) return;
    const t = e.touches[0];
    touchStart.current = { x: t.clientX, y: t.clientY };
  };

  const onTouchEnd = (e: React.TouchEvent) => {
    if (!ready || !touchStart.current) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touchStart.current.x;
    const dy = t.clientY - touchStart.current.y;
    const absX = Math.abs(dx);
    const absY = Math.abs(dy);
    const threshold = 30;
    if (Math.max(absX, absY) < threshold) return;
    if (absX > absY) {
      handleMove(dx > 0 ? "right" : "left");
    } else {
      handleMove(dy > 0 ? "down" : "up");
    }
    touchStart.current = null;
  };

  const showWin = won && !dismissedWin;

  const keepGoing = useCallback(() => {
    setDismissedWin(true);
    boardRef.current?.focus();
  }, []);

  return (
    <div className={styles.shell}>
      <Header score={score} best={best} ready={ready} onNewGame={newGame} />
      <A11y announcement={announcement} />

      <div className={styles.boardArea}>
        <div
          ref={boardRef}
          tabIndex={ready ? 0 : -1}
          role="application"
          aria-label="2048 board. Use arrow keys to play."
          aria-describedby="board-instructions"
          aria-busy={!ready}
          onKeyDown={onKeyDown}
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
          className={boardStyles.board}
        >
          <BoardCells />

          <div className={boardStyles.tileLayer}>
            {ready && tiles.map((tile) => <Tile key={tile.id} tile={tile} />)}
          </div>

          {(showWin || over) && (
            <BoardOverlay
              over={over}
              showWin={showWin}
              onKeepGoing={keepGoing}
              onNewGame={newGame}
            />
          )}
        </div>
      </div>

      <Footer undoDisabled={!ready || history.length === 0} onUndo={undo} />
    </div>
  );
};
