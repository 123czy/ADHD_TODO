/**
 * @file page.test.tsx
 * @input CTDP page, i18n provider, storage adapter, BroadcastChannel, Notification API, test utilities
 * @output UI tests for CTDP rituals, verdicts, timers, shatter feedback, and cross-tab alerts
 * @pos App / Nextjs Route
 * @invariant Tests rely on stable data-testid selectors
 */
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  I18nProvider,
  clearFocusChain,
  clearFocusStats,
  clearUserConfig,
  setFocusChain,
  setUserConfig,
} from "@acme/web";
import { act } from "react";
import { createUserConfig } from "@acme/validators";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { renderWithProviders } from "~/test-utils";

import CtdpPage from "./page";

const postMessageSpy = vi.fn();
class MockBroadcastChannel {
  static instances: MockBroadcastChannel[] = [];
  name: string;
  listeners = new Set<(event: MessageEvent) => void>();
  constructor(name: string) {
    this.name = name;
    MockBroadcastChannel.instances.push(this);
  }
  postMessage(data: unknown) {
    postMessageSpy(data);
    MockBroadcastChannel.instances.forEach((instance) => {
      if (instance.name !== this.name) {
        return;
      }
      instance.listeners.forEach((handler) => {
        handler({ data } as MessageEvent);
      });
    });
  }
  addEventListener(_type: "message", handler: (event: MessageEvent) => void) {
    this.listeners.add(handler);
  }
  removeEventListener(
    _type: "message",
    handler: (event: MessageEvent) => void,
  ) {
    this.listeners.delete(handler);
  }
  close() {
    this.listeners.clear();
  }
}

const renderCtdp = () => {
  return renderWithProviders(
    <I18nProvider initialLocale="en">
      <CtdpPage />
    </I18nProvider>,
  );
};

const seedFocusChain = (current: number, max: number) => {
  setFocusChain({
    current_streak: current,
    max_streak: max,
    exceptions: [],
    status: "IDLE",
  });
};

const runToFocus = async (
  user: ReturnType<typeof userEvent.setup>,
): Promise<void> => {
  await user.click(screen.getByTestId("ritual-seat-checkbox"));
  await user.click(screen.getByTestId("ritual-signal-checkbox"));
  await user.click(screen.getByTestId("ritual-confirm"));
  await user.click(screen.getByTestId("start-buffer"));
  await user.click(screen.getByTestId("start-focus"));
};

const runToFocusSync = (): void => {
  fireEvent.click(screen.getByTestId("ritual-seat-checkbox"));
  fireEvent.click(screen.getByTestId("ritual-signal-checkbox"));
  fireEvent.click(screen.getByTestId("ritual-confirm"));
  fireEvent.click(screen.getByTestId("start-buffer"));
  fireEvent.click(screen.getByTestId("start-focus"));
};

const runToCourt = async () => {
  const user = userEvent.setup();
  await runToFocus(user);
  await user.click(await screen.findByTestId("open-court"));
  return user;
};

describe("CTDP page", () => {
  const originalBroadcastChannel = window.BroadcastChannel;

  beforeEach(() => {
    clearFocusChain();
    clearFocusStats();
    clearUserConfig();
    postMessageSpy.mockClear();
  });

  afterEach(() => {
    Object.defineProperty(window, "BroadcastChannel", {
      value: originalBroadcastChannel,
      writable: true,
    });
    vi.useRealTimers();
  });

  it("records amendments inside the shame pillar", async () => {
    seedFocusChain(2, 5);
    renderCtdp();

    // Wait for component to fully hydrate and render
    await waitFor(
      () => {
        expect(screen.getByText(/Local sync active/i)).toBeInTheDocument();
      },
      { timeout: 3000 },
    );

    const user = await runToCourt();
    await user.type(
      screen.getByTestId("court-amendment-input"),
      "Allow quick replies",
    );
    await user.click(screen.getByTestId("court-amend"));

    const list = await screen.findByTestId("shame-pillar-list");
    expect(within(list).getByText(/Allow quick replies/i)).toBeInTheDocument();
  });

  it("resets current streak on failure verdict", async () => {
    seedFocusChain(4, 7);
    renderCtdp();

    // Wait for component to fully hydrate and render
    await waitFor(
      () => {
        expect(screen.getByText(/Local sync active/i)).toBeInTheDocument();
      },
      { timeout: 3000 },
    );

    const user = await runToCourt();
    await user.click(screen.getByTestId("court-fail"));

    expect(await screen.findByTestId("current-streak")).toHaveTextContent("0");
  });

  it("shows shatter overlay after failure verdict", async () => {
    renderCtdp();

    await act(async () => {
    });

    const user = await runToCourt();
    await user.click(screen.getByTestId("court-fail"));

    const overlay = screen.getByTestId("ctdp-shatter-overlay");
    expect(overlay).toHaveAttribute("data-reduced-motion", "false");
  });

  it("disables shatter audio when reduced motion is requested", async () => {
    const originalMatchMedia = window.matchMedia;
    const originalAudioContext = window.AudioContext;
    Object.defineProperty(window, "matchMedia", {
      value: (query: string) => ({
        matches: query.includes("prefers-reduced-motion"),
        media: query,
        onchange: null,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        addListener: vi.fn(),
        removeListener: vi.fn(),
        dispatchEvent: vi.fn(),
      }),
      writable: true,
    });

    const audioSpy = vi.fn();
    class MockAudioContext {
      currentTime = 0;
      destination = {};
      constructor() {
        audioSpy();
      }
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

    await act(async () => {
    });
    expect(screen.getByText(/Local sync active/i)).toBeInTheDocument();

    const user = await runToCourt();
    await user.click(screen.getByTestId("court-fail"));

    const overlay = screen.getByTestId("ctdp-shatter-overlay");
    expect(overlay).toHaveAttribute("data-reduced-motion", "true");
    expect(audioSpy).not.toHaveBeenCalled();

    Object.defineProperty(window, "matchMedia", {
      value: originalMatchMedia,
      writable: true,
    });
    Object.defineProperty(window, "AudioContext", {
      value: originalAudioContext,
      writable: true,
    });
  });

  it("dispatches a browser notification on focus success", async () => {
    const originalNotification = window.Notification;
    const notifySpy = vi.fn();
    class MockNotification {
      static permission = "granted";
      static requestPermission = vi.fn().mockResolvedValue("granted");
      constructor(title: string, options?: NotificationOptions) {
        notifySpy({ title, options });
      }
    }
    Object.defineProperty(window, "Notification", {
      value: MockNotification,
      writable: true,
    });

    renderCtdp();

    await act(async () => {
    });
    expect(screen.getByText(/Local sync active/i)).toBeInTheDocument();

    const user = await runToCourt();
    await user.click(screen.getByTestId("court-success"));

    expect(notifySpy).toHaveBeenCalled();

    Object.defineProperty(window, "Notification", {
      value: originalNotification,
      writable: true,
    });
  });

  it("broadcasts a focus completion alert", async () => {
    Object.defineProperty(window, "BroadcastChannel", {
      value: MockBroadcastChannel,
      writable: true,
    });
    const originalNotification = window.Notification;
    class MockNotification {
      static permission = "granted";
      static requestPermission = vi.fn().mockResolvedValue("granted");
      constructor() {
        return undefined;
      }
    }
    Object.defineProperty(window, "Notification", {
      value: MockNotification,
      writable: true,
    });

    renderCtdp();

    await act(async () => {
    });
    expect(screen.getByText(/Local sync active/i)).toBeInTheDocument();

    const user = await runToCourt();
    await user.click(screen.getByTestId("court-success"));

    expect(postMessageSpy).toHaveBeenCalledWith(
      expect.objectContaining({ type: "focus_complete" }),
    );

    Object.defineProperty(window, "Notification", {
      value: originalNotification,
      writable: true,
    });
  });

  it("broadcasts a buffer timeout alert", async () => {
    vi.useFakeTimers();
    Object.defineProperty(window, "BroadcastChannel", {
      value: MockBroadcastChannel,
      writable: true,
    });
    const originalNotification = window.Notification;
    class MockNotification {
      static permission = "granted";
      static requestPermission = vi.fn().mockResolvedValue("granted");
      constructor() {
        return undefined;
      }
    }
    Object.defineProperty(window, "Notification", {
      value: MockNotification,
      writable: true,
    });

    setUserConfig(createUserConfig({ buffer_window_minutes: 1 }));
    renderCtdp();

    await act(async () => {
    });
    expect(screen.getByText(/Local sync active/i)).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("ritual-seat-checkbox"));
    fireEvent.click(screen.getByTestId("ritual-signal-checkbox"));
    fireEvent.click(screen.getByTestId("ritual-confirm"));
    fireEvent.click(screen.getByTestId("start-buffer"));

    act(() => {
      vi.advanceTimersByTime(60000);
    });

    expect(postMessageSpy).toHaveBeenCalledWith(
      expect.objectContaining({ type: "buffer_timeout" }),
    );

    Object.defineProperty(window, "Notification", {
      value: originalNotification,
      writable: true,
    });
  });

  it("shows a focus countdown and broadcasts completion", async () => {
    vi.useFakeTimers();
    Object.defineProperty(window, "BroadcastChannel", {
      value: MockBroadcastChannel,
      writable: true,
    });
    const originalNotification = window.Notification;
    const notifySpy = vi.fn();
    class MockNotification {
      static permission = "granted";
      static requestPermission = vi.fn().mockResolvedValue("granted");
      constructor() {
        notifySpy();
        return undefined;
      }
    }
    Object.defineProperty(window, "Notification", {
      value: MockNotification,
      writable: true,
    });

    setUserConfig(createUserConfig({ focus_planned_minutes: 1 }));
    renderCtdp();

    await act(async () => {
    });
    expect(screen.getByText(/Local sync active/i)).toBeInTheDocument();

    runToFocusSync();

    await act(async () => {
    });
    const countdown = screen.getByTestId("focus-countdown");
    expect(countdown).toHaveTextContent("1:00");

    act(() => {
      vi.advanceTimersByTime(60000);
    });

    await act(async () => {
    });

    expect(postMessageSpy).toHaveBeenCalledWith(
      expect.objectContaining({ type: "focus_timer_complete" }),
    );
    expect(notifySpy).toHaveBeenCalled();

    Object.defineProperty(window, "Notification", {
      value: originalNotification,
      writable: true,
    });
  });
});
