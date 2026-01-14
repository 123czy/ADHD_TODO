/**
 * @file logs.test.tsx
 * @input CTDP page, i18n provider, logging facade mock, test utilities
 * @output Log coverage tests for CTDP key events and shatter feedback
 * @pos App / Nextjs Route
 * @invariant Key CTDP actions emit expected event names
 */
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  I18nProvider,
  clearFocusChain,
  clearFocusStats,
  clearUserConfig,
} from "@acme/web";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "~/test-utils";

import CtdpPage from "./page";

const renderCtdp = () => {
  return renderWithProviders(
    <I18nProvider initialLocale="en">
      <CtdpPage />
    </I18nProvider>,
  );
};

const loggerSpy = vi.hoisted(() => {
  const events: string[] = [];
  const make = (event: string) =>
    vi.fn(() => {
      events.push(event);
    });
  const spy = {
    events,
    logger: {},
    logEvent: vi.fn(),
    ctdpRitualConfirmed: make("ctdp.ritual.confirmed"),
    ctdpBufferStarted: make("ctdp.buffer.started"),
    ctdpBufferEnded: make("ctdp.buffer.ended"),
    ctdpFocusStarted: make("ctdp.focus.started"),
    ctdpCourtJudgementSuccess: make("ctdp.court.judgement.success"),
    ctdpCourtJudgementFailure: make("ctdp.court.judgement.failure"),
    ctdpCourtJudgementAmendment: make("ctdp.court.judgement.amendment"),
    ctdpShamePillarAdded: make("ctdp.shame_pillar.added"),
    ctdpShatterTriggered: make("ctdp.shatter.triggered"),
    ctdpShatterAudioPlayed: make("ctdp.shatter.audio_played"),
    ctdpMaxStreakUpdated: make("ctdp.max_streak.updated"),
  };
  const reset = () => {
    events.length = 0;
    spy.logEvent.mockClear();
    spy.ctdpRitualConfirmed.mockClear();
    spy.ctdpBufferStarted.mockClear();
    spy.ctdpBufferEnded.mockClear();
    spy.ctdpFocusStarted.mockClear();
    spy.ctdpCourtJudgementSuccess.mockClear();
    spy.ctdpCourtJudgementFailure.mockClear();
    spy.ctdpCourtJudgementAmendment.mockClear();
    spy.ctdpShamePillarAdded.mockClear();
    spy.ctdpShatterTriggered.mockClear();
    spy.ctdpShatterAudioPlayed.mockClear();
    spy.ctdpMaxStreakUpdated.mockClear();
  };
  return { spy, reset };
});

vi.mock("@acme/logging", () => ({
  createFocusProtocolLogger: () => loggerSpy.spy,
}));

const runToCourt = async (user: ReturnType<typeof userEvent.setup>) => {
  await waitFor(() => {
    expect(screen.getByText(/Local sync active/i)).toBeInTheDocument();
  });

  await user.click(screen.getByTestId("ritual-seat-checkbox"));
  await user.click(screen.getByTestId("ritual-signal-checkbox"));
  await user.click(screen.getByTestId("ritual-confirm"));
  await user.click(await screen.findByTestId("start-buffer"));
  await user.click(await screen.findByTestId("start-focus"));
  await user.click(await screen.findByTestId("open-court"));
};

describe("CTDP log coverage", () => {
  beforeEach(() => {
    loggerSpy.reset();
    clearFocusChain();
    clearFocusStats();
    clearUserConfig();
  });

  it("logs ritual, buffer, focus, and success events", async () => {
    renderCtdp();

    const user = userEvent.setup();
    await runToCourt(user);
    await user.click(screen.getByTestId("court-success"));

    expect(loggerSpy.spy.events).toEqual([
      "ctdp.ritual.confirmed",
      "ctdp.buffer.started",
      "ctdp.buffer.ended",
      "ctdp.focus.started",
      "ctdp.court.judgement.success",
      "ctdp.max_streak.updated",
    ]);
  });

  it("logs failure and shame pillar events", async () => {
    const originalAudioContext = window.AudioContext;
    class MockAudioContext {
      currentTime = 0;
      destination = {};
      createOscillator() {
        return {
          type: "triangle",
          frequency: {
            setValueAtTime: vi.fn(),
            exponentialRampToValueAtTime: vi.fn(),
          },
          connect: vi.fn(),
          start: vi.fn(),
          stop: vi.fn(),
          onended: null as null | (() => void),
        };
      }
      createGain() {
        return {
          gain: {
            setValueAtTime: vi.fn(),
            exponentialRampToValueAtTime: vi.fn(),
          },
          connect: vi.fn(),
        };
      }
      close = vi.fn();
    }
    Object.defineProperty(window, "AudioContext", {
      value: MockAudioContext,
      writable: true,
    });

    renderCtdp();

    const user = userEvent.setup();
    await runToCourt(user);
    await user.click(screen.getByTestId("court-fail"));

    expect(loggerSpy.spy.events).toEqual([
      "ctdp.ritual.confirmed",
      "ctdp.buffer.started",
      "ctdp.buffer.ended",
      "ctdp.focus.started",
      "ctdp.court.judgement.failure",
      "ctdp.shame_pillar.added",
      "ctdp.shatter.triggered",
      "ctdp.shatter.audio_played",
    ]);

    Object.defineProperty(window, "AudioContext", {
      value: originalAudioContext,
      writable: true,
    });
  });

  it("logs amendment events", async () => {
    renderCtdp();

    const user = userEvent.setup();
    await runToCourt(user);
    await user.type(
      screen.getByTestId("court-amendment-input"),
      "Allow quick replies",
    );
    await user.click(screen.getByTestId("court-amend"));

    expect(loggerSpy.spy.events).toEqual([
      "ctdp.ritual.confirmed",
      "ctdp.buffer.started",
      "ctdp.buffer.ended",
      "ctdp.focus.started",
      "ctdp.court.judgement.amendment",
    ]);
  });
});
