/**
 * @file page.tsx
 * @input I18n hook, motion primitives, Next.js fonts, route links
 * @output Main landing page with navigation and persistent locale switching
 * @pos App / Nextjs Route
 * @invariant Locale changes persist across navigation
 */
"use client";

import { Cormorant_Garamond, IBM_Plex_Mono } from "next/font/google";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";

import { cn, useI18n } from "@acme/web";

import {
  cardVariants,
  containerVariants,
  listItemVariants,
  listVariants,
  m,
  pageVariants,
  sectionVariants,
  useReducedMotion,
} from "~/app/_motion";

const displayFont = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const bodyFont = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["300", "400", "500"],
});

export default function MainPage() {
  const reducedMotion = useReducedMotion();
  const [reveal, setReveal] = useState(false);
  const { locale, locales, localeLabels, setLocale, dictionary } = useI18n();
  const mainDictionary = dictionary.main;

  useEffect(() => {
    setReveal(true);
  }, []);

  const navItems = useMemo(
    () => [
      {
        href: "/rsip",
        label: mainDictionary.nav.rsip,
        testId: "main-nav-rsip",
      },
      {
        href: "/ctdp",
        label: mainDictionary.nav.ctdp,
        testId: "main-nav-ctdp",
      },
      {
        href: "/settings",
        label: mainDictionary.nav.settings,
        testId: "main-nav-settings",
      },
    ],
    [mainDictionary.nav],
  );

  const missionPoints = useMemo(
    () => [
      mainDictionary.missionPoints.oath,
      mainDictionary.missionPoints.ritual,
      mainDictionary.missionPoints.cascade,
    ],
    [mainDictionary.missionPoints],
  );

  const moduleCards = useMemo(
    () => [
      {
        key: "ctdp",
        href: "/ctdp",
        title: mainDictionary.modules.ctdp.title,
        description: mainDictionary.modules.ctdp.description,
        action: mainDictionary.modules.ctdp.action,
        tone: "border-amber-300/30 bg-amber-300/5 text-amber-100",
      },
      {
        key: "rsip",
        href: "/rsip",
        title: mainDictionary.modules.rsip.title,
        description: mainDictionary.modules.rsip.description,
        action: mainDictionary.modules.rsip.action,
        tone: "border-emerald-300/30 bg-emerald-300/5 text-emerald-100",
      },
      {
        key: "settings",
        href: "/settings",
        title: mainDictionary.modules.settings.title,
        description: mainDictionary.modules.settings.description,
        action: mainDictionary.modules.settings.action,
        tone: "border-slate-200/20 bg-white/5 text-slate-200",
      },
    ],
    [mainDictionary.modules],
  );

  return (
    <m.main
      className={cn(
        bodyFont.className,
        "relative min-h-screen min-h-[100dvh] overflow-x-hidden bg-[#0a0d12] text-slate-100",
      )}
      data-testid="main-shell"
      data-reduced-motion={reducedMotion ? "true" : "false"}
      initial="hidden"
      animate={reveal ? "show" : "hidden"}
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(245,158,11,0.18),_transparent_55%)]" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_10%_85%,_rgba(16,185,129,0.12),_transparent_55%)]" />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(120deg,_rgba(255,255,255,0.05)_0%,_transparent_35%,_rgba(0,0,0,0.6)_100%)]" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(transparent_1px,_rgba(255,255,255,0.05)_1px)] [background-size:24px_24px]" />

      <m.div
        variants={pageVariants}
        className="relative z-10 mx-auto flex w-full max-w-6xl flex-col gap-10 px-6 py-10 md:py-16"
      >
        <m.header
          variants={sectionVariants}
          className="flex flex-col gap-6"
          data-testid="main-header"
        >
          <div className="grid gap-4 rounded-3xl border border-white/10 bg-slate-950/70 px-6 py-5 shadow-2xl shadow-black/40 backdrop-blur md:grid-cols-[auto_1fr_auto] md:items-center">
            <div className="flex items-center gap-4">
              <span className="rounded-full border border-amber-300/50 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.32em] text-amber-200">
                FP
              </span>
              <div>
                <p
                  className={cn(
                    displayFont.className,
                    "text-lg uppercase tracking-[0.28em] text-amber-100",
                  )}
                >
                  {mainDictionary.brand}
                </p>
                <p className="text-xs uppercase tracking-[0.2em] text-slate-400">
                  {mainDictionary.brandTagline}
                </p>
              </div>
            </div>

            <nav
              className="flex flex-wrap justify-start gap-3 md:justify-center"
              data-testid="main-nav"
            >
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  data-testid={item.testId}
                  className="rounded-full border border-white/10 bg-white/5 px-4 py-2 text-[11px] font-semibold uppercase tracking-[0.28em] text-slate-300 transition hover:-translate-y-0.5 hover:border-amber-300/50 hover:text-amber-100"
                >
                  {item.label}
                </Link>
              ))}
            </nav>

            <div className="flex flex-col gap-2">
              <span className="text-[11px] uppercase tracking-[0.28em] text-slate-400">
                {mainDictionary.languageLabel}
              </span>
              <select
                className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-sm text-slate-100 shadow-sm outline-none transition focus-visible:border-amber-300/60 focus-visible:ring-2 focus-visible:ring-amber-300/40"
                data-testid="main-locale-select"
                value={locale}
                onChange={(event) => {
                  const nextLocale = event.target.value;
                  if (locales.includes(nextLocale as typeof locale)) {
                    setLocale(nextLocale as typeof locale);
                  }
                }}
              >
                {locales.map((option) => (
                  <option key={option} value={option}>
                    {localeLabels[option]}
                  </option>
                ))}
              </select>
              <span className="text-xs text-slate-500">
                {mainDictionary.languageHint}
              </span>
            </div>
          </div>
        </m.header>

        <m.section
          variants={containerVariants}
          className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]"
        >
          <m.div variants={cardVariants} className="grid gap-6">
            <div className="flex flex-wrap items-center gap-3">
              <span className="rounded-full border border-amber-300/40 bg-amber-300/10 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.32em] text-amber-200">
                {mainDictionary.heroEyebrow}
              </span>
            </div>
            <h1
              className={cn(
                displayFont.className,
                "text-4xl font-semibold uppercase tracking-[0.18em] text-slate-100 md:text-5xl",
              )}
              data-testid="main-hero-title"
            >
              {mainDictionary.heroTitle}
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-slate-300 md:text-base">
              {mainDictionary.heroSubtitle}
            </p>
            <p className="max-w-xl text-xs uppercase tracking-[0.2em] text-slate-500">
              {mainDictionary.heroDescription}
            </p>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/ctdp"
                data-testid="main-cta-ctdp"
                className="rounded-xl border border-amber-300/60 bg-amber-300/20 px-5 py-3 text-xs font-semibold uppercase tracking-[0.28em] text-amber-100 transition hover:-translate-y-0.5 hover:bg-amber-300/30"
              >
                {mainDictionary.heroPrimaryAction}
              </Link>
              <Link
                href="/rsip"
                data-testid="main-cta-rsip"
                className="rounded-xl border border-emerald-300/60 bg-emerald-300/10 px-5 py-3 text-xs font-semibold uppercase tracking-[0.28em] text-emerald-100 transition hover:-translate-y-0.5 hover:bg-emerald-300/20"
              >
                {mainDictionary.heroSecondaryAction}
              </Link>
            </div>
          </m.div>

          <m.div
            variants={cardVariants}
            className="rounded-3xl border border-white/10 bg-slate-950/70 p-6 shadow-2xl shadow-black/40 backdrop-blur"
          >
            <div className="flex items-center justify-between">
              <h2
                className={cn(
                  displayFont.className,
                  "text-lg uppercase tracking-[0.24em] text-amber-100",
                )}
              >
                {mainDictionary.missionTitle}
              </h2>
              <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[10px] uppercase tracking-[0.3em] text-slate-300">
                FP-01
              </span>
            </div>
            <p className="mt-3 text-xs uppercase tracking-[0.24em] text-slate-400">
              {mainDictionary.missionNote}
            </p>
            <m.ul
              variants={listVariants}
              className="mt-6 grid gap-3 text-sm text-slate-200"
            >
              {missionPoints.map((item) => (
                <m.li
                  key={item}
                  variants={listItemVariants}
                  className="rounded-2xl border border-white/10 bg-black/40 px-4 py-3"
                >
                  {item}
                </m.li>
              ))}
            </m.ul>
          </m.div>
        </m.section>

        <m.section variants={containerVariants} className="grid gap-6">
          <div>
            <h2
              className={cn(
                displayFont.className,
                "text-2xl uppercase tracking-[0.2em] text-slate-100",
              )}
            >
              {mainDictionary.modulesTitle}
            </h2>
            <p className="mt-2 text-sm text-slate-400">
              {mainDictionary.modulesSubtitle}
            </p>
          </div>
          <div className="grid gap-6 md:grid-cols-3">
            {moduleCards.map((card) => (
              <m.div
                key={card.key}
                variants={cardVariants}
                className="flex h-full flex-col justify-between rounded-3xl border border-white/10 bg-slate-950/60 p-5 shadow-xl shadow-black/30 backdrop-blur"
                data-testid={`main-module-${card.key}`}
              >
                <div className="grid gap-3">
                  <p className="text-xs uppercase tracking-[0.3em] text-slate-400">
                    {card.key}
                  </p>
                  <h3
                    className={cn(
                      displayFont.className,
                      "text-lg uppercase tracking-[0.2em] text-slate-100",
                    )}
                  >
                    {card.title}
                  </h3>
                  <p className="text-sm text-slate-400">{card.description}</p>
                </div>
                <Link
                  href={card.href}
                  className={cn(
                    "mt-6 rounded-xl border px-4 py-2 text-xs font-semibold uppercase tracking-[0.28em] transition hover:-translate-y-0.5",
                    card.tone,
                  )}
                >
                  {card.action}
                </Link>
              </m.div>
            ))}
          </div>
        </m.section>

        <m.footer
          variants={sectionVariants}
          className="rounded-3xl border border-white/10 bg-slate-950/60 px-6 py-4 text-xs uppercase tracking-[0.3em] text-slate-400"
        >
          {mainDictionary.footerNote}
        </m.footer>
      </m.div>
    </m.main>
  );
}
