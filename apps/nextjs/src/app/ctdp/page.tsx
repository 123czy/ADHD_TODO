/**
 * @file page.tsx
 * @input FocusChain/FocusStats/UserConfig models, i18n hook, storage adapter, CTDP alert helpers, Focus Protocol logger, Next.js font loader, Framer Motion primitives
 * @output CTDP ritual terminal page with locale switching, timing calibration, buffer timeout handling, focus countdown alerts, shatter feedback, browser notices, stats panel, and mobile-safe layout
 * @pos App / Nextjs Route
 * @invariant Storage access occurs after hydration; focus chain stays valid
 */
"use client";

import { Cormorant_Garamond, IBM_Plex_Mono } from "next/font/google";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  cn,
  getFocusChain,
  getFocusStats,
  getUserConfig,
  setFocusChain as persistFocusChain,
  setUserConfig as persistUserConfig,
  useI18n,
} from "@acme/web";
import {
  FocusChain,
  FocusStats,
  UserConfig,
  createFocusChain,
  createFocusStats,
  createUserConfig,
} from "@acme/validators";
import { createFocusProtocolLogger } from "@acme/logging";

import {
  notifyBrowser,
  playAlertTone,
  publishCtdpAlert,
} from "~/app/_components/ctdp-alerts";
import { FocusStatsPanel } from "~/app/_components/focus-stats-panel";
import {
  AnimatePresence,
  cardVariants,
  containerVariants,
  listItemVariants,
  listVariants,
  m,
  pageVariants,
  panelVariants,
  sectionVariants,
  useReducedMotion,
} from "~/app/_motion";

type CtdpPhase = "RITUAL" | "BUFFER" | "FOCUS" | "COURT";

const BUFFER_MIN_MINUTES = 1;
const BUFFER_MAX_MINUTES = 240;
const FOCUS_MIN_MINUTES = 1;
const FOCUS_MAX_MINUTES = 240;
const SHAME_PREFIX = "shame:";
const AMEND_PREFIX = "amendment:";
const SHATTER_DURATION_MS = 900;
const SHATTER_REDUCED_DURATION_MS = 240;

const SHATTER_SHARDS = [
  {
    id: "alpha",
    className: "left-[8%] top-[18%] h-14 w-32",
    rotation: -18,
    x: -90,
    y: -40,
    delay: 0.04,
  },
  {
    id: "bravo",
    className: "left-[62%] top-[12%] h-12 w-24",
    rotation: 14,
    x: 100,
    y: -30,
    delay: 0.08,
  },
  {
    id: "charlie",
    className: "left-[28%] top-[46%] h-10 w-20",
    rotation: -10,
    x: -60,
    y: 40,
    delay: 0.06,
  },
  {
    id: "delta",
    className: "left-[70%] top-[44%] h-16 w-28",
    rotation: 22,
    x: 120,
    y: 55,
    delay: 0.12,
  },
  {
    id: "echo",
    className: "left-[18%] top-[72%] h-12 w-24",
    rotation: -26,
    x: -70,
    y: 90,
    delay: 0.1,
  },
  {
    id: "foxtrot",
    className: "left-[66%] top-[76%] h-10 w-20",
    rotation: 12,
    x: 90,
    y: 80,
    delay: 0.14,
  },
];

const PHASE_ORDER: CtdpPhase[] = ["RITUAL", "BUFFER", "FOCUS", "COURT"];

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

const clampMinutes = (value: number, min: number, max: number): number => {
  if (Number.isNaN(value)) {
    return min;
  }
  return Math.min(Math.max(value, min), max);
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
  const reducedMotion = useReducedMotion();
  const { locale, locales, localeLabels, setLocale, dictionary } = useI18n();
  const ctdpDictionary = dictionary.ctdp;
  const timeLocale = locale === "zh" ? "zh-CN" : "en-US";
  const [phase, setPhase] = useState<CtdpPhase>("RITUAL");
  const [focusChain, setFocusChainState] = useState<FocusChain>(() =>
    createFocusChain(),
  );
  const [focusStats, setFocusStatsState] = useState<FocusStats>(() =>
    createFocusStats(),
  );
  const [userConfig, setUserConfigState] = useState<UserConfig>(() =>
    createUserConfig(),
  );
  const [ritualSeatChecked, setRitualSeatChecked] = useState(false);
  const [ritualSignalChecked, setRitualSignalChecked] = useState(false);
  const [bufferStarted, setBufferStarted] = useState(false);
  const [bufferRemaining, setBufferRemaining] = useState(
    () => createUserConfig().buffer_window_minutes * 60,
  );
  const [bufferStartAt, setBufferStartAt] = useState<Date | null>(null);
  const [focusRemaining, setFocusRemaining] = useState(
    () => createUserConfig().focus_planned_minutes * 60,
  );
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
  const focusTimerHandledRef = useRef(false);
  const shatterTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [shatterActive, setShatterActive] = useState(false);
  const [shatterSequence, setShatterSequence] = useState(0);
  const bufferWindowMinutes = userConfig.buffer_window_minutes;
  const focusPlannedMinutes = userConfig.focus_planned_minutes;
  const bufferWindowSeconds = bufferWindowMinutes * 60;
  const focusWindowSeconds = focusPlannedMinutes * 60;

  const logger = useMemo(
    () => createFocusProtocolLogger({ name: "ctdp-terminal" }),
    [],
  );

  const basePayload = useCallback(
    (): {
      actorAddress: string;
      occurredAt: string;
      source: "web";
    } => ({
      actorAddress: "local",
      occurredAt: new Date().toISOString(),
      source: "web",
    }),
    [],
  );

  const triggerShatter = useCallback(
    (reason: "court" | "buffer_timeout", caseId?: string) => {
      setShatterSequence((prev) => prev + 1);
      setShatterActive(true);
      logger.ctdpShatterTriggered({
        ...basePayload(),
        caseId,
        reason,
        reducedMotion,
      });

      if (!reducedMotion && typeof window !== "undefined") {
        const AudioContextClass =
          window.AudioContext ??
          (window as typeof window & { webkitAudioContext?: typeof AudioContext })
            .webkitAudioContext;
        if (AudioContextClass) {
          try {
            const context = new AudioContextClass();
            const oscillator = context.createOscillator();
            const gainNode = context.createGain();
            const gain = 0.18;
            oscillator.type = "triangle";
            oscillator.frequency.setValueAtTime(320, context.currentTime);
            oscillator.frequency.exponentialRampToValueAtTime(
              90,
              context.currentTime + 0.28,
            );
            gainNode.gain.setValueAtTime(gain, context.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(
              0.0001,
              context.currentTime + 0.3,
            );
            oscillator.connect(gainNode);
            gainNode.connect(context.destination);
            oscillator.start();
            oscillator.stop(context.currentTime + 0.32);
            oscillator.onended = () => {
              void context.close?.();
            };
            logger.ctdpShatterAudioPlayed({
              ...basePayload(),
              caseId,
              gain,
            });
          } catch {
            // Ignore audio failures.
          }
        }
      }

      if (shatterTimeoutRef.current !== null) {
        clearTimeout(shatterTimeoutRef.current);
      }
      const duration = reducedMotion
        ? SHATTER_REDUCED_DURATION_MS
        : SHATTER_DURATION_MS;
      shatterTimeoutRef.current = setTimeout(() => {
        setShatterActive(false);
      }, duration);
    },
    [basePayload, logger, reducedMotion],
  );

  useEffect(() => {
    const storedFocus = getFocusChain();
    const storedStats = getFocusStats();
    const storedConfig = getUserConfig();
    setFocusChainState(storedFocus);
    setFocusStatsState(storedStats);
    setUserConfigState(storedConfig);
    setHydrated(true);
    setReveal(true);
  }, []);

  useEffect(() => {
    if (bufferStarted) {
      return;
    }
    setBufferRemaining(bufferWindowSeconds);
  }, [bufferStarted, bufferWindowSeconds]);

  useEffect(() => {
    if (phase === "FOCUS") {
      return;
    }
    setFocusRemaining(focusWindowSeconds);
  }, [focusWindowSeconds, phase]);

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
    if (phase !== "FOCUS" || focusRemaining <= 0) {
      return;
    }
    const interval = setInterval(() => {
      setFocusRemaining((prev) => Math.max(prev - 1, 0));
    }, 1000);
    return () => clearInterval(interval);
  }, [focusRemaining, phase]);

  useEffect(() => {
    if (phase !== "BUFFER" || !bufferStarted || bufferRemaining > 0) {
      return;
    }
    if (bufferTimeoutHandledRef.current) {
      return;
    }
    bufferTimeoutHandledRef.current = true;
    const reason = ctdpDictionary.bufferTimeoutReason;
    const bufferId = idsRef.current.bufferId || createEventId("buffer");
    const caseId = idsRef.current.caseId || createEventId("case");
    idsRef.current = { ...idsRef.current, bufferId, caseId };
    const durationMinutes = bufferStartAt
      ? Math.max(
          1,
          Math.round((Date.now() - bufferStartAt.getTime()) / 60000),
        )
      : bufferWindowMinutes;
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
    triggerShatter("buffer_timeout", caseId);
    notifyBrowser(
      ctdpDictionary.notifications.bufferTimeoutTitle,
      ctdpDictionary.notifications.bufferTimeoutBody,
    );
    playAlertTone(true);
    publishCtdpAlert({
      type: "buffer_timeout",
      title: ctdpDictionary.notifications.bufferTimeoutTitle,
      body: ctdpDictionary.notifications.bufferTimeoutBody,
    });
    resetCycle();
  }, [
    bufferRemaining,
    bufferStarted,
    bufferStartAt,
    bufferWindowMinutes,
    basePayload,
    ctdpDictionary.bufferTimeoutReason,
    ctdpDictionary.notifications,
    focusChain,
    logger,
    notifyBrowser,
    playAlertTone,
    phase,
    publishCtdpAlert,
    triggerShatter,
  ]);

  useEffect(() => {
    if (phase !== "FOCUS" || focusRemaining > 0) {
      return;
    }
    if (focusTimerHandledRef.current) {
      return;
    }
    focusTimerHandledRef.current = true;
    notifyBrowser(
      ctdpDictionary.notifications.focusTimerCompleteTitle,
      ctdpDictionary.notifications.focusTimerCompleteBody,
    );
    playAlertTone(true);
    publishCtdpAlert({
      type: "focus_timer_complete",
      title: ctdpDictionary.notifications.focusTimerCompleteTitle,
      body: ctdpDictionary.notifications.focusTimerCompleteBody,
    });
  }, [
    ctdpDictionary.notifications,
    focusRemaining,
    notifyBrowser,
    phase,
    playAlertTone,
    publishCtdpAlert,
  ]);

  useEffect(() => {
    return () => {
      if (shatterTimeoutRef.current !== null) {
        clearTimeout(shatterTimeoutRef.current);
      }
    };
  }, []);

  const { shame, amendments } = useMemo(
    () => splitExceptions(focusChain.exceptions),
    [focusChain.exceptions],
  );
  const phases = useMemo(
    () =>
      PHASE_ORDER.map((key) => {
        const detail =
          key === "BUFFER"
            ? ctdpDictionary.buffer.phaseDetail(bufferWindowMinutes)
            : key === "FOCUS"
              ? ctdpDictionary.focus.phaseDetail(focusPlannedMinutes)
              : ctdpDictionary.phases[key].detail;
        return {
          key,
          label: ctdpDictionary.phases[key].label,
          detail,
        };
      }),
    [bufferWindowMinutes, ctdpDictionary, focusPlannedMinutes],
  );
  const phaseIndex = PHASE_ORDER.indexOf(phase);
  const ritualReady = ritualSeatChecked && ritualSignalChecked;
  const focusReady = bufferStarted && bufferRemaining > 0;
  const hasShame = shame.length > 0;
  const hasAmendments = amendments.length > 0;

  const persistChain = (next: FocusChain): void => {
    const normalized = persistFocusChain(next);
    setFocusChainState(normalized);
  };

  const persistConfig = (next: UserConfig): void => {
    const normalized = persistUserConfig(next);
    setUserConfigState(normalized);
  };

  const updateConfigMinutes = (
    field: "buffer_window_minutes" | "focus_planned_minutes",
    rawValue: string,
    min: number,
    max: number,
  ): void => {
    const parsed = Number.parseInt(rawValue, 10);
    if (Number.isNaN(parsed)) {
      return;
    }
    const clamped = clampMinutes(parsed, min, max);
    const next = createUserConfig({
      ...userConfig,
      [field]: clamped,
    });
    persistConfig(next);
  };

  const resetCycle = (): void => {
    setPhase("RITUAL");
    setRitualSeatChecked(false);
    setRitualSignalChecked(false);
    setBufferStarted(false);
    setBufferRemaining(bufferWindowSeconds);
    setBufferStartAt(null);
    setFocusRemaining(focusWindowSeconds);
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
    focusTimerHandledRef.current = false;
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
    setBufferRemaining(bufferWindowSeconds);
    setBufferStartAt(null);
    setFocusRemaining(focusWindowSeconds);
    setFocusStartAt(null);
    focusTimerHandledRef.current = false;
  };

  const handleStartBuffer = (): void => {
    const bufferId = createEventId("buffer");
    idsRef.current = { ...idsRef.current, bufferId };
    bufferTimeoutHandledRef.current = false;
    setBufferStarted(true);
    setBufferRemaining(bufferWindowSeconds);
    setBufferStartAt(new Date());
    persistChain(createFocusChain({ ...focusChain, status: "BUFFERING" }));
    logger.ctdpBufferStarted({
      ...basePayload(),
      bufferId,
      windowMinutes: bufferWindowMinutes,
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
      plannedMinutes: focusPlannedMinutes,
      bufferId,
    });
    persistChain(createFocusChain({ ...focusChain, status: "FOCUSING" }));
    setPhase("FOCUS");
    setFocusRemaining(focusWindowSeconds);
    setFocusStartAt(new Date());
    focusTimerHandledRef.current = false;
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
    const nextMax = Math.max(focusChain.max_streak, nextCurrent);
    persistChain(
      createFocusChain({
        ...focusChain,
        current_streak: nextCurrent,
        max_streak: nextMax,
        status: "IDLE",
      }),
    );
    logger.ctdpCourtJudgementSuccess({
      ...basePayload(),
      caseId,
      rewardPoints: nextCurrent,
      notes: successNote.trim() || undefined,
    });
    if (nextMax !== focusChain.max_streak) {
      logger.ctdpMaxStreakUpdated({
        ...basePayload(),
        currentMax: nextMax,
        previousMax: focusChain.max_streak,
      });
    }
    notifyBrowser(
      ctdpDictionary.notifications.focusCompleteTitle,
      ctdpDictionary.notifications.focusCompleteBody,
    );
    playAlertTone(true);
    publishCtdpAlert({
      type: "focus_complete",
      title: ctdpDictionary.notifications.focusCompleteTitle,
      body: ctdpDictionary.notifications.focusCompleteBody,
    });
    resetCycle();
  };

  const handleFailure = (): void => {
    const caseId = idsRef.current.caseId || createEventId("case");
    const reason = failureReason.trim() || ctdpDictionary.focusBreachReason;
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
    triggerShatter("court", caseId);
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
    <m.main
        className={cn(
          bodyFont.className,
          "relative min-h-screen min-h-[100dvh] overflow-x-hidden bg-[#0b0d12] text-slate-100",
        )}
        initial="hidden"
        animate={reveal ? "show" : "hidden"}
      >
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,_rgba(245,158,11,0.18),_transparent_55%)]" />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_15%_75%,_rgba(56,189,248,0.12),_transparent_45%)]" />
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(120deg,_rgba(255,255,255,0.05)_0%,_transparent_35%,_rgba(0,0,0,0.55)_100%)]" />
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(transparent_1px,_rgba(255,255,255,0.04)_1px)] [background-size:24px_24px]" />

        <AnimatePresence>
          {shatterActive && (
            <m.div
              key={`shatter-${shatterSequence}`}
              data-testid="ctdp-shatter-overlay"
              data-reduced-motion={reducedMotion ? "true" : "false"}
              className="pointer-events-none absolute inset-0 z-20"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{
                duration: reducedMotion ? 0.2 : 0.5,
              }}
            >
              <m.div
                className="absolute inset-0 bg-[radial-gradient(circle_at_center,_rgba(251,191,36,0.35),_transparent_60%)]"
                initial={{ opacity: 0, scale: 0.96 }}
                animate={{
                  opacity: reducedMotion ? 0.35 : 0,
                  scale: reducedMotion ? 1 : 1.06,
                }}
                transition={{
                  duration: reducedMotion ? 0.2 : 0.6,
                }}
              />
              <div className="absolute inset-0">
                {SHATTER_SHARDS.map((shard) => (
                  <m.span
                    key={shard.id}
                    className={cn(
                      "absolute rounded-2xl border border-amber-200/50 bg-amber-200/10 shadow-[0_0_35px_rgba(251,191,36,0.4)]",
                      shard.className,
                    )}
                    initial={{ opacity: 0, scale: 0.4, rotate: 0 }}
                    animate={{
                      opacity: reducedMotion ? 0.45 : 0,
                      scale: reducedMotion ? 1 : 1.3,
                      rotate: shard.rotation,
                      x: reducedMotion ? 0 : shard.x,
                      y: reducedMotion ? 0 : shard.y,
                    }}
                    transition={{
                      duration: reducedMotion ? 0.2 : 0.7,
                      delay: reducedMotion ? 0 : shard.delay,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                  />
                ))}
              </div>
              <m.div
                className="absolute inset-x-0 top-1/2 h-px bg-gradient-to-r from-transparent via-amber-200/70 to-transparent"
                initial={{ scaleX: 0.1, opacity: 0 }}
                animate={{
                  scaleX: reducedMotion ? 0.4 : 1.1,
                  opacity: reducedMotion ? 0.4 : 0,
                }}
                transition={{
                  duration: reducedMotion ? 0.2 : 0.55,
                  ease: [0.22, 1, 0.36, 1],
                }}
              />
            </m.div>
          )}
        </AnimatePresence>

        <m.div
          variants={pageVariants}
          className="relative z-10 mx-auto flex w-full max-w-6xl flex-col gap-10 px-6 py-12 md:py-16"
        >
          <m.header variants={sectionVariants} className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <span className="rounded-full border border-amber-300/50 px-3 py-1 text-[10px] font-semibold uppercase tracking-[0.32em] text-amber-200">
                CTDP
              </span>
              <span className="text-xs uppercase tracking-[0.4em] text-slate-300">
                {ctdpDictionary.tagline}
              </span>
              <span className="ml-auto text-[11px] uppercase tracking-[0.2em] text-slate-500">
                {hydrated ? ctdpDictionary.syncActive : ctdpDictionary.syncing}
              </span>
            </div>
            <h1
              className={cn(
                displayFont.className,
                "text-3xl font-semibold uppercase tracking-[0.2em] text-slate-100 md:text-5xl",
              )}
            >
              {ctdpDictionary.title}
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-slate-300 md:text-base">
              {ctdpDictionary.subtitle}
            </p>
            <div className="grid gap-3 rounded-2xl border border-white/10 bg-slate-950/70 p-4 shadow-lg shadow-black/30 backdrop-blur md:max-w-md">
              <div className="flex flex-col gap-1">
                <span className="text-xs font-semibold uppercase tracking-[0.3em] text-slate-400">
                  {ctdpDictionary.languageLabel}
                </span>
                <span className="text-xs text-slate-400/80">
                  {ctdpDictionary.languageHint}
                </span>
              </div>
              <select
                className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-sm text-slate-100 shadow-sm outline-none transition focus-visible:border-amber-300/60 focus-visible:ring-2 focus-visible:ring-amber-300/40"
                data-testid="ctdp-locale-select"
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
          </m.header>

          <m.section
            variants={containerVariants}
            className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr]"
          >
            <m.div
              variants={cardVariants}
              className="rounded-3xl border border-white/10 bg-slate-950/70 p-6 shadow-2xl shadow-black/40 backdrop-blur"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2
                    className={cn(
                      displayFont.className,
                      "text-lg font-semibold text-amber-100",
                    )}
                  >
                    {ctdpDictionary.phaseDeckTitle}
                  </h2>
                  <p className="text-xs text-slate-400">
                    {ctdpDictionary.currentStatusLabel} {focusChain.status}
                  </p>
                </div>
                <div className="rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[10px] uppercase tracking-[0.28em] text-slate-300">
                  {ctdpDictionary.phases[phase].label}
                </div>
              </div>

              <m.div
                variants={listVariants}
                className="mt-6 grid gap-3 md:grid-cols-4"
              >
                {phases.map((item, index) => {
                  const isActive = index === phaseIndex;
                  const isPassed = index < phaseIndex;
                  return (
                    <m.div
                      variants={listItemVariants}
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
                    </m.div>
                  );
                })}
              </m.div>

              <div className="mt-6 rounded-2xl border border-white/10 bg-slate-900/60 p-6">
                <m.div
                  key={phase}
                  variants={panelVariants}
                  initial="hidden"
                  animate={reveal ? "show" : "hidden"}
                  className="grid gap-6"
                >
                {phase === "RITUAL" && (
                  <>
                    <div className="grid gap-4 md:grid-cols-2">
                      <div className="rounded-xl border border-white/10 bg-black/40 p-4">
                        <p className="text-xs uppercase tracking-[0.2em] text-slate-400">
                          {ctdpDictionary.ritual.seatLabel}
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
                          placeholder={ctdpDictionary.ritual.seatPlaceholder}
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
                          {ctdpDictionary.ritual.seatChecked}
                        </label>
                      </div>
                      <div className="rounded-xl border border-white/10 bg-black/40 p-4">
                        <p className="text-xs uppercase tracking-[0.2em] text-slate-400">
                          {ctdpDictionary.ritual.signalLabel}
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
                          placeholder={ctdpDictionary.ritual.signalPlaceholder}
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
                          {ctdpDictionary.ritual.signalChecked}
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
                      {ctdpDictionary.ritual.confirmButton}
                    </button>
                  </>
                )}

                {phase === "BUFFER" && (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-xs uppercase tracking-[0.2em] text-slate-400">
                          {ctdpDictionary.buffer.title}
                        </p>
                        <p className="text-sm text-slate-200">
                          {ctdpDictionary.buffer.hint(bufferWindowMinutes)}
                        </p>
                      </div>
                      <div className="rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-3xl font-semibold text-amber-200">
                        {formatSeconds(
                          bufferStarted
                            ? bufferRemaining
                            : bufferWindowSeconds,
                        )}
                      </div>
                    </div>
                    <m.div
                      variants={listVariants}
                      className="grid gap-4 md:grid-cols-2"
                    >
                      <m.div
                        variants={listItemVariants}
                        className="rounded-xl border border-white/10 bg-black/40 p-4 shadow-[0_24px_60px_-50px_rgba(251,191,36,0.5)]"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-xs uppercase tracking-[0.24em] text-slate-400">
                              {ctdpDictionary.buffer.windowLabel}
                            </p>
                            <p className="mt-1 text-[11px] text-slate-500">
                              {ctdpDictionary.buffer.windowHint}
                            </p>
                          </div>
                          <m.span
                            key={`buffer-${bufferWindowMinutes}`}
                            initial={{
                              opacity: 0,
                              y: reducedMotion ? 0 : -6,
                            }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                              duration: reducedMotion ? 0 : 0.25,
                            }}
                            className="rounded-full border border-amber-300/40 bg-amber-300/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.28em] text-amber-200"
                          >
                            {bufferWindowMinutes}m
                          </m.span>
                        </div>
                        <input
                          type="range"
                          min={BUFFER_MIN_MINUTES}
                          max={BUFFER_MAX_MINUTES}
                          step={1}
                          value={bufferWindowMinutes}
                          data-testid="buffer-minutes-range"
                          onChange={(event) =>
                            updateConfigMinutes(
                              "buffer_window_minutes",
                              event.target.value,
                              BUFFER_MIN_MINUTES,
                              BUFFER_MAX_MINUTES,
                            )
                          }
                          className="mt-4 h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/10 accent-amber-300"
                        />
                        <div className="mt-3 flex items-center gap-3">
                          <input
                            type="number"
                            min={BUFFER_MIN_MINUTES}
                            max={BUFFER_MAX_MINUTES}
                            step={1}
                            value={bufferWindowMinutes}
                            data-testid="buffer-minutes-input"
                            onChange={(event) =>
                              updateConfigMinutes(
                                "buffer_window_minutes",
                                event.target.value,
                                BUFFER_MIN_MINUTES,
                                BUFFER_MAX_MINUTES,
                              )
                            }
                            onFocus={(event) => event.currentTarget.select()}
                            className="w-24 rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-slate-100 outline-none ring-amber-300/40 transition focus:border-amber-300/60 focus:ring-2"
                          />
                          <span className="text-[10px] uppercase tracking-[0.24em] text-slate-500">
                            min
                          </span>
                        </div>
                      </m.div>

                      <m.div
                        variants={listItemVariants}
                        className="rounded-xl border border-white/10 bg-black/40 p-4 shadow-[0_24px_60px_-50px_rgba(16,185,129,0.5)]"
                      >
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-xs uppercase tracking-[0.24em] text-slate-400">
                              {ctdpDictionary.focus.plannedLabel}
                            </p>
                            <p className="mt-1 text-[11px] text-slate-500">
                              {ctdpDictionary.focus.plannedHint}
                            </p>
                          </div>
                          <m.span
                            key={`focus-${focusPlannedMinutes}`}
                            initial={{
                              opacity: 0,
                              y: reducedMotion ? 0 : -6,
                            }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{
                              duration: reducedMotion ? 0 : 0.25,
                            }}
                            className="rounded-full border border-emerald-300/40 bg-emerald-300/10 px-3 py-1 text-xs font-semibold uppercase tracking-[0.28em] text-emerald-100"
                          >
                            {focusPlannedMinutes}m
                          </m.span>
                        </div>
                        <input
                          type="range"
                          min={FOCUS_MIN_MINUTES}
                          max={FOCUS_MAX_MINUTES}
                          step={1}
                          value={focusPlannedMinutes}
                          data-testid="focus-minutes-range"
                          onChange={(event) =>
                            updateConfigMinutes(
                              "focus_planned_minutes",
                              event.target.value,
                              FOCUS_MIN_MINUTES,
                              FOCUS_MAX_MINUTES,
                            )
                          }
                          className="mt-4 h-1.5 w-full cursor-pointer appearance-none rounded-full bg-white/10 accent-emerald-300"
                        />
                        <div className="mt-3 flex items-center gap-3">
                          <input
                            type="number"
                            min={FOCUS_MIN_MINUTES}
                            max={FOCUS_MAX_MINUTES}
                            step={1}
                            value={focusPlannedMinutes}
                            data-testid="focus-minutes-input"
                            onChange={(event) =>
                              updateConfigMinutes(
                                "focus_planned_minutes",
                                event.target.value,
                                FOCUS_MIN_MINUTES,
                                FOCUS_MAX_MINUTES,
                              )
                            }
                            onFocus={(event) => event.currentTarget.select()}
                            className="w-24 rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-slate-100 outline-none ring-emerald-300/40 transition focus:border-emerald-300/60 focus:ring-2"
                          />
                          <span className="text-[10px] uppercase tracking-[0.24em] text-slate-500">
                            min
                          </span>
                        </div>
                      </m.div>
                    </m.div>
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
                        {ctdpDictionary.buffer.startBuffer}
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
                        {ctdpDictionary.buffer.startFocus}
                      </button>
                    </div>
                    <p className="text-xs uppercase tracking-[0.2em] text-slate-500">
                      {ctdpDictionary.buffer.note}
                    </p>
                  </>
                )}

                {phase === "FOCUS" && (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-xs uppercase tracking-[0.2em] text-slate-400">
                          {ctdpDictionary.focus.title}
                        </p>
                        <p className="text-sm text-slate-200">
                          {ctdpDictionary.focus.plannedMinutes(
                            focusPlannedMinutes,
                          )}
                        </p>
                      </div>
                      <div className="rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-sm text-slate-200">
                        {focusStartAt
                          ? ctdpDictionary.focus.startedAt(
                              focusStartAt.toLocaleTimeString(timeLocale),
                            )
                          : ctdpDictionary.focus.inMotion}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <p className="text-xs uppercase tracking-[0.2em] text-slate-400">
                          {ctdpDictionary.focus.countdownLabel}
                        </p>
                        <p className="text-[11px] uppercase tracking-[0.2em] text-slate-500">
                          {ctdpDictionary.focus.countdownHint}
                        </p>
                      </div>
                      <div
                        data-testid="focus-countdown"
                        className={cn(
                          "rounded-xl border border-white/10 bg-black/40 px-4 py-3 text-3xl font-semibold text-emerald-200",
                          focusRemaining <= 60 && "animate-pulse",
                        )}
                      >
                        {formatSeconds(Math.max(focusRemaining, 0))}
                      </div>
                    </div>
                    {focusRemaining <= 0 && (
                      <div
                        data-testid="focus-countdown-complete"
                        className="rounded-lg border border-emerald-300/40 bg-emerald-300/10 px-3 py-2 text-sm text-emerald-100"
                      >
                        {ctdpDictionary.focus.countdownComplete}
                      </div>
                    )}
                    <button
                      type="button"
                      data-testid="open-court"
                      onClick={handleOpenCourt}
                      className="rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-semibold uppercase tracking-[0.24em] text-slate-200 transition hover:-translate-y-0.5 hover:bg-white/10"
                    >
                      {ctdpDictionary.focus.openCourt}
                    </button>
                  </>
                )}

                {phase === "COURT" && (
                  <>
                    <div className="grid gap-4 lg:grid-cols-3">
                      <div className="rounded-xl border border-white/10 bg-black/40 p-4">
                        <p className="text-xs uppercase tracking-[0.2em] text-emerald-200">
                          {ctdpDictionary.court.successLabel}
                        </p>
                        <textarea
                          value={successNote}
                          onChange={(event) =>
                            setSuccessNote(event.target.value)
                          }
                          placeholder={ctdpDictionary.court.successPlaceholder}
                          className="mt-3 min-h-[120px] w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-slate-100 outline-none ring-emerald-300/40 transition focus:border-emerald-300/60 focus:ring-2"
                        />
                        <button
                          type="button"
                          data-testid="court-success"
                          onClick={handleSuccess}
                          className="mt-4 w-full rounded-lg bg-emerald-300 px-3 py-2 text-sm font-semibold uppercase tracking-[0.22em] text-slate-900 transition hover:-translate-y-0.5 hover:bg-emerald-200"
                        >
                          {ctdpDictionary.court.successButton}
                        </button>
                      </div>

                      <div className="rounded-xl border border-white/10 bg-black/40 p-4">
                        <p className="text-xs uppercase tracking-[0.2em] text-rose-200">
                          {ctdpDictionary.court.failureLabel}
                        </p>
                        <textarea
                          value={failureReason}
                          onChange={(event) =>
                            setFailureReason(event.target.value)
                          }
                          placeholder={ctdpDictionary.court.failurePlaceholder}
                          className="mt-3 min-h-[120px] w-full rounded-lg border border-white/10 bg-black/40 px-3 py-2 text-sm text-slate-100 outline-none ring-rose-300/40 transition focus:border-rose-300/60 focus:ring-2"
                        />
                        <button
                          type="button"
                          data-testid="court-fail"
                          onClick={handleFailure}
                          className="mt-4 w-full rounded-lg bg-rose-300 px-3 py-2 text-sm font-semibold uppercase tracking-[0.22em] text-slate-900 transition hover:-translate-y-0.5 hover:bg-rose-200"
                        >
                          {ctdpDictionary.court.failureButton}
                        </button>
                      </div>

                      <div className="rounded-xl border border-white/10 bg-black/40 p-4">
                        <p className="text-xs uppercase tracking-[0.2em] text-amber-200">
                          {ctdpDictionary.court.amendmentLabel}
                        </p>
                        <textarea
                          data-testid="court-amendment-input"
                          value={amendmentText}
                          onChange={(event) =>
                            setAmendmentText(event.target.value)
                          }
                          placeholder={
                            ctdpDictionary.court.amendmentPlaceholder
                          }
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
                          {ctdpDictionary.court.amendmentButton}
                        </button>
                      </div>
                    </div>
                    <p className="text-xs uppercase tracking-[0.2em] text-slate-500">
                      {ctdpDictionary.court.note}
                    </p>
                  </>
                )}
              </m.div>
            </div>
          </m.div>

          <m.aside variants={containerVariants} className="flex flex-col gap-6">
            <m.div
              variants={cardVariants}
              className="rounded-3xl border border-white/10 bg-slate-950/70 p-6 shadow-lg shadow-black/30 backdrop-blur"
            >
              <p
                className={cn(
                  displayFont.className,
                  "text-xs uppercase tracking-[0.24em] text-slate-400",
                )}
              >
                {ctdpDictionary.chainStatusTitle}
              </p>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-white/10 bg-black/40 p-4">
                  <p className="text-xs uppercase tracking-[0.2em] text-slate-500">
                    {ctdpDictionary.currentStreakLabel}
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
                    {ctdpDictionary.maxStreakLabel}
                  </p>
                  <p
                    data-testid="max-streak"
                    className="mt-2 text-3xl font-semibold text-emerald-200"
                  >
                    {focusChain.max_streak}
                  </p>
                </div>
              </div>
            </m.div>

            <FocusStatsPanel
              tone="amber"
              maxStreak={focusChain.max_streak}
              destroyedTrees={focusStats.destroyed_policy_trees}
            />

            <m.div
              variants={cardVariants}
              className="rounded-3xl border border-white/10 bg-slate-950/70 p-6 shadow-lg shadow-black/30 backdrop-blur"
            >
              <p
                className={cn(
                  displayFont.className,
                  "text-xs uppercase tracking-[0.24em] text-rose-200",
                )}
              >
                {ctdpDictionary.shamePillarTitle}
              </p>
              <p className="mt-2 text-xs text-slate-500">
                {ctdpDictionary.shamePillarHint}
              </p>
              <div data-testid="shame-pillar-list">
                {!hasShame && !hasAmendments ? (
                  <p className="mt-4 text-sm text-slate-500">
                    {ctdpDictionary.shamePillarEmpty}
                  </p>
                ) : (
                  <div className="mt-4 grid gap-4">
                    {hasAmendments ? (
                      <div>
                        <p className="text-xs uppercase tracking-[0.2em] text-rose-200">
                          {ctdpDictionary.amendmentsLabel}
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
                          {ctdpDictionary.shameEntriesLabel}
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
            </m.div>
          </m.aside>
        </m.section>
      </m.div>
    </m.main>
  );
}
