# Bluedot 2048

Technical assessment submission for **Bluedot** — a fully playable implementation of the classic **2048** sliding-tile puzzle, styled to match the provided Figma design. Built with Next.js (App Router), React, and TypeScript.

## Approach & Key Decisions

The project splits a **pure game engine** from a **thin presentation layer** so rules are easy to reason about and test in isolation.

| Layer                          | Role                                                  |
| ------------------------------ | ----------------------------------------------------- |
| `lib/game-engine.ts`           | Pure engine — slide, merge, spawn, win/loss detection |
| `lib/rng.ts`                   | Injectable random source (mulberry32) for spawning    |
| `lib/game-engine.test.ts`      | Vitest coverage of engine rules and tile identity     |
| `components/game.tsx`          | React state, history, input, persistence, layout      |
| `components/tile.tsx`          | Tile presentation and CSS animations                  |
| `components/board-overlay.tsx` | Win / game-over overlay                               |

### Engine

All state transitions are **pure functions** — no React, no DOM. A single merge per tile per move is enforced by the standard compress → merge → compress pass.

A **tile-tracking layer** (`TileModel`, `moveTiles`, `spawnTileModel`) sits on top of the numeric board and threads a stable `id` through every move so tiles can animate as they slide and merge. Short-lived `mergedAway` ghost tiles let source tiles animate into a merge cell before unmounting.

### Injectable RNG

Tile spawning reads from an injectable RNG (`lib/rng.ts`), defaulting to `Math.random()`. This enables:

- **E2E / visual tests** — `window.__GAME2048_SEED__` is set before the app boots for a fully deterministic scripted run
- **Reproducible games in the browser** — append `?seed=<number>` to the URL (e.g. `?seed=2654435769`)

### React container

`components/game.tsx` owns tiles, score, best score, win/game-over flags, undo history, and live-region announcements. History entries store the full pre-move snapshot (tiles, score, `won`, `dismissedWin`, `over`) so undo restores game state correctly.

Input: **arrow keys**, **WASD**, and **touch swipes**. The board is a focusable `role="application"` region with `aria-live` announcements.

### Presentation

- Tiles are absolutely positioned and moved with CSS `transform` transitions; merge/spawn use keyframe pops
- `prefers-reduced-motion` disables animations
- Design tokens live in `app/globals.css`; Manrope is loaded via `next/font` in `app/layout.tsx`
- Win/over overlay uses an explicit `z-index` above the tile layer (tiles set `will-change: transform`, which creates stacking contexts)

### Notable details

- **SSR-safe init** — the board renders empty on the server; tiles are seeded client-side in `useEffect` to avoid hydration mismatches
- **Best score** — persisted in `localStorage`
- **Unlimited undo** — full move history with correct flag restoration
- **Simultaneous win + game over** — reaching 2048 on the final move shows "You Win!" with a "No moves left." subtitle; "Keep Going" is hidden when the board is gridlocked
- **Responsive header** — mobile slide-down menu with score / best / new game

## Running Locally

Requires Node.js 18+ and [pnpm](https://pnpm.io/).

```bash
pnpm install
pnpm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Production build:

```bash
pnpm run build
pnpm run start
```

### Reproducible games

Visit `http://localhost:3000/?seed=2654435769` to play a deterministic game (same opening tiles and spawns every time).

## Controls

- **Arrow keys** or **WASD** — move tiles (WASD is case-insensitive)
- **Swipe** — move tiles on touch devices
- **New Game** — reset the board and score
- **Undo** — step back one move (curved arrow below the board)
- **Keep Going** — dismiss the win overlay and continue past 2048

## Testing

Two complementary test layers: **Vitest** (unit + component) and **Playwright** (e2e + visual).

### Unit & component tests (Vitest)

```bash
pnpm test          # run once
pnpm test:watch    # re-run on change
```

| File                                | Coverage                                                                                                |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------- |
| `lib/game-engine.test.ts`           | Slide/merge in all directions, single-merge-per-move, win/loss/gridlock, seeded spawning, tile identity |
| `components/game.test.tsx`          | Keyboard/swipe input, win & game-over overlays, undo state restoration                                  |
| `components/board-overlay.test.tsx` | Overlay copy and actions, including win + game over                                                     |

### End-to-end & visual tests (Playwright)

```bash
pnpm test:e2e                          # run smoke + visual suite
pnpm test:e2e --update-snapshots       # refresh baselines after intended UI changes
```

| File                 | Coverage                                                                                           |
| -------------------- | -------------------------------------------------------------------------------------------------- |
| `e2e/smoke.spec.ts`  | Scripted key sequence surfaces the result overlay; z-index regression guard via `elementFromPoint` |
| `e2e/visual.spec.ts` | Screenshot comparison of the seeded initial board and the result overlay                           |
| `e2e/helpers.ts`     | Seeded RNG init (`window.__GAME2048_SEED__`) and `playUntilOverlay` utility                        |

Playwright starts the Next.js dev server automatically (`playwright.config.ts` on port `3100`). Animations are frozen for screenshots; a 1% pixel tolerance absorbs sub-pixel differences.

Visual baselines use a fixed `-chromium-linux` suffix so **CI is the source of truth** for snapshot images. Generated artifacts (`test-results/`, `playwright-report/`) are gitignored; only `e2e/*-snapshots/` baselines are committed.

> On macOS/Windows, visual tests may differ slightly from Linux baselines due to font rendering. Run `pnpm test:e2e` locally for smoke coverage; trust CI for snapshot updates, or regenerate with `--update-snapshots` on Linux.

### CI

GitHub Actions (`.github/workflows/e2e.yml`) runs on push/PR to `main`/`master`:

1. `pnpm test` — Vitest suite inside the Playwright Docker image
2. `pnpm test:e2e` — full Playwright suite on Ubuntu with pinned `mcr.microsoft.com/playwright:v1.61.0-noble`

## Bluedot Technical Assessment

Completed as part of Bluedot’s hiring process.

<details>
<summary>Original brief (for reference)</summary>

**Core**

- 4×4 grid with value-styled tiles; 90/10 spawn for 2/4
- Arrow-key sliding, merging (one merge per tile per move), spawn after valid moves
- Running score + best score across sessions
- Win at 2048, game over when gridlocked, New Game button

**Technical**

- React, CSS Modules, Next.js

**Bonus (implemented)**

- Touch/swipe support
- Unlimited undo with full history

</details>

## Future Improvements

### Gameplay

- Limited / redo undo with a move counter
- In-progress board persistence to `localStorage`
- Animated "+4" score deltas on merge
- Game stats (win rate, highest tile, streaks)

### Engine & architecture

- `useReducer` / `useGame2048` hook to consolidate the state machine as features grow
- Configurable grid size and win target (3×3, 5×5, endless)
- Shareable replay format from move history

### Quality & UX

- User-facing animation toggle and high-contrast theme
- Touch affordances (direction hint, haptic feedback)
- Further responsive polish for very small / large viewports
