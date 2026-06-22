import type { Page } from "@playwright/test";

/** Shared with the app via `window.__GAME2048_SEED__` (see `lib/rng.ts`). */
export const E2E_RNG_SEED = 0x9e3779b9;

/**
 * Deterministic RNG seam.
 *
 * The game engine reads tile rolls from an injectable RNG. We set a fixed seed
 * before any app code runs so the same scripted key sequence always produces
 * the same board.
 */
export const SEED_RNG = `window.__GAME2048_SEED__ = ${E2E_RNG_SEED};`;

export const DIRECTIONS = [
  "ArrowLeft",
  "ArrowUp",
  "ArrowRight",
  "ArrowDown",
] as const;

const MAX_MOVES = 600;

/**
 * Plays a fixed, cycling sequence of moves until the result overlay appears
 * (or we hit the move cap). Returns whether the overlay surfaced.
 */
export async function playUntilOverlay(page: Page): Promise<boolean> {
  const overlay = page.getByTestId("game-overlay");
  const board = page.getByRole("application", { name: /2048 board/i });
  await board.click(); // focus the board so it receives key events

  for (let i = 0; i < MAX_MOVES; i++) {
    if (await overlay.isVisible()) return true;
    await page.keyboard.press(DIRECTIONS[i % DIRECTIONS.length]);
    await page.waitForTimeout(15);
  }
  return overlay.isVisible();
}
