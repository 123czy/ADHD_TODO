/**
 * @file page.test.tsx
 * @input RSIP page, i18n provider, storage adapter, test utilities
 * @output UI tests for RSIP add, cascade delete, confirmations, and stats
 * @pos App / Nextjs Route
 * @invariant Tests rely on stable data-testid selectors
 */
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  I18nProvider,
  clearFocusChain,
  clearFocusStats,
  clearPolicyNodes,
  getFocusStats,
  setFocusChain,
  setFocusStats,
} from "@acme/web";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "~/test-utils";

import RsipPage from "./page";

const renderRsip = () => {
  return renderWithProviders(
    <I18nProvider initialLocale="en">
      <RsipPage />
    </I18nProvider>,
  );
};

const typeDirective = async (
  user: ReturnType<typeof userEvent.setup>,
  ifText: string,
  thenText: string,
) => {
  const ifInput = screen.getByTestId("rsip-input-if");
  const thenInput = screen.getByTestId("rsip-input-then");
  await user.clear(ifInput);
  await user.type(ifInput, ifText);
  await user.clear(thenInput);
  await user.type(thenInput, thenText);
};

describe("RSIP page", () => {
  beforeEach(() => {
    clearPolicyNodes();
    clearFocusChain();
    clearFocusStats();
  });

  it("adds nodes, cascades delete, and enforces daily limit", async () => {
    renderRsip();

    const user = userEvent.setup();
    const addButton = await screen.findByTestId("rsip-add-node");

    await typeDirective(user, "After dinner", "Clean the desk");
    await user.click(addButton);

    const [rootCard] = await screen.findAllByTestId(/rsip-node-/);
    expect(rootCard).toBeInTheDocument();
    expect(addButton).toBeDisabled();
    expect(screen.getByTestId("rsip-daily-limit")).toBeInTheDocument();

    await user.click(
      within(rootCard).getByRole("button", { name: /add child/i }),
    );
    expect(screen.getByTestId("rsip-add-node")).toBeEnabled();

    await typeDirective(user, "After desk", "Prepare tea");
    await user.click(screen.getByTestId("rsip-add-node"));

    expect(screen.getAllByTestId(/rsip-node-/)).toHaveLength(2);

    await user.click(
      within(rootCard).getByRole("button", { name: /dismantle/i }),
    );
    await user.click(await screen.findByTestId("rsip-delete-confirm"));

    await waitFor(() => {
      expect(screen.queryAllByTestId(/rsip-node-/)).toHaveLength(0);
    });
  });

  it("shows confirmation modal and cancel keeps directives intact", async () => {
    renderRsip();

    const user = userEvent.setup();
    const addButton = await screen.findByTestId("rsip-add-node");

    await typeDirective(user, "After dinner", "Clean the desk");
    await user.click(addButton);

    const [rootCard] = await screen.findAllByTestId(/rsip-node-/);
    await user.click(
      within(rootCard).getByRole("button", { name: /dismantle/i }),
    );

    expect(await screen.findByTestId("rsip-delete-modal")).toBeInTheDocument();
    await user.click(screen.getByTestId("rsip-delete-cancel"));

    await waitFor(() => {
      expect(screen.queryByTestId("rsip-delete-modal")).not.toBeInTheDocument();
    });
    expect(screen.getAllByTestId(/rsip-node-/)).toHaveLength(1);
  });

  it("highlights cascades and animates destruction", async () => {
    renderRsip();

    const user = userEvent.setup();
    const addButton = await screen.findByTestId("rsip-add-node");

    await typeDirective(user, "After dinner", "Clean the desk");
    await user.click(addButton);

    const [rootCard] = await screen.findAllByTestId(/rsip-node-/);
    await user.click(
      within(rootCard).getByRole("button", { name: /add child/i }),
    );
    await typeDirective(user, "After desk", "Prepare tea");
    await user.click(screen.getByTestId("rsip-add-node"));

    await user.click(
      within(rootCard).getByRole("button", { name: /dismantle/i }),
    );
    await user.click(await screen.findByTestId("rsip-delete-confirm"));

    const highlighted = screen.getAllByTestId(/rsip-node-/);
    highlighted.forEach((node) => {
      expect(node).toHaveAttribute("data-cascade", "true");
      expect(node).toHaveAttribute("data-destruction", "true");
    });

    await waitFor(() => {
      expect(screen.queryAllByTestId(/rsip-node-/)).toHaveLength(0);
    });
  });

  it("updates stats panel and persists destroyed tree counts", async () => {
    setFocusChain({
      current_streak: 2,
      max_streak: 6,
      exceptions: [],
      status: "IDLE",
    });
    setFocusStats({ destroyed_policy_trees: 0 });

    renderRsip();

    await waitFor(() => {
      expect(screen.getByText(/Local sync active/i)).toBeInTheDocument();
    });

    expect(screen.getByTestId("stats-max-streak")).toHaveTextContent("6");
    expect(screen.getByTestId("stats-destroyed-count")).toHaveTextContent("0");

    const user = userEvent.setup();
    await typeDirective(user, "After dinner", "Clean the desk");
    await user.click(screen.getByTestId("rsip-add-node"));

    const [rootCard] = await screen.findAllByTestId(/rsip-node-/);
    await user.click(
      within(rootCard).getByRole("button", { name: /dismantle/i }),
    );
    await user.click(await screen.findByTestId("rsip-delete-confirm"));

    await waitFor(() => {
      expect(screen.queryAllByTestId(/rsip-node-/)).toHaveLength(0);
    });

    await waitFor(() => {
      expect(screen.getByTestId("stats-destroyed-count")).toHaveTextContent("1");
    });
    expect(getFocusStats().destroyed_policy_trees).toBe(1);
  });

  it("respects reduced motion by removing directives without delay", async () => {
    const originalMatchMedia = window.matchMedia;
    Object.defineProperty(window, "matchMedia", {
      value: (query: string) => ({
        matches: query.includes("prefers-reduced-motion"),
        media: query,
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      }),
      writable: true,
    });

    renderRsip();

    const user = userEvent.setup();
    await typeDirective(user, "After dinner", "Clean the desk");
    await user.click(await screen.findByTestId("rsip-add-node"));

    const [rootCard] = await screen.findAllByTestId(/rsip-node-/);
    await user.click(
      within(rootCard).getByRole("button", { name: /dismantle/i }),
    );
    await user.click(await screen.findByTestId("rsip-delete-confirm"));

    await waitFor(() => {
      expect(screen.queryAllByTestId(/rsip-node-/)).toHaveLength(0);
    });
    expect(screen.getByTestId("rsip-tree")).toHaveAttribute(
      "data-reduced-motion",
      "true",
    );

    Object.defineProperty(window, "matchMedia", {
      value: originalMatchMedia,
      writable: true,
    });
  });
});
