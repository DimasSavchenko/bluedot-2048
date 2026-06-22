import { type Rng, getRng } from "./rng";

export type Board = number[][];

export const SIZE = 4;

export function createEmptyBoard(): Board {
  return Array.from({ length: SIZE }, () =>
    Array.from({ length: SIZE }, () => 0),
  );
}

export function cloneBoard(board: Board): Board {
  return board.map((row) => [...row]);
}

function getEmptyCells(board: Board): Array<[number, number]> {
  const cells: Array<[number, number]> = [];
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      if (board[r][c] === 0) cells.push([r, c]);
    }
  }
  return cells;
}

// Spawns a new tile (2 with 90% chance, 4 with 10%) in a random empty cell.
export function spawnTile(board: Board, random: Rng = getRng()): Board {
  const empty = getEmptyCells(board);
  if (empty.length === 0) return board;
  const [r, c] = empty[Math.floor(random() * empty.length)];
  const next = cloneBoard(board);
  next[r][c] = random() < 0.9 ? 2 : 4;
  return next;
}

export type Direction = "up" | "down" | "left" | "right";

function slideRowLeft(row: number[]): { row: number[]; gained: number } {
  const filtered = row.filter((v) => v !== 0);
  const merged: number[] = [];
  let gained = 0;
  for (let i = 0; i < filtered.length; i++) {
    if (i < filtered.length - 1 && filtered[i] === filtered[i + 1]) {
      const value = filtered[i] * 2;
      merged.push(value);
      gained += value;
      i++; // skip next, can only merge once
    } else {
      merged.push(filtered[i]);
    }
  }
  while (merged.length < SIZE) merged.push(0);
  return { row: merged, gained };
}

function transpose(board: Board): Board {
  const next = createEmptyBoard();
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      next[c][r] = board[r][c];
    }
  }
  return next;
}

function reverseRows(board: Board): Board {
  return board.map((row) => [...row].reverse());
}

export interface MoveResult {
  board: Board;
  gained: number;
  moved: boolean;
}

export function move(board: Board, direction: Direction): MoveResult {
  let working = cloneBoard(board);
  let gained = 0;

  // Transform so the move becomes a "left" slide.
  if (direction === "up") working = transpose(working);
  if (direction === "down") working = reverseRows(transpose(working));
  if (direction === "right") working = reverseRows(working);

  for (let r = 0; r < SIZE; r++) {
    const { row, gained: g } = slideRowLeft(working[r]);
    working[r] = row;
    gained += g;
  }

  // Reverse the transform.
  if (direction === "up") working = transpose(working);
  if (direction === "down") working = transpose(reverseRows(working));
  if (direction === "right") working = reverseRows(working);

  const moved = JSON.stringify(working) !== JSON.stringify(board);
  return { board: working, gained, moved };
}

export function hasWon(board: Board): boolean {
  return board.some((row) => row.some((v) => v >= 2048));
}

export function canMove(board: Board): boolean {
  if (getEmptyCells(board).length > 0) return true;
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      const v = board[r][c];
      if (c < SIZE - 1 && board[r][c + 1] === v) return true;
      if (r < SIZE - 1 && board[r + 1][c] === v) return true;
    }
  }
  return false;
}

/* Plain numeric board above; tile identity layer below for slide/merge animation. */

export interface TileModel {
  /** Stable identity so React can animate the same DOM node across moves. */
  id: number;
  value: number;
  row: number;
  col: number;
  /** Spawned by the most recent move (drives the appear/pop animation). */
  isNew?: boolean;
  /** Result of a merge on the most recent move (drives the merge pop). */
  merged?: boolean;
  /**
   * A source tile that slid into a merge and should disappear once the
   * animation completes. Kept around only so it can animate into place; it is
   * excluded from the logical board used for the next move.
   */
  mergedAway?: boolean;
}

export interface TileMoveResult {
  tiles: TileModel[];
  gained: number;
  moved: boolean;
  /** The next free id, threaded through so callers stay pure/deterministic. */
  nextId: number;
}

const VECTORS: Record<Direction, { dr: number; dc: number }> = {
  up: { dr: -1, dc: 0 },
  down: { dr: 1, dc: 0 },
  left: { dr: 0, dc: -1 },
  right: { dr: 0, dc: 1 },
};

/** The subset of tiles that represent the actual, current board state. */
export function liveTiles(tiles: TileModel[]): TileModel[] {
  return tiles.filter((t) => !t.mergedAway);
}

export function boardFromTiles(tiles: TileModel[]): Board {
  const board = createEmptyBoard();
  for (const t of liveTiles(tiles)) {
    board[t.row][t.col] = t.value;
  }
  return board;
}

export function createInitialTiles(
  startId = 1,
  random: Rng = getRng(),
): {
  tiles: TileModel[];
  nextId: number;
} {
  let tiles: TileModel[] = [];
  let nextId = startId;
  for (let i = 0; i < 2; i++) {
    const spawned = spawnTileModel(tiles, nextId, random);
    tiles = spawned.tiles;
    nextId = spawned.nextId;
  }
  return { tiles, nextId };
}

export function spawnTileModel(
  tiles: TileModel[],
  startId: number,
  random: Rng = getRng(),
): { tiles: TileModel[]; nextId: number } {
  const board = boardFromTiles(tiles);
  const empty = getEmptyCells(board);
  if (empty.length === 0) return { tiles, nextId: startId };
  const [row, col] = empty[Math.floor(random() * empty.length)];
  const value = random() < 0.9 ? 2 : 4;
  return {
    tiles: [...tiles, { id: startId, value, row, col, isNew: true }],
    nextId: startId + 1,
  };
}

/**
 * Slides and merges tiles in the given direction while preserving tile
 * identities. Merged tiles keep their source tiles as short-lived `mergedAway`
 * ghosts so the UI can animate the slide before swapping in the combined tile.
 */
export function moveTiles(
  tiles: TileModel[],
  direction: Direction,
  startId: number,
): TileMoveResult {
  const { dr, dc } = VECTORS[direction];
  const grid: Array<Array<TileModel | null>> = Array.from(
    { length: SIZE },
    () => Array.from({ length: SIZE }, () => null as TileModel | null),
  );

  for (const t of liveTiles(tiles)) {
    grid[t.row][t.col] = { id: t.id, value: t.value, row: t.row, col: t.col };
  }

  // Traverse from the edge the tiles are moving toward so the leading tiles
  // settle first.
  const rows = dr > 0 ? [3, 2, 1, 0] : [0, 1, 2, 3];
  const cols = dc > 0 ? [3, 2, 1, 0] : [0, 1, 2, 3];

  const ghosts: TileModel[] = [];
  let nextId = startId;
  let gained = 0;
  let moved = false;

  const inBounds = (r: number, c: number) =>
    r >= 0 && r < SIZE && c >= 0 && c < SIZE;

  for (const r of rows) {
    for (const c of cols) {
      const tile = grid[r][c];
      if (!tile) continue;

      let nr = r;
      let nc = c;
      while (inBounds(nr + dr, nc + dc) && grid[nr + dr][nc + dc] === null) {
        nr += dr;
        nc += dc;
      }

      // Look one further for a merge target.
      const tr = nr + dr;
      const tc = nc + dc;
      const target = inBounds(tr, tc) ? grid[tr][tc] : null;

      if (target && target.value === tile.value && !target.merged) {
        grid[r][c] = null;
        const mergedTile: TileModel = {
          id: nextId++,
          value: tile.value * 2,
          row: tr,
          col: tc,
          merged: true,
        };
        // Both source tiles slide into the merge cell, then fade out.
        ghosts.push({ ...tile, row: tr, col: tc, mergedAway: true });
        ghosts.push({ ...target, row: tr, col: tc, mergedAway: true });
        grid[tr][tc] = mergedTile;
        gained += mergedTile.value;
        moved = true;
      } else {
        grid[r][c] = null;
        grid[nr][nc] = { id: tile.id, value: tile.value, row: nr, col: nc };
        if (nr !== r || nc !== c) moved = true;
      }
    }
  }

  const survivors: TileModel[] = [];
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      const t = grid[r][c];
      if (t) survivors.push(t);
    }
  }

  return { tiles: [...ghosts, ...survivors], gained, moved, nextId };
}
