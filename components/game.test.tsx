/**
 * @vitest-environment jsdom
 */
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { TileModel } from "@/lib/game-engine";

const gameEngine = vi.hoisted(() => ({
  actualMoveTiles: null as
    | ((
        tiles: TileModel[],
        direction: import("@/lib/game-engine").Direction,
        nextId: number,
      ) => import("@/lib/game-engine").TileMoveResult)
    | null,
  mockCreateInitialTiles: vi.fn(),
  mockMoveTiles: vi.fn(),
  mockSpawnTileModel: vi.fn(),
}));

vi.mock("@/lib/game-engine", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/game-engine")>();
  gameEngine.actualMoveTiles = actual.moveTiles;
  return {
    ...actual,
    createInitialTiles: gameEngine.mockCreateInitialTiles,
    moveTiles: gameEngine.mockMoveTiles,
    spawnTileModel: gameEngine.mockSpawnTileModel,
  };
});

import { Game } from "./game";

function tilesFromBoard(rows: number[][]): TileModel[] {
  const tiles: TileModel[] = [];
  let id = 1;
  rows.forEach((row, r) =>
    row.forEach((value, c) => {
      if (value !== 0) {
        tiles.push({ id: id++, value, row: r, col: c });
      }
    }),
  );
  return tiles;
}

async function getReadyBoard() {
  const board = await screen.findByRole("application");
  await waitFor(() => expect(board).toHaveAttribute("aria-busy", "false"));
  return board;
}

function setupDefaultMocks() {
  localStorage.clear();
  gameEngine.mockCreateInitialTiles.mockReturnValue({
    tiles: [{ id: 1, value: 2, row: 0, col: 3 }],
    nextId: 2,
  });
  gameEngine.mockMoveTiles.mockImplementation((tiles, direction, nextId) =>
    gameEngine.actualMoveTiles!(tiles, direction, nextId),
  );
  gameEngine.mockSpawnTileModel.mockImplementation((tiles, nextId) => ({
    tiles,
    nextId,
  }));
}

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

describe("Game keyboard handling", () => {
  beforeEach(setupDefaultMocks);

  it("moves tiles on arrow keys and enables undo", async () => {
    render(<Game />);
    const board = await getReadyBoard();

    fireEvent.keyDown(board, { key: "ArrowLeft" });

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Undo last move" }),
      ).toBeEnabled();
    });
    expect(screen.getByRole("status")).toHaveTextContent(/Moved left/i);
  });

  it("moves tiles on WASD keys", async () => {
    render(<Game />);
    const board = await getReadyBoard();

    fireEvent.keyDown(board, { key: "a" });

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Undo last move" }),
      ).toBeEnabled();
    });
    expect(screen.getByRole("status")).toHaveTextContent(/Moved left/i);
  });
});

describe("Game swipe handling", () => {
  beforeEach(() => {
    setupDefaultMocks();
    gameEngine.mockCreateInitialTiles.mockReturnValue({
      tiles: [{ id: 1, value: 2, row: 0, col: 0 }],
      nextId: 2,
    });
  });

  it("moves tiles on a horizontal swipe", async () => {
    render(<Game />);
    const board = await getReadyBoard();

    fireEvent.touchStart(board, {
      touches: [{ clientX: 200, clientY: 200 }],
    });
    fireEvent.touchEnd(board, {
      changedTouches: [{ clientX: 260, clientY: 200 }],
    });

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Undo last move" }),
      ).toBeEnabled();
    });
    expect(screen.getByRole("status")).toHaveTextContent(/Moved right/i);
  });

  it("moves tiles on a vertical swipe", async () => {
    render(<Game />);
    const board = await getReadyBoard();

    fireEvent.touchStart(board, {
      touches: [{ clientX: 100, clientY: 100 }],
    });
    fireEvent.touchEnd(board, {
      changedTouches: [{ clientX: 100, clientY: 160 }],
    });

    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Undo last move" }),
      ).toBeEnabled();
    });
    expect(screen.getByRole("status")).toHaveTextContent(/Moved down/i);
  });

  it("ignores swipes below the movement threshold", async () => {
    render(<Game />);
    const board = await getReadyBoard();

    fireEvent.touchStart(board, {
      touches: [{ clientX: 100, clientY: 100 }],
    });
    fireEvent.touchEnd(board, {
      changedTouches: [{ clientX: 120, clientY: 100 }],
    });

    expect(
      screen.getByRole("button", { name: "Undo last move" }),
    ).toBeDisabled();
  });
});

describe("Game win and game-over overlays", () => {
  beforeEach(() => {
    localStorage.clear();
    gameEngine.mockSpawnTileModel.mockImplementation((tiles, nextId) => ({
      tiles,
      nextId,
    }));
  });

  it("shows the win overlay after reaching 2048", async () => {
    gameEngine.mockCreateInitialTiles.mockReturnValue({
      tiles: [
        { id: 1, value: 1024, row: 0, col: 0 },
        { id: 2, value: 1024, row: 0, col: 1 },
      ],
      nextId: 3,
    });
    gameEngine.mockMoveTiles.mockImplementation((tiles, direction, nextId) =>
      gameEngine.actualMoveTiles!(tiles, direction, nextId),
    );

    render(<Game />);
    const board = await getReadyBoard();

    fireEvent.keyDown(board, { key: "ArrowLeft" });

    expect(await screen.findByText("You Win!")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Keep Going" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(/You reached 2048/i);
  });

  it("blocks moves while the win overlay is visible", async () => {
    gameEngine.mockCreateInitialTiles.mockReturnValue({
      tiles: [
        { id: 1, value: 1024, row: 0, col: 0 },
        { id: 2, value: 1024, row: 0, col: 1 },
      ],
      nextId: 3,
    });
    gameEngine.mockMoveTiles.mockImplementation((tiles, direction, nextId) =>
      gameEngine.actualMoveTiles!(tiles, direction, nextId),
    );

    render(<Game />);
    const board = await getReadyBoard();
    fireEvent.keyDown(board, { key: "ArrowLeft" });

    expect(await screen.findByText("You Win!")).toBeInTheDocument();

    fireEvent.keyDown(board, { key: "ArrowRight" });

    expect(screen.getByRole("status")).not.toHaveTextContent(/Moved right/i);
  });

  it("dismisses the win overlay when Keep Going is clicked", async () => {
    gameEngine.mockCreateInitialTiles.mockReturnValue({
      tiles: [
        { id: 1, value: 1024, row: 0, col: 0 },
        { id: 2, value: 1024, row: 0, col: 1 },
      ],
      nextId: 3,
    });
    gameEngine.mockMoveTiles.mockImplementation((tiles, direction, nextId) =>
      gameEngine.actualMoveTiles!(tiles, direction, nextId),
    );

    render(<Game />);
    const board = await getReadyBoard();
    fireEvent.keyDown(board, { key: "ArrowLeft" });

    fireEvent.click(await screen.findByRole("button", { name: "Keep Going" }));

    await waitFor(() => {
      expect(screen.queryByText("You Win!")).not.toBeInTheDocument();
    });
  });

  it("shows the game-over overlay when no moves remain", async () => {
    const locked = tilesFromBoard([
      [2, 4, 2, 4],
      [4, 2, 4, 2],
      [2, 4, 2, 4],
      [4, 2, 4, 2],
    ]);

    gameEngine.mockCreateInitialTiles.mockReturnValue({
      tiles: [{ id: 1, value: 2, row: 0, col: 3 }],
      nextId: 2,
    });
    gameEngine.mockMoveTiles.mockReturnValue({
      moved: true,
      gained: 2,
      tiles: locked,
      nextId: 17,
    });

    render(<Game />);
    const board = await getReadyBoard();
    fireEvent.keyDown(board, { key: "ArrowLeft" });

    expect(await screen.findByText("Game Over!")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Keep Going" }),
    ).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(/Game over/i);
  });

  it("restores pre-win state when undoing the winning move", async () => {
    gameEngine.mockCreateInitialTiles.mockReturnValue({
      tiles: [
        { id: 1, value: 1024, row: 0, col: 0 },
        { id: 2, value: 1024, row: 0, col: 1 },
      ],
      nextId: 3,
    });
    gameEngine.mockMoveTiles.mockImplementation((tiles, direction, nextId) =>
      gameEngine.actualMoveTiles!(tiles, direction, nextId),
    );

    render(<Game />);
    const board = await getReadyBoard();
    fireEvent.keyDown(board, { key: "ArrowLeft" });

    expect(await screen.findByText("You Win!")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Undo last move" }));

    await waitFor(() => {
      expect(screen.queryByText("You Win!")).not.toBeInTheDocument();
    });
    expect(screen.getByRole("status")).toHaveTextContent(/Move undone/i);
  });

  it("restores dismissed-win state when undoing after keep going", async () => {
    gameEngine.mockCreateInitialTiles.mockReturnValue({
      tiles: [
        { id: 1, value: 1024, row: 0, col: 0 },
        { id: 2, value: 1024, row: 0, col: 1 },
      ],
      nextId: 3,
    });
    gameEngine.mockMoveTiles.mockImplementation((tiles, direction, nextId) =>
      gameEngine.actualMoveTiles!(tiles, direction, nextId),
    );

    render(<Game />);
    const board = await getReadyBoard();
    fireEvent.keyDown(board, { key: "ArrowLeft" });

    expect(await screen.findByText("You Win!")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Keep Going" }));
    await waitFor(() => {
      expect(screen.queryByText("You Win!")).not.toBeInTheDocument();
    });

    fireEvent.keyDown(board, { key: "ArrowRight" });
    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Undo last move" }),
      ).toBeEnabled();
    });

    fireEvent.click(screen.getByRole("button", { name: "Undo last move" }));

    await waitFor(() => {
      expect(screen.queryByText("You Win!")).not.toBeInTheDocument();
    });
    fireEvent.keyDown(board, { key: "ArrowLeft" });
    expect(screen.getByRole("status")).not.toHaveTextContent(/Moved left/i);
  });

  it("starts a new game from the overlay", async () => {
    gameEngine.mockCreateInitialTiles
      .mockReturnValueOnce({
        tiles: [
          { id: 1, value: 1024, row: 0, col: 0 },
          { id: 2, value: 1024, row: 0, col: 1 },
        ],
        nextId: 3,
      })
      .mockReturnValueOnce({
        tiles: [{ id: 1, value: 2, row: 0, col: 0 }],
        nextId: 2,
      });
    gameEngine.mockMoveTiles.mockImplementation((tiles, direction, nextId) =>
      gameEngine.actualMoveTiles!(tiles, direction, nextId),
    );

    render(<Game />);
    const board = await getReadyBoard();
    fireEvent.keyDown(board, { key: "ArrowLeft" });

    fireEvent.click(await screen.findByRole("button", { name: "Try Again" }));

    await waitFor(() => {
      expect(screen.queryByText("You Win!")).not.toBeInTheDocument();
    });
    expect(screen.getByRole("status")).toHaveTextContent(/New game started/i);
    expect(gameEngine.mockCreateInitialTiles).toHaveBeenCalledTimes(2);
  });
});
