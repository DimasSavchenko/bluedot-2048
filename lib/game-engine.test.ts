import { afterEach, describe, expect, it, vi } from "vitest";
import {
  type Board,
  type TileModel,
  boardFromTiles,
  canMove,
  createEmptyBoard,
  createInitialTiles,
  hasWon,
  liveTiles,
  move,
  moveTiles,
  spawnTile,
  spawnTileModel,
} from "./game-engine";
import { createMulberry32, resetRng, setRng } from "./rng";

/** Builds a 4x4 board from a partial/ragged 2D array, padding with zeros. */
function board(rows: number[][]): Board {
  const b = createEmptyBoard();
  rows.forEach((row, r) => row.forEach((v, c) => (b[r][c] = v)));
  return b;
}

afterEach(() => {
  vi.restoreAllMocks();
  resetRng();
});

describe("move - sliding and merging", () => {
  it("slides tiles to the left without merging", () => {
    const result = move(board([[0, 0, 2, 4]]), "left");
    expect(result.board[0]).toEqual([2, 4, 0, 0]);
    expect(result.gained).toBe(0);
    expect(result.moved).toBe(true);
  });

  it("merges two equal tiles and reports the gained score", () => {
    const result = move(board([[2, 2, 0, 0]]), "left");
    expect(result.board[0]).toEqual([4, 0, 0, 0]);
    expect(result.gained).toBe(4);
  });

  it("only merges a tile once per move", () => {
    const result = move(board([[2, 2, 2, 0]]), "left");
    expect(result.board[0]).toEqual([4, 2, 0, 0]);
    expect(result.gained).toBe(4);
  });

  it("merges two independent pairs in a single row", () => {
    const result = move(board([[2, 2, 2, 2]]), "left");
    expect(result.board[0]).toEqual([4, 4, 0, 0]);
    expect(result.gained).toBe(8);
  });

  it("merges to the right against the correct edge", () => {
    const result = move(board([[2, 2, 4, 0]]), "right");
    expect(result.board[0]).toEqual([0, 0, 4, 4]);
  });

  it("slides and merges vertically (up)", () => {
    const result = move(board([[2], [2], [0], [4]]), "up");
    expect(result.board.map((row) => row[0])).toEqual([4, 4, 0, 0]);
    expect(result.gained).toBe(4);
  });

  it("slides and merges vertically (down)", () => {
    const result = move(board([[4], [2], [2], [0]]), "down");
    expect(result.board.map((row) => row[0])).toEqual([0, 0, 4, 4]);
  });

  it("reports moved=false when nothing changes", () => {
    const start = board([
      [2, 4, 2, 4],
      [4, 2, 4, 2],
      [2, 4, 2, 4],
      [4, 2, 4, 2],
    ]);
    const result = move(start, "left");
    expect(result.moved).toBe(false);
    expect(result.board).toEqual(start);
  });
});

describe("win and loss detection", () => {
  it("detects a winning board", () => {
    expect(hasWon(board([[2, 4, 8, 2048]]))).toBe(true);
    expect(hasWon(board([[2, 4, 8, 16]]))).toBe(false);
  });

  it("allows moves while empty cells remain", () => {
    expect(canMove(board([[2, 4, 8, 16]]))).toBe(true);
  });

  it("allows moves when an adjacent merge is possible on a full board", () => {
    const full = board([
      [2, 2, 4, 8],
      [4, 8, 16, 32],
      [8, 16, 32, 64],
      [16, 32, 64, 128],
    ]);
    expect(canMove(full)).toBe(true);
  });

  it("detects game over on a gridlocked board", () => {
    const locked = board([
      [2, 4, 2, 4],
      [4, 2, 4, 2],
      [2, 4, 2, 4],
      [4, 2, 4, 2],
    ]);
    expect(canMove(locked)).toBe(false);
  });
});

describe("spawnTile", () => {
  it("places a new tile in the only empty cell", () => {
    vi.spyOn(Math, "random").mockReturnValue(0); // first empty cell, value 2
    const start = board([
      [2, 4, 8, 16],
      [4, 8, 16, 32],
      [8, 16, 32, 64],
      [16, 32, 64, 0],
    ]);
    const next = spawnTile(start);
    expect(next[3][3]).toBe(2);
  });

  it("spawns a 4 when the roll is in the top 10%", () => {
    setRng(
      (() => {
        let calls = 0;
        return () => {
          calls += 1;
          return calls === 1 ? 0 : 0.95;
        };
      })(),
    );
    const next = spawnTile(createEmptyBoard());
    expect(next[0][0]).toBe(4);
  });
});

describe("tile-tracking layer", () => {
  it("creates two distinct opening tiles", () => {
    const { tiles, nextId } = createInitialTiles(1);
    expect(liveTiles(tiles)).toHaveLength(2);
    expect(new Set(tiles.map((t) => t.id)).size).toBe(2);
    expect(tiles.every((t) => t.isNew)).toBe(true);
    expect(nextId).toBe(3);
  });

  it("preserves a tile's id as it slides", () => {
    const tiles: TileModel[] = [{ id: 7, value: 2, row: 0, col: 3 }];
    const result = moveTiles(tiles, "left", 100);
    const moved = liveTiles(result.tiles)[0];
    expect(moved.id).toBe(7);
    expect(moved.col).toBe(0);
    expect(result.moved).toBe(true);
  });

  it("keeps merged source tiles as ghosts and creates a new merged tile", () => {
    const tiles: TileModel[] = [
      { id: 1, value: 2, row: 0, col: 0 },
      { id: 2, value: 2, row: 0, col: 1 },
    ];
    const result = moveTiles(tiles, "left", 50);

    const ghosts = result.tiles.filter((t) => t.mergedAway);
    expect(ghosts).toHaveLength(2);
    expect(ghosts.every((g) => g.row === 0 && g.col === 0)).toBe(true);

    const survivors = liveTiles(result.tiles);
    expect(survivors).toHaveLength(1);
    expect(survivors[0]).toMatchObject({
      id: 50,
      value: 4,
      merged: true,
      row: 0,
      col: 0,
    });
    expect(result.gained).toBe(4);
    expect(result.nextId).toBe(51);
  });

  it("derives a clean board that ignores merge ghosts", () => {
    const tiles: TileModel[] = [
      { id: 1, value: 2, row: 0, col: 0 },
      { id: 2, value: 2, row: 0, col: 1 },
    ];
    const result = moveTiles(tiles, "left", 50);
    expect(boardFromTiles(result.tiles)[0]).toEqual([4, 0, 0, 0]);
  });

  it("reports moved=false when a move changes nothing", () => {
    const tiles: TileModel[] = [{ id: 1, value: 2, row: 0, col: 0 }];
    const result = moveTiles(tiles, "left", 10);
    expect(result.moved).toBe(false);
    expect(result.nextId).toBe(10);
  });

  it("adds exactly one new tile when spawning", () => {
    setRng(() => 0);
    const tiles: TileModel[] = [{ id: 1, value: 2, row: 0, col: 0 }];
    const { tiles: next, nextId } = spawnTileModel(tiles, 2);
    expect(liveTiles(next)).toHaveLength(2);
    const spawned = next.find((t) => t.isNew);
    expect(spawned?.id).toBe(2);
    expect(nextId).toBe(3);
  });

  it("produces deterministic openings when the RNG is seeded", () => {
    const first = createInitialTiles(1, createMulberry32(0x9e3779b9));
    const second = createInitialTiles(1, createMulberry32(0x9e3779b9));
    expect(first).toEqual(second);
  });
});
