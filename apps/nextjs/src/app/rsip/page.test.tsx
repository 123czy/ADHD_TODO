/**
 * @file page.test.tsx
 * @input RSIP page, storage adapter, test utilities
 * @output UI tests for RSIP add, cascade delete, and daily limit
 * @pos App / Nextjs Route
 * @invariant Tests rely on stable data-testid selectors
 */
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { clearPolicyNodes } from "@acme/web";
import { beforeEach, describe, expect, it } from "vitest";

import { renderWithProviders } from "~/test-utils";

import RsipPage from "./page";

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
  });

  it("adds nodes, cascades delete, and enforces daily limit", async () => {
    renderWithProviders(<RsipPage />);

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

    await waitFor(() => {
      expect(screen.queryAllByTestId(/rsip-node-/)).toHaveLength(0);
    });
  });
});
