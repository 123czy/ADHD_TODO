/**
 * @file page.tsx
 * @input FocusChain/UserConfig models, storage adapter, Focus Protocol logger, Next.js font loader
 * @output CTDP ritual terminal page with buffer timeout handling
 * @pos App / Nextjs Route
 * @invariant Storage access occurs after hydration; focus chain stays valid
 */
"use client";

import { Cormorant_Garamond, IBM_Plex_Mono } from "next/font/google";
import { useEffect, useMemo, useRef, useState } from "react";

import {
  cn,
  getFocusChain,
  getUserConfig,
  setFocusChain as persistFocusChain,
  setUserConfig as persistUserConfig,
} from "@acme/web";
import {
  FocusChain,
  UserConfig,
  createFocusChain,
  createUserConfig,
} from "@acme/validators";
import { createFocusProtocolLogger } from "@acme/logging";

type CtdpPhase = "RITUAL" | "BUFFER" | "FOCUS" | "COURT";

const BUFFER_MINUTES = 15;
const FOCUS_PLANNED_MINUTES = 50;
const SHAME_PREFIX = "shame:";
const AMEND_PREFIX = "amendment:";

const PHASES: Array<{
  key: CtdpPhase;
  label: string;
  detail: string;
}> = [
  { key: "RITUAL", label: "Ritual", detail: "Seat + signal" },
  { key: "BUFFER", label: "Buffer", detail: "15 minute shield" },
  { key: "FOCUS", label: "Focus", detail: "Single task" },
  { key: "COURT", label: "Court", detail: "Verdict" },
];

const displayFont = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
});

const bodyFont = IBM_Plex_Mono({
  subsets: ["latin"],
  weight: ["300", "400", "500"],
});

const createEventId = (prefix: string): string => {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}`;
};

const formatSeconds = (value: number): string => {
  const minutes = Math.floor(value / 60);
  const seconds = value % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
};

const splitExceptions = (
  items: string[],
): { shame: string[]; amendments: string[] } => {
  const shame: string[] = [];
  const amendments: string[] = [];

  items.forEach((item) => {
    if (item.startsWith(SHAME_PREFIX)) {
      const trimmed = item.slice(SHAME_PREFIX.length).trim();
      if (trimmed) {
        shame.push(trimmed);
      }
      return;
    }
    if (item.startsWith(AMEND_PREFIX)) {
      const trimmed = item.slice(AMEND_PREFIX.length).trim();
      if (trimmed) {
        amendments.push(trimmed);
      }
      return;
    }
    const trimmed = item.trim();
    if (trimmed) {
      amendments.push(trimmed);
    }
  });

  return { shame, amendments };
};

export default function CtdpPage() {
  const [hydrated, setHydrated] = useState(false);
  const [reveal, setReveal] = useState(false);
  const [phase, setPhase] = useState<CtdpPhase>("RITUAL");
  const [focusChain, setFocusChainState] = useState<FocusChain>(() =>
    createFocusChain(),
  );
  const [userConfig, setUserConfigState] = useState<UserConfig>(() =>
    createUserConfig(),
  );
  const [ritualSeatChecked, setRitualSeatChecked] = useState(false);
  const [ritualSignalChecked, setRitualSignalChecked] = useState(false);
  const [bufferStarted, setBufferStarted] = useState(false);
  const [bufferRemaining, setBufferRemaining] = useState(BUFFER_MINUTES * 60);
  const [bufferStartAt, setBufferStartAt] = useState<Date | null>(null);
  const [focusStartAt, setFocusStartAt] = useState<Date | null>(null);
  const [successNote, setSuccessNote] = useState("");
  const [failureReason, setFailureReason] = useState("");
  const [amendmentText, setAmendmentText] = useState("");
  const idsRef = useRef({
    ritualId: "",
    bufferId: "",
    focusId: "",
    caseId: "",
    sessionId: "",
  });
  const bufferTimeoutHandledRef = useRef(false);

  const logger = useMemo(
    () => createFocusProtocolLogger({ name: "ctdp-terminal" }),
    [],
  );

  useEffect(() => {
    const storedFocus = getFocusChain();
    const storedConfig = getUserConfig();
    setFocusChainState(storedFocus);
    setUserConfigState(storedConfig);
    setHydrated(true);
    setReveal(true);
  }, []);

  useEffect(() => {
    if (phase !== "BUFFER" || !bufferStarted || bufferRemaining <= 0) {
      return;
    }
    const interval = setInterval(() => {
      setBufferRemaining((prev) => Math.max(prev - 1, 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [bufferRemaining, bufferStarted, phase]);

  useEffect(() => {
    if (phase !== "BUFFER" || !bufferStarted || bufferRemaining > 0) {
      return;
    }
    if (bufferTimeoutHandledRef.current) {
      return;
    }
    bufferTimeoutHandledRef.current = true;
    const reason = "Buffer timeout";
    const bufferId = idsRef.current.bufferId || createEventId("buffer");
    const caseId = idsRef.current.caseId || createEventId("case");
    idsRef.current = { ...idsRef.current, bufferId, caseId };
    const durationMinutes = bufferStartAt
      ? Math.max(
          1,
          Math.round((Date.now() - bufferStartAt.getTime()) / 60000),
        )
      : BUFFER_MINUTES;
    const entryId = createEventId("shame");
    const timestamp = new Date().toISOString();
    const shameEntry = `${SHAME_PREFIX}${timestamp} - ${reason}`;
    persistChain(
      createFocusChain({
        ...focusChain,
        current_streak: 0,
        status: "IDLE",
        exceptions: [...focusChain.exceptions, shameEntry],
      }),
    );
    logger.ctdpBufferEnded({
      ...basePayload(),
      bufferId,
      durationMinutes,
      reason: "timeout",
    });
    logger.ctdpCourtJudgementFailure({
      ...basePayload(),
      caseId,
      failureReason: reason,
      penaltyPoints: focusChain.current_streak,
    });
    logger.ctdpShamePillarAdded({
      ...basePayload(),
      entryId,
      caseId,
      reason,
    });
    resetCycle();
  }, [
    bufferRemaining,
    bufferStarted,
    bufferStartAt,
    focusChain,
    logger,
    phase,
  ]);

  const { shame, amendments } = useMemo(
    () => splitExceptions(focusChain.exceptions),
    [focusChain.exceptions],
  );
  const phaseIndex = PHASES.findIndex((item) => item.key === phase);
  const ritualReady = ritualSeatChecked && ritualSignalChecked;
  const focusReady = bufferStarted && bufferRemaining > 0;
  const hasShame = shame.length > 0;
  const hasAmendments = amendments.length > 0;

  const basePayload = (): {
    actorAddress: string;
    occurredAt: string;
    source: "web";
  } => ({
    actorAddress: "local",
    occurredAt: new Date().toISOString(),
    source: "web",
  });

  const persistChain = (next: FocusChain): void => {
    const normalized = persistFocusChain(next);
    setFocusChainState(normalized);
  };

  const persistConfig = (next: UserConfig): void => {
    const normalized = persistUserConfig(next);
    setUserConfigState(normalized);
  };

  const resetCycle = (): void => {
    setPhase("RITUAL");
    setRitualSeatChecked(false);
    setRitualSignalChecked(false);
    setBufferStarted(false);
    setBufferRemaining(BUFFER_MINUTES * 60);
    setBufferStartAt(null);
    setFocusStartAt(null);
    setSuccessNote("");
    setFailureReason("");
    setAmendmentText("");
    idsRef.current = {
      ritualId: "",
      bufferId: "",
      focusId: "",
      caseId: "",
      sessionId: "",
    };
    bufferTimeoutHandledRef.current = false;
  };

  const handleRitualConfirm = (): void => {
    if (!ritualReady) {
      return;
    }
    const ritualId = createEventId("ritual");
    const sessionId = createEventId("session");
    idsRef.current = {
      ritualId,
      bufferId: "",
      focusId: "",
      caseId: "",
      sessionId,
    };
    logger.ctdpRitualConfirmed({
      ...basePayload(),
      ritualId,
      sessionId,
    });
    setPhase("BUFFER");
    setBufferStarted(false);
    setBufferRemaining(BUFFER_MINUTES * 60);
    setBufferStartAt(null);
    setFocusStartAt(null);
  };

  const handleStartBuffer = (): void => {
    const bufferId = createEventId("buffer");
    idsRef.current = { ...idsRef.current, bufferId };
    bufferTimeoutHandledRef.current = false;
    setBufferStarted(true);
    setBufferRemaining(BUFFER_MINUTES * 60);
    setBufferStartAt(new Date());
    persistChain(createFocusChain({ ...focusChain, status: "BUFFERING" }));
    logger.ctdpBufferStarted({
      ...basePayload(),
      bufferId,
      windowMinutes: BUFFER_MINUTES,
    });
  };

  const handleStartFocus = (): void => {
    if (!bufferStarted || bufferRemaining <= 0) {
      return;
    }
    const bufferId = idsRef.current.bufferId || createEventId("buffer");
    const focusId = createEventId("focus");
    const durationMinutes = bufferStartAt
      ? Math.max(
          1,
          Math.round((Date.now() - bufferStartAt.getTime()) / 60000),
        )
      : undefined;
    idsRef.current = { ...idsRef.current, bufferId, focusId };
    logger.ctdpBufferEnded({
      ...basePayload(),
      bufferId,
      durationMinutes,
      reason: bufferRemaining <= 0 ? "completed" : "cancelled",
    });
    logger.ctdpFocusStarted({
      ...basePayload(),
      focusSessionId: focusId,
      plannedMinutes: FOCUS_PLANNED_MINUTES,
      bufferId,
    });
    persistChain(createFocusChain({ ...focusChain, status: "FOCUSING" }));
    setPhase("FOCUS");
    setFocusStartAt(new Date());
    setBufferStarted(false);
  };

  const handleOpenCourt = (): void => {
    const caseId = createEventId("case");
    idsRef.current = { ...idsRef.current, caseId };
    setPhase("COURT");
  };

  const handleSuccess = (): void => {
    const caseId = idsRef.current.caseId || createEventId("case");
    const nextCurrent = focusChain.current_streak + 1;
    persistChain(
      createFocusChain({
        ...focusChain,
        current_streak: nextCurrent,
        max_streak: Math.max(focusChain.max_streak, nextCurrent),
        status: "IDLE",
      }),
    );
    logger.ctdpCourtJudgementSuccess({
      ...basePayload(),
      caseId,
      rewardPoints: nextCurrent,
      notes: successNote.trim() || undefined,
    });
    resetCycle();
  };

  const handleFailure = (): void => {
    const caseId = idsRef.current.caseId || createEventId("case");
    const reason = failureReason.trim() || "Focus breach";
    const entryId = createEventId("shame");
    const timestamp = new Date().toISOString();
    const shameEntry = `${SHAME_PREFIX}${timestamp} - ${reason}`;
    persistChain(
      createFocusChain({
        ...focusChain,
        current_streak: 0,
        status: "IDLE",
        exceptions: [...focusChain.exceptions, shameEntry],
      }),
    );
    logger.ctdpCourtJudgementFailure({
      ...basePayload(),
      caseId,
      failureReason: reason,
      penaltyPoints: focusChain.current_streak,
    });
    logger.ctdpShamePillarAdded({
      ...basePayload(),
      entryId,
      caseId,
      reason,
    });
    resetCycle();
  };

  const handleAmendment = (): void => {
    const trimmed = amendmentText.trim();
    if (!trimmed) {
      return;
    }
    const caseId = idsRef.current.caseId || createEventId("case");
    const amendmentId = createEventId("amendment");
    persistChain(
      createFocusChain({
        ...focusChain,
        status: "IDLE",
        exceptions: [...focusChain.exceptions, `${AMEND_PREFIX}${trimmed}`],
      }),
    );
    logger.ctdpCourtJudgementAmendment({
      ...basePayload(),
      caseId,
      amendmentId,
      amendmentReason: trimmed,
    });
    resetCycle();
  };

  return (
    <main
      className={cn(
        bodyFont.className,
        "relative min-h-screen overflow-hidden bg-[#0b0d12] text-slate-100",
      )}
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(245,158,11,0.18),_transparent_55%)]" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_15%_75%,_rgba(56,189,248,0.12),_transparent_45%)]" />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(120deg,_rgba(255,255,255,0.05)_0%,_transparent_35%,_rgba(0,0,0,0.55)_100%)]" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(transparent_1px,_rgba(255,255,255,0.04)_1px)] [background-size:24px_24px]" />

      <div className="relative z-10 mx-auto flex w-full max-w-6xl flex-col gap-10 px-6 py-12 md:py-16">
        <header
          className={cn(
            "flex flex-col gap-4 transition-all duration-700",
            reveal ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0",
          )}
        >
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-full border border-amber-300/50 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.32em] text-amber-200">
              CTDP
            </span>
            <span className="text-xs uppercase tracking-[0.4em] text-slate-300">
              Tactical Focus Terminal
            </span>
            <span className="ml-auto text-[11px] uppercase tracking-[0.2em] text-slate-500">
              {hydrated ? "Local sync active" : "Syncing local memory"}
            </span>
          </div>
          <h1
            className={cn(
              displayFont.className,
              "text-3xl font-semibold uppercase tracking-[0.2em] text-slate-100 md:text-5xl",
            )}
          >
            Focus Chain Discipline Protocol
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-slate-300 md:text-base">
            This terminal stages ritual, buffer, focus, and court in a single
            pipeline. Lock the seat, protect the buffer, execute the focus, and
            record the verdict.
          </p>
        </header>

        <section className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr]">
          <div className="rounded-3xl border border-white/10 bg-slate-950/70 p-6 shadow-2xl shadow-black/40 backdrop-blur">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2
                  className={cn(
                    displayFont.className,
                    "text-lg font-semibold text-amber-100",
                  )}
                >
                  Phase Deck
                </h2>
                <p className="text-xs text-slate-400">
                  Current status: {focusChain.status}
                </p>
              </div>
              <div className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[10px] uppercase tracking-[0.28em] text-slate-300">
                {phase}
              </div>
            </div>

            <div className="mt-6 grid gap-3 md:grid-cols-4">
              {PHASES.map((item, index) => {
                const isActive = index === phaseIndex;
                const isPassed = index < phaseIndex;
                return (
                  <div
                    key={item.key}
                    className={cn(
                      "rounded-xl border px-4 py-3 text-xs uppercase tracking-[0.2em]",
                      isActive
                        ? "border-amber-300/60 bg-amber-300/10 text-amber-100"
                        : isPassed
                          ? "border-emerald-300/40 bg-emerald-300/10 text-emerald-100"
                          : "border-white/10 bg-white/5 text-slate-400",
                    )}
                  >
                    <div>{item.label}</div>
                    <div className="mt-2 text-[11px] tracking-[0.1em] text-slate-400">
                      {item.detail}
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-6 rounded-2xl border border-white/10 bg-slate-900/60 p-6">
              {phase === "RITUAL" && (
                <div className="grid gap-6">
                  <div className="grid gap-4 md:grid-cols-2">
                    <div className="rounded-xl border border-white/10 bg-black/40 p-4">
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-400">
                        Sacred seat
                      </p>
                      <input
                        value={userConfig.sacred_seat_text}
                        onChange={(event) => {
                          const next = createUserConfig({
                            ...userConfig,
                            sacred_seat_text: event.target.value,
                          });
                          persistConfig(next);
                        }}
                        placeholder="Example: north desk, lamp lit"
                        className="mt-3 w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-slate-100 outline-none ring-amber-300/40 transition focus:border-amber-300/60 focus:ring-2"
                      />
                      <label className="mt-3 flex items-center gap-2 text-sm text-slate-200">
                        <input
                          type="checkbox"
                          data-testid="ritual-seat-checkbox"
                          checked={ritualSeatChecked}
                          onChange={(event) =>
                            setRitualSeatChecked(event.target.checked)
                          }
                          className="h-4 w-4 rounded border-white/20 bg-transparent text-amber-300"
                        />
                        Seat claimed
                      </label>
                    </div>
                    <div className="rounded-xl border border-white/10 bg-black/40 p-4">
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-400">
                        Signal
                      </p>
                      <input
                        value={userConfig.signal_text}
                        onChange={(event) => {
                          const next = createUserConfig({
                            ...userConfig,
                            signal_text: event.target.value,
                          });
                          persistConfig(next);
                        }}
                        placeholder="Example: headphones on, timer armed"
                        className="mt-3 w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-slate-100 outline-none ring-amber-300/40 transition focus:border-amber-300/60 focus:ring-2"
                      />
                      <label className="mt-3 flex items-center gap-2 text-sm text-slate-200">
                        <input
                          type="checkbox"
                          data-testid="ritual-signal-checkbox"
                          checked={ritualSignalChecked}
                          onChange={(event) =>
                            setRitualSignalChecked(event.target.checked)
                          }
                          className="h-4 w-4 rounded border-white/20 bg-transparent text-amber-300"
                        />
                        Signal confirmed
                      </label>
                    </div>
                  </div>
                  <button
                    type="button"
                    data-testid="ritual-confirm"
                    onClick={handleRitualConfirm}
                    disabled={!ritualReady}
                    className={cn(
                      "w-full rounded-xl px-4 py-3 text-sm font-semibold uppercase tracking-[0.25em] transition",
                      ritualReady
                        ? "bg-amber-300 text-slate-900 shadow-lg shadow-amber-300/30 hover:-translate-y-0.5 hover:bg-amber-200"
                        : "cursor-not-allowed bg-slate-700/50 text-slate-400",
                    )}
                  >
                    Confirm ritual
                  </button>
                </div>
              )}

              {phase === "BUFFER" && (
                <div className="grid gap-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-400">
                        Buffer window
                      </p>
                      <p className="text-sm text-slate-200">
                        Protect the next 15 minutes.
                      </p>
                    </div>
                    <div className="rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-3xl font-semibold text-amber-200">
                      {formatSeconds(
                        bufferStarted ? bufferRemaining : BUFFER_MINUTES * 60,
                      )}
                    </div>
                  </div>
                  <div className="grid gap-3 md:grid-cols-2">
                    <button
                      type="button"
                      data-testid="start-buffer"
                      onClick={handleStartBuffer}
                      disabled={bufferStarted}
                      className={cn(
                        "rounded-xl px-4 py-3 text-sm font-semibold uppercase tracking-[0.24em] transition",
                        bufferStarted
                          ? "cursor-not-allowed border border-white/10 bg-white/5 text-slate-500"
                          : "border border-amber-300/60 bg-amber-300/20 text-amber-100 hover:-translate-y-0.5 hover:bg-amber-300/30",
                      )}
                    >
                      Start buffer
                    </button>
                    <button
                      type="button"
                      data-testid="start-focus"
                      onClick={handleStartFocus}
                      disabled={!focusReady}
                      className={cn(
                        "rounded-xl px-4 py-3 text-sm font-semibold uppercase tracking-[0.24em] transition",
                        focusReady
                          ? "bg-emerald-300 text-slate-900 shadow-lg shadow-emerald-300/30 hover:-translate-y-0.5 hover:bg-emerald-200"
                          : "cursor-not-allowed bg-slate-700/50 text-slate-400",
                      )}
                    >
                      Start focus
                    </button>
                  </div>
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-500">
                    Buffer ends when focus begins.
                  </p>
                </div>
              )}

              {phase === "FOCUS" && (
                <div className="grid gap-6">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="text-xs uppercase tracking-[0.2em] text-slate-400">
                        Focus live
                      </p>
                      <p className="text-sm text-slate-200">
                        Planned minutes: {FOCUS_PLANNED_MINUTES}
                      </p>
                    </div>
                    <div className="rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-sm text-slate-200">
                      {focusStartAt
                        ? `Started: ${focusStartAt.toLocaleTimeString()}`
                        : "In motion"}
                    </div>
                  </div>
                  <button
                    type="button"
                    data-testid="open-court"
                    onClick={handleOpenCourt}
                    className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-semibold uppercase tracking-[0.24em] text-slate-200 transition hover:-translate-y-0.5 hover:bg-white/10"
                  >
                    Open court
                  </button>
                </div>
              )}

              {phase === "COURT" && (
                <div className="grid gap-6">
                  <div className="grid gap-4 lg:grid-cols-3">
                    <div className="rounded-xl border border-white/10 bg-black/40 p-4">
                      <p className="text-xs uppercase tracking-[0.2em] text-emerald-200">
                        Success
                      </p>
                      <textarea
                        value={successNote}
                        onChange={(event) => setSuccessNote(event.target.value)}
                        placeholder="Reward notes, proof, highlights"
                        className="mt-3 min-h-[120px] w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-slate-100 outline-none ring-emerald-300/40 transition focus:border-emerald-300/60 focus:ring-2"
                      />
                      <button
                        type="button"
                        data-testid="court-success"
                        onClick={handleSuccess}
                        className="mt-4 w-full rounded-lg bg-emerald-300 px-3 py-2 text-sm font-semibold uppercase tracking-[0.22em] text-slate-900 transition hover:-translate-y-0.5 hover:bg-emerald-200"
                      >
                        Declare success
                      </button>
                    </div>

                    <div className="rounded-xl border border-white/10 bg-black/40 p-4">
                      <p className="text-xs uppercase tracking-[0.2em] text-rose-200">
                        Failure
                      </p>
                      <textarea
                        value={failureReason}
                        onChange={(event) => setFailureReason(event.target.value)}
                        placeholder="Break reason for the record"
                        className="mt-3 min-h-[120px] w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-slate-100 outline-none ring-rose-300/40 transition focus:border-rose-300/60 focus:ring-2"
                      />
                      <button
                        type="button"
                        data-testid="court-fail"
                        onClick={handleFailure}
                        className="mt-4 w-full rounded-lg bg-rose-300 px-3 py-2 text-sm font-semibold uppercase tracking-[0.22em] text-slate-900 transition hover:-translate-y-0.5 hover:bg-rose-200"
                      >
                        Declare failure
                      </button>
                    </div>

                    <div className="rounded-xl border border-white/10 bg-black/40 p-4">
                      <p className="text-xs uppercase tracking-[0.2em] text-amber-200">
                        Amendment
                      </p>
                      <textarea
                        data-testid="court-amendment-input"
                        value={amendmentText}
                        onChange={(event) =>
                          setAmendmentText(event.target.value)
                        }
                        placeholder="Exception or constitutional amendment"
                        className="mt-3 min-h-[120px] w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-slate-100 outline-none ring-amber-300/40 transition focus:border-amber-300/60 focus:ring-2"
                      />
                      <button
                        type="button"
                        data-testid="court-amend"
                        onClick={handleAmendment}
                        disabled={!amendmentText.trim()}
                        className={cn(
                          "mt-4 w-full rounded-lg px-3 py-2 text-sm font-semibold uppercase tracking-[0.22em] transition",
                          amendmentText.trim()
                            ? "bg-amber-300 text-slate-900 hover:-translate-y-0.5 hover:bg-amber-200"
                            : "cursor-not-allowed bg-slate-700/50 text-slate-400",
                        )}
                      >
                        File amendment
                      </button>
                    </div>
                  </div>
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-500">
                    Failure resets streak to zero and adds a shame entry.
                  </p>
                </div>
              )}
            </div>
          </div>

          <aside className="flex flex-col gap-6">
            <div className="rounded-3xl border border-white/10 bg-slate-950/70 p-6 shadow-lg shadow-black/30 backdrop-blur">
              <p
                className={cn(
                  displayFont.className,
                  "text-xs uppercase tracking-[0.24em] text-slate-400",
                )}
              >
                Chain status
              </p>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-white/10 bg-black/40 p-4">
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-500">
                    Current streak
                  </p>
                  <p
                    data-testid="current-streak"
                    className="mt-2 text-3xl font-semibold text-amber-200"
                  >
                    {focusChain.current_streak}
                  </p>
                </div>
                <div className="rounded-xl border border-white/10 bg-black/40 p-4">
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-500">
                    Max streak
                  </p>
                  <p
                    data-testid="max-streak"
                    className="mt-2 text-3xl font-semibold text-emerald-200"
                  >
                    {focusChain.max_streak}
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-3xl border border-white/10 bg-slate-950/70 p-6 shadow-lg shadow-black/30 backdrop-blur">
              <p
                className={cn(
                  displayFont.className,
                  "text-xs uppercase tracking-[0.24em] text-rose-200",
                )}
              >
                Shame pillar
              </p>
              <p className="mt-2 text-xs text-slate-500">
                Failures and amendments recorded for discipline.
              </p>
              <div data-testid="shame-pillar-list">
                {!hasShame && !hasAmendments ? (
                  <p className="mt-4 text-sm text-slate-500">No entries.</p>
                ) : (
                  <div className="mt-4 grid gap-4">
                    {hasAmendments ? (
                      <div>
                        <p className="text-xs uppercase tracking-[0.2em] text-rose-200">
                          Amendments
                        </p>
                        <ul className="mt-3 space-y-3 text-sm text-rose-100">
                          {amendments.map((entry, index) => (
                            <li
                              key={`${entry}-${index}`}
                              data-testid="shame-amendment-entry"
                              className="rounded-lg border border-rose-300/40 bg-rose-300/15 px-3 py-2"
                            >
                              {entry}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : null}
                    {hasShame ? (
                      <div>
                        <p className="text-xs uppercase tracking-[0.2em] text-rose-200">
                          Shame entries
                        </p>
                        <ul className="mt-3 space-y-3 text-sm text-slate-200">
                          {shame.map((entry, index) => (
                            <li
                              key={`${entry}-${index}`}
                              data-testid="shame-entry"
                              className="rounded-lg border border-rose-300/20 bg-rose-300/10 px-3 py-2"
                            >
                              {entry}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : null}
                  </div>
                )}
              </div>
            </div>
          </aside>
        </section>
      </div>
    </main>
  );
}
