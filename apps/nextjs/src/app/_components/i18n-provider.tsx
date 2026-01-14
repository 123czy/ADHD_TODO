/**
 * @file i18n-provider.tsx
 * @input Web i18n provider and React children
 * @output App-scoped i18n provider wrapper
 * @pos App / Nextjs UI Component
 * @invariant Provider remains client-only
 */
"use client";

import type { ReactNode } from "react";

import { I18nProvider } from "@acme/web";

const AppI18nProvider = ({ children }: { children: ReactNode }) => {
  return <I18nProvider>{children}</I18nProvider>;
};

export { AppI18nProvider };
