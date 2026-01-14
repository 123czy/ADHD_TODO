/**
 * @file page.test.tsx
 * @input Main page, i18n provider, test utilities
 * @output UI tests for navigation and locale switching
 * @pos App / Nextjs Route
 * @invariant Tests rely on stable data-testid selectors
 */
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { I18nProvider } from "@acme/web";
import { describe, expect, it } from "vitest";

import { renderWithProviders } from "~/test-utils";

import MainPage from "./page";

const renderMain = () => {
  return renderWithProviders(
    <I18nProvider initialLocale="en">
      <MainPage />
    </I18nProvider>,
  );
};

describe("Main page", () => {
  it("renders navigation links and switches locale", async () => {
    const user = userEvent.setup();
    renderMain();

    expect(screen.getByTestId("main-nav-ctdp")).toHaveAttribute(
      "href",
      "/ctdp",
    );
    expect(screen.getByTestId("main-nav-rsip")).toHaveAttribute(
      "href",
      "/rsip",
    );
    expect(screen.getByTestId("main-nav-settings")).toHaveAttribute(
      "href",
      "/settings",
    );
    expect(screen.getByTestId("main-hero-title")).toHaveTextContent(
      "Focus Protocol",
    );

    await user.selectOptions(screen.getByTestId("main-locale-select"), "zh");

    expect(screen.getByTestId("main-hero-title")).toHaveTextContent(
      "\u4e13\u6ce8\u534f\u8bae",
    );
    expect(screen.getByTestId("main-nav-settings")).toHaveTextContent(
      "\u8bbe\u7f6e",
    );
  });
});
