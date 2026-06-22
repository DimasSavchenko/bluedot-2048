import { test, expect } from "@playwright/test";
import { SEED_RNG, playUntilOverlay } from "./helpers";

test.describe("2048 end-to-end smoke test", () => {
  test.beforeEach(async ({ page }) => {
    await page.addInitScript(SEED_RNG);
  });

  test("a scripted sequence surfaces the result overlay above the tiles", async ({
    page,
  }) => {
    await page.goto("/");

    // The board renders on the server, but tiles are seeded client-side after
    // hydration to avoid a Math.random() hydration mismatch.
    const board = page.getByRole("application", { name: /2048 board/i });
    await expect(board).toBeVisible();
    await expect(page.getByTestId("tile").first()).toBeVisible();

    const surfaced = await playUntilOverlay(page);
    expect(surfaced).toBe(true);

    const overlay = page.getByTestId("game-overlay");
    await expect(overlay).toBeVisible();
    await expect(page.getByTestId("overlay-title")).toHaveText(
      /You Win!|Game Over!/,
    );

    // Regression guard for the z-index issue: tiles set `will-change: transform`
    // (creating stacking contexts), so the overlay must still paint on top.
    // We assert that the element painted at the board's center is the overlay
    // (or one of its children), not a tile underneath it.
    const overlayIsOnTop = await page.evaluate(() => {
      const boardEl = document.querySelector('[role="application"]');
      const overlayEl = document.querySelector('[data-testid="game-overlay"]');
      if (!boardEl || !overlayEl) return false;
      const rect = boardEl.getBoundingClientRect();
      const hit = document.elementFromPoint(
        rect.left + rect.width / 2,
        rect.top + rect.height / 2,
      );
      return !!hit && (hit === overlayEl || overlayEl.contains(hit));
    });
    expect(overlayIsOnTop).toBe(true);

    await expect(
      overlay.getByRole("button", { name: /try again/i }),
    ).toBeVisible();
  });
});
