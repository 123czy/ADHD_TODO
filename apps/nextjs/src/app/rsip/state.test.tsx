/**
 * @file state.test.tsx
 * @input RSIP page, i18n provider, storage adapter, test utilities
 * @output State-layer tests for PolicyTree initialization and persistence
 * @pos App / Nextjs Route
 * @invariant Policy node storage stays in sync with UI actions
 */
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  I18nProvider,
  clearFocusStats,
  clearPolicyNodes,
  getPolicyNodes,
  setPolicyNodes,
} from "@acme/web";
import { beforeEach, describe, expect, it } from "vitest";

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

describe("RSIP state", () => {
  beforeEach(() => {
    clearPolicyNodes();
    clearFocusStats();
  });

  it("hydrates policy nodes from storage", async () => {
    const seeded = setPolicyNodes([
      {
        id: "root-1",
        content_if: "If",
        content_then: "Then",
        parent_id: null,
        created_at: new Date().toISOString(),
      },
    ]);

    renderRsip();

    await waitFor(() => {
      expect(
        screen.getByText(/Local sync active/i),
      ).toBeInTheDocument();
    });

    expect(
      screen.getByTestId(`rsip-node-${seeded[0].id}`),
    ).toBeInTheDocument();
  });

  it("persists add and cascade delete to storage", async () => {
    renderRsip();

    const user = userEvent.setup();
    const addButton = await screen.findByTestId("rsip-add-node");

    await typeDirective(user, "After dinner", "Clean the desk");
    await user.click(addButton);

    let stored = getPolicyNodes();
    expect(stored).toHaveLength(1);

    const rootId = stored[0].id;
    const rootCard = screen.getByTestId(`rsip-node-${rootId}`);

    await user.click(
      within(rootCard).getByRole("button", { name: /dismantle/i }),
    );
    await user.click(await screen.findByTestId("rsip-delete-confirm"));

    await waitFor(() => {
      stored = getPolicyNodes();
      expect(stored).toHaveLength(0);
    });
  });
});
