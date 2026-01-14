/**
 * @file logs.test.tsx
 * @input RSIP page, i18n provider, logging facade mock, test utilities
 * @output Log coverage tests for RSIP key events, confirmations, and stats
 * @pos App / Nextjs Route
 * @invariant Key RSIP actions emit expected event names
 */
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { I18nProvider, clearFocusStats, clearPolicyNodes } from "@acme/web";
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

const loggerSpy = vi.hoisted(() => {
  const events: string[] = [];
  const make = (event: string) =>
    vi.fn(() => {
      events.push(event);
    });
  const spy = {
    events,
    logger: {},
    logEvent: vi.fn(),
    rsipNodeAdded: make("rsip.node.added"),
    rsipNodeDeleted: make("rsip.node.deleted"),
    rsipNodeCascadeDeleted: make("rsip.node.cascade_deleted"),
    rsipNodeDestructionTriggered: make("rsip.node.destruction.triggered"),
    rsipDeleteConfirmOpened: make("rsip.delete.confirm.opened"),
    rsipDeleteConfirmCancelled: make("rsip.delete.confirm.cancelled"),
    rsipDeleteConfirmConfirmed: make("rsip.delete.confirm.confirmed"),
    rsipDestroyedTreesUpdated: make("rsip.stats.destroyed_trees.updated"),
    rsipDailyLimitTriggered: make("rsip.daily_limit.triggered"),
  };
  const reset = () => {
    events.length = 0;
    spy.logEvent.mockClear();
    spy.rsipNodeAdded.mockClear();
    spy.rsipNodeDeleted.mockClear();
    spy.rsipNodeCascadeDeleted.mockClear();
    spy.rsipNodeDestructionTriggered.mockClear();
    spy.rsipDeleteConfirmOpened.mockClear();
    spy.rsipDeleteConfirmCancelled.mockClear();
    spy.rsipDeleteConfirmConfirmed.mockClear();
    spy.rsipDestroyedTreesUpdated.mockClear();
    spy.rsipDailyLimitTriggered.mockClear();
  };
  return { spy, reset };
});

vi.mock("@acme/logging", () => ({
  createFocusProtocolLogger: () => loggerSpy.spy,
}));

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

describe("RSIP log coverage", () => {
  beforeEach(() => {
    loggerSpy.reset();
    clearPolicyNodes();
    clearFocusStats();
  });

  it("logs add, delete, cascade, and daily limit events", async () => {
    renderRsip();

    const user = userEvent.setup();
    const addButton = await screen.findByTestId("rsip-add-node");

    await typeDirective(user, "After dinner", "Clean the desk");
    await user.click(addButton);

    await waitFor(() => {
      expect(loggerSpy.spy.rsipDailyLimitTriggered).toHaveBeenCalledTimes(1);
    });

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

    await waitFor(() => {
      expect(loggerSpy.spy.rsipNodeCascadeDeleted).toHaveBeenCalled();
    });

    expect(loggerSpy.spy.events).toEqual([
      "rsip.node.added",
      "rsip.daily_limit.triggered",
      "rsip.node.added",
      "rsip.delete.confirm.opened",
      "rsip.delete.confirm.confirmed",
      "rsip.node.destruction.triggered",
      "rsip.node.deleted",
      "rsip.node.cascade_deleted",
      "rsip.stats.destroyed_trees.updated",
    ]);
  });
});
