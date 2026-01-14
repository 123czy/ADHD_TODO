/**
 * @file page.tsx
 * @input I18n hooks, backup helpers, motion primitives, Next.js fonts, shared button component
 * @output CTDP-aligned settings console with locale switching, backups, and animated layout
 * @pos App / Nextjs Route
 * @invariant Backup import only occurs after schema validation
 */
"use client";

import { Cormorant_Garamond, IBM_Plex_Mono } from "next/font/google";
import { useEffect, useState } from "react";

import { Button } from "@acme/web/button";
import { cn, exportBackup, importBackup, useI18n } from "@acme/web";

import {
  cardVariants,
  containerVariants,
  m,
  pageVariants,
  sectionVariants,
  useReducedMotion,
} from "~/app/_motion";

type BackupStatus = "idle" | "exported" | "imported" | "error";

const displayFont = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const bodyFont = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["300", "400", "500"],
});

export default function SettingsPage() {
  const reducedMotion = useReducedMotion();
  const [reveal, setReveal] = useState(false);
  const { locale, locales, localeLabels, setLocale, dictionary } = useI18n();
  const settingsDictionary = dictionary.settings;
  const mainDictionary = dictionary.main;
  const [exportPayload, setExportPayload] = useState("");
  const [importPayload, setImportPayload] = useState("");
  const [status, setStatus] = useState<BackupStatus>("idle");

  useEffect(() => {
    setReveal(true);
  }, []);

  const statusMessage = (() => {
    if (status === "exported") {
      return settingsDictionary.exportReady;
    }
    if (status === "imported") {
      return settingsDictionary.importReady;
    }
    if (status === "error") {
      return settingsDictionary.importError;
    }
    return settingsDictionary.statusIdle;
  })();

  const statusTone = (() => {
    if (status === "exported") {
      return "border-amber-300/50 bg-amber-300/10 text-amber-100 shadow-[0_0_18px_rgba(251,191,36,0.2)]";
    }
    if (status === "imported") {
      return "border-emerald-300/40 bg-emerald-300/10 text-emerald-100 shadow-[0_0_18px_rgba(16,185,129,0.2)]";
    }
    if (status === "error") {
      return "border-rose-300/40 bg-rose-300/10 text-rose-100 shadow-[0_0_18px_rgba(251,113,133,0.2)]";
    }
    return "border-white/10 bg-white/5 text-slate-300";
  })();

  return (
    <m.main
      className={cn(
        bodyFont.className,
        "relative min-h-screen min-h-[100dvh] overflow-x-hidden bg-[#0a0d12] text-slate-100",
      )}
      data-testid="settings-shell"
      data-reduced-motion={reducedMotion ? "true" : "false"}
      initial="hidden"
      animate={reveal ? "show" : "hidden"}
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(245,158,11,0.18),_transparent_55%)]" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_15%_85%,_rgba(16,185,129,0.12),_transparent_60%)]" />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(120deg,_rgba(255,255,255,0.05)_0%,_transparent_35%,_rgba(0,0,0,0.7)_100%)]" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(transparent_1px,_rgba(255,255,255,0.05)_1px)] [background-size:24px_24px]" />

      <m.div
        variants={pageVariants}
        className="relative z-10 mx-auto flex w-full max-w-6xl flex-col gap-10 px-6 py-12 md:py-16"
      >
        <m.header variants={sectionVariants} className="flex flex-col gap-6">
          <div className="rounded-3xl border border-white/10 bg-slate-950/70 px-6 py-6 shadow-2xl shadow-black/40 backdrop-blur">
            <div className="flex flex-wrap items-center gap-4">
              <span className="rounded-full border border-amber-300/50 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.32em] text-amber-200">
                FP-SET
              </span>
              <div className="flex flex-col">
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
              <span className="ml-auto rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[10px] uppercase tracking-[0.3em] text-slate-300">
                FP-SET-01
              </span>
            </div>
            <div className="mt-4 grid gap-3">
              <h1
                className={cn(
                  displayFont.className,
                  "text-3xl font-semibold uppercase tracking-[0.22em] text-slate-100 md:text-4xl",
                )}
                data-testid="settings-title"
              >
                {settingsDictionary.title}
              </h1>
              <p className="max-w-2xl text-sm text-slate-400 md:text-base">
                {settingsDictionary.subtitle}
              </p>
            </div>
          </div>
        </m.header>

        <m.section
          variants={containerVariants}
          className="grid gap-6 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]"
        >
          <m.div
            variants={cardVariants}
            className="rounded-3xl border border-white/10 bg-slate-950/70 p-6 shadow-2xl shadow-black/40 backdrop-blur"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex flex-col gap-2">
                <span className="text-xs font-semibold uppercase tracking-[0.32em] text-slate-400">
                  {settingsDictionary.languageLabel}
                </span>
                <h2
                  className={cn(
                    displayFont.className,
                    "text-lg uppercase tracking-[0.24em] text-amber-100",
                  )}
                >
                  {settingsDictionary.languageLabel}
                </h2>
                <p className="text-xs text-slate-400">
                  {settingsDictionary.languageHint}
                </p>
              </div>
              <span className="rounded-full border border-amber-300/40 bg-amber-300/10 px-3 py-1 text-[10px] uppercase tracking-[0.3em] text-amber-200">
                LANG
              </span>
            </div>
            <div className="mt-5 grid gap-3">
              <label className="text-xs font-medium uppercase tracking-[0.24em] text-slate-400">
                {settingsDictionary.languageLabel}
              </label>
              <select
                className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-sm text-slate-100 shadow-sm outline-none transition focus-visible:border-amber-300/60 focus-visible:ring-2 focus-visible:ring-amber-300/40"
                data-testid="locale-select"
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
            </div>
          </m.div>

          <m.div
            variants={cardVariants}
            className="rounded-3xl border border-white/10 bg-slate-950/70 p-6 shadow-2xl shadow-black/40 backdrop-blur"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex flex-col gap-2">
                <h2
                  className={cn(
                    displayFont.className,
                    "text-lg uppercase tracking-[0.24em] text-amber-100",
                  )}
                  data-testid="backup-title"
                >
                  {settingsDictionary.backupTitle}
                </h2>
                <p className="text-xs text-slate-400">
                  {settingsDictionary.backupHint}
                </p>
              </div>
              <span className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[10px] uppercase tracking-[0.3em] text-slate-300">
                DATA
              </span>
            </div>

            <div className="mt-6 grid gap-6">
              <div className="grid gap-3">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-xs font-medium uppercase tracking-[0.24em] text-slate-400">
                    {settingsDictionary.exportOutputLabel}
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    data-testid="backup-export"
                    className="rounded-full border-amber-300/60 bg-amber-300/15 text-xs font-semibold uppercase tracking-[0.24em] text-amber-100 shadow-[0_0_20px_rgba(251,191,36,0.2)] transition hover:-translate-y-0.5 hover:bg-amber-300/25"
                    onClick={() => {
                      const payload = exportBackup();
                      setExportPayload(payload);
                      setStatus("exported");
                    }}
                  >
                    {settingsDictionary.exportLabel}
                  </Button>
                </div>
                <textarea
                  className="min-h-[150px] w-full resize-none rounded-2xl border border-white/10 bg-black/40 px-3 py-2 text-xs font-mono leading-relaxed text-slate-200 shadow-inner"
                  data-testid="backup-export-output"
                  readOnly
                  placeholder={settingsDictionary.exportPlaceholder}
                  value={exportPayload}
                />
              </div>

              <div className="grid gap-3">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-xs font-medium uppercase tracking-[0.24em] text-slate-400">
                    {settingsDictionary.importInputLabel}
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    data-testid="backup-import"
                    className="rounded-full border-emerald-300/60 bg-emerald-300/10 text-xs font-semibold uppercase tracking-[0.24em] text-emerald-100 shadow-[0_0_20px_rgba(16,185,129,0.2)] transition hover:-translate-y-0.5 hover:bg-emerald-300/20"
                    onClick={() => {
                      const result = importBackup(importPayload);
                      setStatus(result.success ? "imported" : "error");
                    }}
                  >
                    {settingsDictionary.importLabel}
                  </Button>
                </div>
                <textarea
                  className="min-h-[150px] w-full resize-none rounded-2xl border border-white/10 bg-black/40 px-3 py-2 text-xs font-mono leading-relaxed text-slate-200 shadow-inner"
                  data-testid="backup-import-input"
                  placeholder={settingsDictionary.importPlaceholder}
                  value={importPayload}
                  onChange={(event) => setImportPayload(event.target.value)}
                />
              </div>
            </div>

            <p
              className={cn(
                "mt-5 inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium",
                statusTone,
              )}
              data-testid="backup-status"
            >
              {statusMessage}
            </p>
          </m.div>
        </m.section>
      </m.div>
    </m.main>
  );
}
