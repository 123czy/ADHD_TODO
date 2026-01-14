/**
 * @file layout.tsx
 * @input Theme/motion/i18n providers, CTDP alert listener, Next.js metadata, global styles
 * @output Root layout wrapping app routes with shared providers and PWA setup
 * @pos App / Nextjs Route
 * @invariant Providers render before route content
 */
import type { Metadata, Viewport } from "next";
import { GeistMono } from "geist/font/mono";
import { GeistSans } from "geist/font/sans";

import { ThemeProvider, ThemeToggle } from "@acme/web/theme";
import { Toaster } from "@acme/web/toast";

import { env } from "~/env";
import { AppI18nProvider } from "~/app/_components/i18n-provider";
import { CtdpAlertListener } from "~/app/_components/ctdp-alerts";
import { PwaRegister } from "~/app/_components/pwa-register";
import { MotionRoot } from "~/app/_motion";
import { TRPCReactProvider } from "~/trpc/react";

import "~/app/globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(
    env.VERCEL_ENV === "production"
      ? "https://turbo.t3.gg"
      : "http://localhost:3000",
  ),
  applicationName: "Create T3 Turbo",
  title: "Create T3 Turbo",
  description: "Simple monorepo with shared backend for web & mobile apps",
  manifest: "/manifest.webmanifest",
  openGraph: {
    title: "Create T3 Turbo",
    description: "Simple monorepo with shared backend for web & mobile apps",
    url: "https://create-t3-turbo.vercel.app",
    siteName: "Create T3 Turbo",
  },
  twitter: {
    card: "summary_large_image",
    site: "@jullerino",
    creator: "@jullerino",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "white" },
    { media: "(prefers-color-scheme: dark)", color: "black" },
  ],
};

export default function RootLayout(props: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`min-h-screen bg-background font-sans text-foreground antialiased ${GeistSans.variable} ${GeistMono.variable}`}
      >
        <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
          <AppI18nProvider>
            <MotionRoot>
              <TRPCReactProvider>{props.children}</TRPCReactProvider>
            </MotionRoot>
          </AppI18nProvider>
          <CtdpAlertListener />
          <PwaRegister />
          <div className="absolute bottom-4 right-4">
            <ThemeToggle />
          </div>
          <Toaster />
        </ThemeProvider>
      </body>
    </html>
  );
}
