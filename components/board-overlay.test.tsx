/**
 * @vitest-environment jsdom
 */
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BoardOverlay } from "./board-overlay";

afterEach(cleanup);

describe("BoardOverlay", () => {
  it("shows the win state with Keep Going and Try Again", () => {
    const onKeepGoing = vi.fn();
    const onNewGame = vi.fn();

    render(
      <BoardOverlay
        over={false}
        showWin
        onKeepGoing={onKeepGoing}
        onNewGame={onNewGame}
      />,
    );

    expect(screen.getByText("You Win!")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Keep Going" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Try Again" }),
    ).toBeInTheDocument();
  });

  it("shows game over with only Try Again", () => {
    render(
      <BoardOverlay
        over
        showWin={false}
        onKeepGoing={vi.fn()}
        onNewGame={vi.fn()}
      />,
    );

    expect(screen.getByText("Game Over!")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Keep Going" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Try Again" }),
    ).toBeInTheDocument();
  });

  it("prioritizes the win message when the player wins and gridlocks", () => {
    render(
      <BoardOverlay
        over
        showWin
        onKeepGoing={vi.fn()}
        onNewGame={vi.fn()}
      />,
    );

    expect(screen.getByText("You Win!")).toBeInTheDocument();
    expect(screen.getByText("No moves left.")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Keep Going" }),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Try Again" }),
    ).toBeInTheDocument();
  });

  it("calls overlay action handlers", () => {
    const onKeepGoing = vi.fn();
    const onNewGame = vi.fn();

    render(
      <BoardOverlay
        over={false}
        showWin
        onKeepGoing={onKeepGoing}
        onNewGame={onNewGame}
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: "Keep Going" }));
    fireEvent.click(screen.getByRole("button", { name: "Try Again" }));

    expect(onKeepGoing).toHaveBeenCalledOnce();
    expect(onNewGame).toHaveBeenCalledOnce();
  });
});
