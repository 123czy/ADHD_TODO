/**
 * @file page.test.tsx
 * @input CTDP page, storage adapter, test utilities
 * @output UI tests for CTDP rituals and verdicts
 * @pos App / Nextjs Route
 * @invariant Tests rely on stable data-testid selectors
 */
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { clearFocusChain, clearUserConfig, setFocusChain } from "@acme/web";
import { beforeEach, describe, expect, it } from "vitest";

import { renderWithProviders } from "~/test-utils";

import CtdpPage from "./page";

const seedFocusChain = (current: number, max: number) => {
  setFocusChain({
    current_streak: current,
    max_streak: max,
    exceptions: [],
    status: "IDLE",
  });
};

const runToCourt = async () => {
  const user = userEvent.setup();
  await user.click(screen.getByTestId("ritual-seat-checkbox"));
  await user.click(screen.getByTestId("ritual-signal-checkbox"));
  await user.click(screen.getByTestId("ritual-confirm"));
  await user.click(screen.getByTestId("start-buffer"));
  await user.click(screen.getByTestId("start-focus"));
  await user.click(await screen.findByTestId("open-court"));
  return user;
};

describe("CTDP page", () => {
  beforeEach(() => {
    clearFocusChain();
    clearUserConfig();
  });

  it("records amendments inside the shame pillar", async () => {
    seedFocusChain(2, 5);
    renderWithProviders(<CtdpPage />);

    // Wait for component to fully hydrate and render
    await waitFor(
      () => {
        expect(screen.getByText(/Local sync active/i)).toBeInTheDocument();
      },
      { timeout: 3000 },
    );

    const user = await runToCourt();
    await user.type(
      screen.getByTestId("court-amendment-input"),
      "Allow quick replies",
    );
    await user.click(screen.getByTestId("court-amend"));

    const list = await screen.findByTestId("shame-pillar-list");
    expect(within(list).getByText(/Allow quick replies/i)).toBeInTheDocument();
  });

  it("resets current streak on failure verdict", async () => {
    seedFocusChain(4, 7);
    renderWithProviders(<CtdpPage />);

    // Wait for component to fully hydrate and render
    await waitFor(
      () => {
        expect(screen.getByText(/Local sync active/i)).toBeInTheDocument();
      },
      { timeout: 3000 },
    );

    const user = await runToCourt();
    await user.click(screen.getByTestId("court-fail"));

    expect(await screen.findByTestId("current-streak")).toHaveTextContent("0");
  });
});
