/**
 * @file test-utils.tsx
 * @input React Testing Library render
 * @output renderWithProviders helper
 * @pos App / Testing
 * @invariant Providers stay minimal for deterministic tests
 */
import type { ReactElement } from "react";

import { render } from "@testing-library/react";

const renderWithProviders = (ui: ReactElement) => {
  return render(ui);
};

export { renderWithProviders };
