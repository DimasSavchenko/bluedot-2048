import { defineConfig, devices } from "@playwright/test";

const PORT = Number(process.env.E2E_PORT ?? 3100);
const baseURL = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 1,
  reporter: "list",
  /**
   * Visual baselines use a fixed `-chromium-linux` suffix so CI (ubuntu +
   * Playwright image) is the source of truth. Regenerate in CI or on Linux with:
   * `pnpm test:e2e --update-snapshots`
   */
  snapshotPathTemplate:
    "{testDir}/{testFilePath}-snapshots/{arg}-chromium-linux{ext}",
  /**
   * Visual snapshot defaults.
   *
   * `animations: "disabled"` freezes CSS transitions/animations (tile slides,
   * overlay fade-in) so screenshots are stable. A tiny `maxDiffPixelRatio`
   * tolerance absorbs sub-pixel anti-aliasing differences without letting real
   * regressions through.
   */
  expect: {
    toHaveScreenshot: {
      animations: "disabled",
      maxDiffPixelRatio: 0.01,
    },
  },
  use: {
    baseURL,
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `pnpm exec next dev -p ${PORT}`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
    stdout: "pipe",
    stderr: "pipe",
  },
});
