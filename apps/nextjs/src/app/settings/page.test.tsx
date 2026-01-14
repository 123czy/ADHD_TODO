/**
 * @file page.test.tsx
 * @input Settings page, i18n provider, storage adapter (EN/zh)
 * @output UI tests for language switching, backup flows, and mobile shell layout
 * @pos App / Nextjs Route
 * @invariant Tests use stable data-testid selectors
 */
import { fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  I18nProvider,
  clearFocusChain,
  clearFocusStats,
  clearPolicyNodes,
  clearUserConfig,
  getFocusChain,
  getPolicyNodes,
  getUserConfig,
  setFocusChain,
  setFocusStats,
  setPolicyNodes,
  setUserConfig,
} from "@acme/web";
import { beforeEach, describe, expect, it } from "vitest";

import { renderWithProviders } from "~/test-utils";

import SettingsPage from "./page";

const renderSettings = () => {
  return renderWithProviders(
    <I18nProvider initialLocale="en">
      <SettingsPage />
    </I18nProvider>,
  );
};

describe("Settings page", () => {
  beforeEach(() => {
    clearFocusChain();
    clearFocusStats();
    clearPolicyNodes();
    clearUserConfig();
  });

  it("switches language across UI text", async () => {
    const user = userEvent.setup();
    renderSettings();

    expect(screen.getByTestId("settings-title")).toHaveTextContent(
      "Settings",
    );
    expect(screen.getByTestId("backup-title")).toHaveTextContent("Backup");

    await user.selectOptions(screen.getByTestId("locale-select"), "zh");

    expect(screen.getByTestId("settings-title")).toHaveTextContent(
      "\u8bbe\u7f6e",
    );
    expect(screen.getByTestId("backup-title")).toHaveTextContent(
      "\u5907\u4efd",
    );
  });

  it("exports and imports backup data via the UI", async () => {
    setFocusChain({
      current_streak: 3,
      max_streak: 7,
      exceptions: [],
      status: "FOCUSING",
    });
    setFocusStats({ destroyed_policy_trees: 2 });
    setPolicyNodes([
      {
        id: "policy-1",
        content_if: "If distracted",
        content_then: "Pause timer",
        parent_id: null,
        created_at: "2024-03-01T00:00:00.000Z",
      },
    ]);
    setUserConfig({
      sacred_seat_text: "Library",
      signal_text: "Bell",
      buffer_window_minutes: 20,
      focus_planned_minutes: 55,
    });

    const user = userEvent.setup();
    renderSettings();

    await user.click(screen.getByTestId("backup-export"));
    const exportOutput = screen.getByTestId(
      "backup-export-output",
    ) as HTMLTextAreaElement;
    const parsed = JSON.parse(exportOutput.value) as {
      data: {
        focusChain: ReturnType<typeof getFocusChain>;
        policyNodes: ReturnType<typeof getPolicyNodes>;
        userConfig: ReturnType<typeof getUserConfig>;
      };
    };

    expect(parsed.data.focusChain).toEqual({
      current_streak: 3,
      max_streak: 7,
      exceptions: [],
      status: "FOCUSING",
    });
    expect(parsed.data.policyNodes).toEqual([
      {
        id: "policy-1",
        content_if: "If distracted",
        content_then: "Pause timer",
        parent_id: null,
        created_at: "2024-03-01T00:00:00.000Z",
      },
    ]);
    expect(parsed.data.userConfig).toEqual({
      sacred_seat_text: "Library",
      signal_text: "Bell",
      buffer_window_minutes: 20,
      focus_planned_minutes: 55,
    });

    clearFocusChain();
    clearPolicyNodes();
    clearUserConfig();

    const importInput = screen.getByTestId(
      "backup-import-input",
    ) as HTMLTextAreaElement;
    fireEvent.change(importInput, {
      target: { value: JSON.stringify(parsed) },
    });
    await user.click(screen.getByTestId("backup-import"));

    expect(screen.getByTestId("backup-status")).toHaveTextContent(
      "Backup restored",
    );
    expect(getFocusChain()).toEqual({
      current_streak: 3,
      max_streak: 7,
      exceptions: [],
      status: "FOCUSING",
    });
    expect(getPolicyNodes()).toEqual([
      {
        id: "policy-1",
        content_if: "If distracted",
        content_then: "Pause timer",
        parent_id: null,
        created_at: "2024-03-01T00:00:00.000Z",
      },
    ]);
    expect(getUserConfig()).toEqual({
      sacred_seat_text: "Library",
      signal_text: "Bell",
      buffer_window_minutes: 20,
      focus_planned_minutes: 55,
    });
  });

  it("keeps the shell scroll-safe on mobile viewports", () => {
    renderSettings();

    const shell = screen.getByTestId("settings-shell");
    expect(shell).toHaveClass("overflow-x-hidden");
    expect(shell).toHaveClass("min-h-[100dvh]");
  });
});
