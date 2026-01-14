/**
 * @file state.test.tsx
 * @input CTDP page, i18n provider, storage adapter, test utilities
 * @output State-layer tests for FocusChain initialization and persistence
 * @pos App / Nextjs Route
 * @invariant Storage-backed state matches rendered status
 */
import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  I18nProvider,
  clearFocusChain,
  clearFocusStats,
  clearUserConfig,
  getFocusChain,
  getUserConfig,
  setFocusChain,
} from "@acme/web";
import { beforeEach, describe, expect, it } from "vitest";

import { renderWithProviders } from "~/test-utils";

import CtdpPage from "./page";

const renderCtdp = () => {
  return renderWithProviders(
    <I18nProvider initialLocale="en">
      <CtdpPage />
    </I18nProvider>,
  );
};

const completeRitual = async (
  user: ReturnType<typeof userEvent.setup>,
) => {
  await user.click(screen.getByTestId("ritual-seat-checkbox"));
  await user.click(screen.getByTestId("ritual-signal-checkbox"));
  await user.click(screen.getByTestId("ritual-confirm"));
};

describe("CTDP state", () => {
  beforeEach(() => {
    clearFocusChain();
    clearFocusStats();
    clearUserConfig();
  });

  it("hydrates focus chain from storage", async () => {
    setFocusChain({
      current_streak: 5,
      max_streak: 8,
      exceptions: [],
      status: "FOCUSING",
    });

    renderCtdp();

    await waitFor(() => {
      expect(
        screen.getByText(/Local sync active/i),
      ).toBeInTheDocument();
    });

    expect(screen.getByText(/Current status:/i)).toHaveTextContent(
      "FOCUSING",
    );
    expect(screen.getByTestId("current-streak")).toHaveTextContent("5");
  });

  it("persists focus chain status transitions", async () => {
    renderCtdp();

    await waitFor(() => {
      expect(
        screen.getByText(/Local sync active/i),
      ).toBeInTheDocument();
    });

    const user = userEvent.setup();
    await completeRitual(user);

    const startBuffer = await screen.findByTestId("start-buffer");
    await user.click(startBuffer);

    expect(getFocusChain().status).toBe("BUFFERING");
  });

  it("persists buffer and focus timing calibration", async () => {
    renderCtdp();

    await waitFor(() => {
      expect(
        screen.getByText(/Local sync active/i),
      ).toBeInTheDocument();
    });

    const user = userEvent.setup();
    await completeRitual(user);

    const bufferInput = await screen.findByTestId("buffer-minutes-input");
    fireEvent.change(bufferInput, { target: { value: "20" } });

    const focusInput = screen.getByTestId("focus-minutes-input");
    fireEvent.change(focusInput, { target: { value: "70" } });

    expect(getUserConfig()).toEqual({
      sacred_seat_text: "",
      signal_text: "",
      buffer_window_minutes: 20,
      focus_planned_minutes: 70,
    });
  });
});
