/**
 * @file test-utils.tsx
 * @input React Testing Library render, MotionRoot wrapper
 * @output renderWithProviders helper
 * @pos App / Testing
 * @invariant Providers stay minimal for deterministic tests
 */
import type { ReactElement } from "react";

import { render } from "@testing-library/react";

import { MotionRoot } from "~/app/_motion";

const renderWithProviders = (ui: ReactElement) => {
  return render(<MotionRoot>{ui}</MotionRoot>);
};

export { renderWithProviders };
