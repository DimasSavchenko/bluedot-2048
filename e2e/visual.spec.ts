import { test, expect } from "@playwright/test";
import { SEED_RNG, playUntilOverlay } from "./helpers";

/** Board snapshots guard layout and z-index (overlay over tiles). See playwright.config.ts for snapshot settings. */
test.describe("2048 visual regression", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(SEED_RNG);
    // Pin the viewport so screenshot dimensions never depend on the environment.
    await page.setViewportSize({ width: 1280, height: 800 });
  });

  test("initial board matches the snapshot", async ({ page }) => {
    await page.goto("/");

    const board = page.getByRole("application", { name: /2048 board/i });
    await expect(board).toBeVisible();
    await expect(page.getByTestId("tile").first()).toBeVisible();

    await expect(board).toHaveScreenshot("board-initial.png");
  });

  test("result overlay matches the snapshot", async ({ page }) => {
    await page.goto("/");

    const board = page.getByRole("application", { name: /2048 board/i });
    await expect(board).toBeVisible();
    await expect(page.getByTestId("tile").first()).toBeVisible();

    const surfaced = await playUntilOverlay(page);
    expect(surfaced).toBe(true);

    const overlay = page.getByTestId("game-overlay");
    await expect(overlay).toBeVisible();
    await expect(page.getByTestId("overlay-title")).toHaveText(/You Win!|Game Over!/);

    // Snapshot the whole board so the overlay is captured *over* the tiles,
    // guarding the z-index/stacking-context regression visually.
    await expect(board).toHaveScreenshot("board-overlay.png");
  });
});
