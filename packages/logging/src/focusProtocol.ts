/**
 * @file focusProtocol.ts
 * @input Logger, LoggerFactory, Focus Protocol payloads for rituals and stats
 * @output Focus Protocol logging facade and types
 * @pos Utility / Logging Facade
 * @invariant Event names and payload contracts stay stable for gates.
 */
import type { Logger } from "pino";

import LoggerFactory from "./LoggerFactory";

export const FocusProtocolEvent = {
  CtdpRitualConfirmed: "ctdp.ritual.confirmed",
  CtdpBufferStarted: "ctdp.buffer.started",
  CtdpBufferEnded: "ctdp.buffer.ended",
  CtdpFocusStarted: "ctdp.focus.started",
  CtdpCourtJudgementSuccess: "ctdp.court.judgement.success",
  CtdpCourtJudgementFailure: "ctdp.court.judgement.failure",
  CtdpCourtJudgementAmendment: "ctdp.court.judgement.amendment",
  CtdpShamePillarAdded: "ctdp.shame_pillar.added",
  CtdpShatterTriggered: "ctdp.shatter.triggered",
  CtdpShatterAudioPlayed: "ctdp.shatter.audio_played",
  CtdpMaxStreakUpdated: "ctdp.max_streak.updated",
  RsipNodeAdded: "rsip.node.added",
  RsipNodeDeleted: "rsip.node.deleted",
  RsipNodeCascadeDeleted: "rsip.node.cascade_deleted",
  RsipNodeDestructionTriggered: "rsip.node.destruction.triggered",
  RsipDeleteConfirmOpened: "rsip.delete.confirm.opened",
  RsipDeleteConfirmCancelled: "rsip.delete.confirm.cancelled",
  RsipDeleteConfirmConfirmed: "rsip.delete.confirm.confirmed",
  RsipDestroyedTreesUpdated: "rsip.stats.destroyed_trees.updated",
  RsipDailyLimitTriggered: "rsip.daily_limit.triggered",
} as const;

export type FocusProtocolEventName =
  (typeof FocusProtocolEvent)[keyof typeof FocusProtocolEvent];

export type FocusProtocolLogLevel = "debug" | "info" | "warn" | "error";

export const FocusProtocolEventLevel = {
  [FocusProtocolEvent.CtdpRitualConfirmed]: "info",
  [FocusProtocolEvent.CtdpBufferStarted]: "info",
  [FocusProtocolEvent.CtdpBufferEnded]: "info",
  [FocusProtocolEvent.CtdpFocusStarted]: "info",
  [FocusProtocolEvent.CtdpCourtJudgementSuccess]: "info",
  [FocusProtocolEvent.CtdpCourtJudgementFailure]: "warn",
  [FocusProtocolEvent.CtdpCourtJudgementAmendment]: "warn",
  [FocusProtocolEvent.CtdpShamePillarAdded]: "warn",
  [FocusProtocolEvent.CtdpShatterTriggered]: "warn",
  [FocusProtocolEvent.CtdpShatterAudioPlayed]: "info",
  [FocusProtocolEvent.CtdpMaxStreakUpdated]: "info",
  [FocusProtocolEvent.RsipNodeAdded]: "info",
  [FocusProtocolEvent.RsipNodeDeleted]: "info",
  [FocusProtocolEvent.RsipNodeCascadeDeleted]: "warn",
  [FocusProtocolEvent.RsipNodeDestructionTriggered]: "warn",
  [FocusProtocolEvent.RsipDeleteConfirmOpened]: "info",
  [FocusProtocolEvent.RsipDeleteConfirmCancelled]: "info",
  [FocusProtocolEvent.RsipDeleteConfirmConfirmed]: "warn",
  [FocusProtocolEvent.RsipDestroyedTreesUpdated]: "warn",
  [FocusProtocolEvent.RsipDailyLimitTriggered]: "warn",
} as const satisfies Record<FocusProtocolEventName, FocusProtocolLogLevel>;

type FocusProtocolPayloadBase = {
  actorAddress: string;
  occurredAt: string;
  source?: "server" | "web" | "mobile" | "script";
  requestId?: string;
};

export type CtdpRitualConfirmedPayload = FocusProtocolPayloadBase & {
  ritualId: string;
  sessionId?: string;
};

export type CtdpBufferStartedPayload = FocusProtocolPayloadBase & {
  bufferId: string;
  windowMinutes?: number;
};

export type CtdpBufferEndedPayload = FocusProtocolPayloadBase & {
  bufferId: string;
  durationMinutes?: number;
  reason?: "completed" | "cancelled" | "timeout";
};

export type CtdpFocusStartedPayload = FocusProtocolPayloadBase & {
  focusSessionId: string;
  plannedMinutes?: number;
  bufferId?: string;
};

export type CtdpCourtJudgementSuccessPayload = FocusProtocolPayloadBase & {
  caseId: string;
  verdictId?: string;
  rewardPoints?: number;
  notes?: string;
};

export type CtdpCourtJudgementFailurePayload = FocusProtocolPayloadBase & {
  caseId: string;
  failureReason?: string;
  penaltyPoints?: number;
};

export type CtdpCourtJudgementAmendmentPayload = FocusProtocolPayloadBase & {
  caseId: string;
  amendmentId: string;
  amendmentReason?: string;
};

export type CtdpShamePillarAddedPayload = FocusProtocolPayloadBase & {
  entryId: string;
  caseId?: string;
  reason?: string;
};

export type CtdpShatterTriggeredPayload = FocusProtocolPayloadBase & {
  caseId?: string;
  reason: "court" | "buffer_timeout";
  reducedMotion: boolean;
};

export type CtdpShatterAudioPlayedPayload = FocusProtocolPayloadBase & {
  caseId?: string;
  gain?: number;
};

export type CtdpMaxStreakUpdatedPayload = FocusProtocolPayloadBase & {
  currentMax: number;
  previousMax?: number;
};

export type RsipNodeAddedPayload = FocusProtocolPayloadBase & {
  nodeId: string;
  parentNodeId?: string;
  label?: string;
};

export type RsipNodeDeletedPayload = FocusProtocolPayloadBase & {
  nodeId: string;
  parentNodeId?: string;
  reason?: string;
};

export type RsipNodeCascadeDeletedPayload = FocusProtocolPayloadBase & {
  rootNodeId: string;
  deletedCount: number;
  reason?: string;
};

export type RsipNodeDestructionTriggeredPayload = FocusProtocolPayloadBase & {
  rootNodeId: string;
  cascadeCount: number;
  reducedMotion: boolean;
};

export type RsipDeleteConfirmPayload = FocusProtocolPayloadBase & {
  nodeId: string;
  label?: string;
  cascadeCount?: number;
};

export type RsipDestroyedTreesUpdatedPayload = FocusProtocolPayloadBase & {
  destroyedCount: number;
  previousCount?: number;
  rootNodeId?: string;
};

export type RsipDailyLimitTriggeredPayload = FocusProtocolPayloadBase & {
  limit: number;
  attemptedCount: number;
};

export type FocusProtocolEventPayloadMap = {
  [FocusProtocolEvent.CtdpRitualConfirmed]: CtdpRitualConfirmedPayload;
  [FocusProtocolEvent.CtdpBufferStarted]: CtdpBufferStartedPayload;
  [FocusProtocolEvent.CtdpBufferEnded]: CtdpBufferEndedPayload;
  [FocusProtocolEvent.CtdpFocusStarted]: CtdpFocusStartedPayload;
  [FocusProtocolEvent.CtdpCourtJudgementSuccess]: CtdpCourtJudgementSuccessPayload;
  [FocusProtocolEvent.CtdpCourtJudgementFailure]: CtdpCourtJudgementFailurePayload;
  [FocusProtocolEvent.CtdpCourtJudgementAmendment]: CtdpCourtJudgementAmendmentPayload;
  [FocusProtocolEvent.CtdpShamePillarAdded]: CtdpShamePillarAddedPayload;
  [FocusProtocolEvent.CtdpShatterTriggered]: CtdpShatterTriggeredPayload;
  [FocusProtocolEvent.CtdpShatterAudioPlayed]: CtdpShatterAudioPlayedPayload;
  [FocusProtocolEvent.CtdpMaxStreakUpdated]: CtdpMaxStreakUpdatedPayload;
  [FocusProtocolEvent.RsipNodeAdded]: RsipNodeAddedPayload;
  [FocusProtocolEvent.RsipNodeDeleted]: RsipNodeDeletedPayload;
  [FocusProtocolEvent.RsipNodeCascadeDeleted]: RsipNodeCascadeDeletedPayload;
  [FocusProtocolEvent.RsipNodeDestructionTriggered]: RsipNodeDestructionTriggeredPayload;
  [FocusProtocolEvent.RsipDeleteConfirmOpened]: RsipDeleteConfirmPayload;
  [FocusProtocolEvent.RsipDeleteConfirmCancelled]: RsipDeleteConfirmPayload;
  [FocusProtocolEvent.RsipDeleteConfirmConfirmed]: RsipDeleteConfirmPayload;
  [FocusProtocolEvent.RsipDestroyedTreesUpdated]: RsipDestroyedTreesUpdatedPayload;
  [FocusProtocolEvent.RsipDailyLimitTriggered]: RsipDailyLimitTriggeredPayload;
};

export type FocusProtocolLogOptions = {
  level?: FocusProtocolLogLevel;
  message?: string;
};

export type FocusProtocolLoggerOptions = {
  logger?: Logger;
  name?: string;
};

type FocusProtocolEventLogFn<E extends FocusProtocolEventName> = (
  payload: FocusProtocolEventPayloadMap[E],
  options?: FocusProtocolLogOptions,
) => void;

export type FocusProtocolLogger = {
  logger: Logger;
  logEvent: <E extends FocusProtocolEventName>(
    event: E,
    payload: FocusProtocolEventPayloadMap[E],
    options?: FocusProtocolLogOptions,
  ) => void;
  ctdpRitualConfirmed: FocusProtocolEventLogFn<
    typeof FocusProtocolEvent.CtdpRitualConfirmed
  >;
  ctdpBufferStarted: FocusProtocolEventLogFn<
    typeof FocusProtocolEvent.CtdpBufferStarted
  >;
  ctdpBufferEnded: FocusProtocolEventLogFn<
    typeof FocusProtocolEvent.CtdpBufferEnded
  >;
  ctdpFocusStarted: FocusProtocolEventLogFn<
    typeof FocusProtocolEvent.CtdpFocusStarted
  >;
  ctdpCourtJudgementSuccess: FocusProtocolEventLogFn<
    typeof FocusProtocolEvent.CtdpCourtJudgementSuccess
  >;
  ctdpCourtJudgementFailure: FocusProtocolEventLogFn<
    typeof FocusProtocolEvent.CtdpCourtJudgementFailure
  >;
  ctdpCourtJudgementAmendment: FocusProtocolEventLogFn<
    typeof FocusProtocolEvent.CtdpCourtJudgementAmendment
  >;
  ctdpShamePillarAdded: FocusProtocolEventLogFn<
    typeof FocusProtocolEvent.CtdpShamePillarAdded
  >;
  ctdpShatterTriggered: FocusProtocolEventLogFn<
    typeof FocusProtocolEvent.CtdpShatterTriggered
  >;
  ctdpShatterAudioPlayed: FocusProtocolEventLogFn<
    typeof FocusProtocolEvent.CtdpShatterAudioPlayed
  >;
  ctdpMaxStreakUpdated: FocusProtocolEventLogFn<
    typeof FocusProtocolEvent.CtdpMaxStreakUpdated
  >;
  rsipNodeAdded: FocusProtocolEventLogFn<typeof FocusProtocolEvent.RsipNodeAdded>;
  rsipNodeDeleted: FocusProtocolEventLogFn<
    typeof FocusProtocolEvent.RsipNodeDeleted
  >;
  rsipNodeCascadeDeleted: FocusProtocolEventLogFn<
    typeof FocusProtocolEvent.RsipNodeCascadeDeleted
  >;
  rsipNodeDestructionTriggered: FocusProtocolEventLogFn<
    typeof FocusProtocolEvent.RsipNodeDestructionTriggered
  >;
  rsipDeleteConfirmOpened: FocusProtocolEventLogFn<
    typeof FocusProtocolEvent.RsipDeleteConfirmOpened
  >;
  rsipDeleteConfirmCancelled: FocusProtocolEventLogFn<
    typeof FocusProtocolEvent.RsipDeleteConfirmCancelled
  >;
  rsipDeleteConfirmConfirmed: FocusProtocolEventLogFn<
    typeof FocusProtocolEvent.RsipDeleteConfirmConfirmed
  >;
  rsipDestroyedTreesUpdated: FocusProtocolEventLogFn<
    typeof FocusProtocolEvent.RsipDestroyedTreesUpdated
  >;
  rsipDailyLimitTriggered: FocusProtocolEventLogFn<
    typeof FocusProtocolEvent.RsipDailyLimitTriggered
  >;
};

const getLogMethod = (
  logger: Logger,
  level: FocusProtocolLogLevel,
): Logger["info"] => {
  switch (level) {
    case "debug":
      return logger.debug.bind(logger);
    case "info":
      return logger.info.bind(logger);
    case "warn":
      return logger.warn.bind(logger);
    case "error":
      return logger.error.bind(logger);
  }
};

export const logFocusProtocolEvent = <E extends FocusProtocolEventName>(
  logger: Logger,
  event: E,
  payload: FocusProtocolEventPayloadMap[E],
  options: FocusProtocolLogOptions = {},
): void => {
  const level = options.level ?? FocusProtocolEventLevel[event];
  const logMethod = getLogMethod(logger, level);
  logMethod({ event, payload }, options.message);
};

export const createFocusProtocolLogger = (
  options: FocusProtocolLoggerOptions = {},
): FocusProtocolLogger => {
  const logger =
    options.logger ?? LoggerFactory.getLogger(options.name ?? "focus-protocol");
  const logEvent = <E extends FocusProtocolEventName>(
    event: E,
    payload: FocusProtocolEventPayloadMap[E],
    logOptions?: FocusProtocolLogOptions,
  ): void => {
    logFocusProtocolEvent(logger, event, payload, logOptions);
  };

  return {
    logger,
    logEvent,
    ctdpRitualConfirmed: (payload, logOptions) =>
      logEvent(FocusProtocolEvent.CtdpRitualConfirmed, payload, logOptions),
    ctdpBufferStarted: (payload, logOptions) =>
      logEvent(FocusProtocolEvent.CtdpBufferStarted, payload, logOptions),
    ctdpBufferEnded: (payload, logOptions) =>
      logEvent(FocusProtocolEvent.CtdpBufferEnded, payload, logOptions),
    ctdpFocusStarted: (payload, logOptions) =>
      logEvent(FocusProtocolEvent.CtdpFocusStarted, payload, logOptions),
    ctdpCourtJudgementSuccess: (payload, logOptions) =>
      logEvent(
        FocusProtocolEvent.CtdpCourtJudgementSuccess,
        payload,
        logOptions,
      ),
    ctdpCourtJudgementFailure: (payload, logOptions) =>
      logEvent(
        FocusProtocolEvent.CtdpCourtJudgementFailure,
        payload,
        logOptions,
      ),
    ctdpCourtJudgementAmendment: (payload, logOptions) =>
      logEvent(
        FocusProtocolEvent.CtdpCourtJudgementAmendment,
        payload,
        logOptions,
      ),
    ctdpShamePillarAdded: (payload, logOptions) =>
      logEvent(FocusProtocolEvent.CtdpShamePillarAdded, payload, logOptions),
    ctdpShatterTriggered: (payload, logOptions) =>
      logEvent(FocusProtocolEvent.CtdpShatterTriggered, payload, logOptions),
    ctdpShatterAudioPlayed: (payload, logOptions) =>
      logEvent(FocusProtocolEvent.CtdpShatterAudioPlayed, payload, logOptions),
    ctdpMaxStreakUpdated: (payload, logOptions) =>
      logEvent(FocusProtocolEvent.CtdpMaxStreakUpdated, payload, logOptions),
    rsipNodeAdded: (payload, logOptions) =>
      logEvent(FocusProtocolEvent.RsipNodeAdded, payload, logOptions),
    rsipNodeDeleted: (payload, logOptions) =>
      logEvent(FocusProtocolEvent.RsipNodeDeleted, payload, logOptions),
    rsipNodeCascadeDeleted: (payload, logOptions) =>
      logEvent(FocusProtocolEvent.RsipNodeCascadeDeleted, payload, logOptions),
    rsipNodeDestructionTriggered: (payload, logOptions) =>
      logEvent(
        FocusProtocolEvent.RsipNodeDestructionTriggered,
        payload,
        logOptions,
      ),
    rsipDeleteConfirmOpened: (payload, logOptions) =>
      logEvent(FocusProtocolEvent.RsipDeleteConfirmOpened, payload, logOptions),
    rsipDeleteConfirmCancelled: (payload, logOptions) =>
      logEvent(
        FocusProtocolEvent.RsipDeleteConfirmCancelled,
        payload,
        logOptions,
      ),
    rsipDeleteConfirmConfirmed: (payload, logOptions) =>
      logEvent(
        FocusProtocolEvent.RsipDeleteConfirmConfirmed,
        payload,
        logOptions,
      ),
    rsipDestroyedTreesUpdated: (payload, logOptions) =>
      logEvent(
        FocusProtocolEvent.RsipDestroyedTreesUpdated,
        payload,
        logOptions,
      ),
    rsipDailyLimitTriggered: (payload, logOptions) =>
      logEvent(
        FocusProtocolEvent.RsipDailyLimitTriggered,
        payload,
        logOptions,
      ),
  };
};
