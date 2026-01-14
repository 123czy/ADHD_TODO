/**
 * @file ctdp-alerts.test.tsx
 * @input CtdpAlertListener, BroadcastChannel mock, Notification + Audio mocks
 * @output Tests for cross-tab CTDP alert reception
 * @pos App / Nextjs UI Component
 * @invariant Alerts trigger notification + tone only for other tabs
 */
import { render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { CtdpAlertListener } from "~/app/_components/ctdp-alerts";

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

const originalBroadcastChannel = window.BroadcastChannel;
const originalNotification = window.Notification;
const originalAudioContext = window.AudioContext;

beforeEach(() => {
  postMessageSpy.mockClear();
  Object.defineProperty(window, "BroadcastChannel", {
    value: MockBroadcastChannel,
    writable: true,
  });
});

afterEach(() => {
  Object.defineProperty(window, "BroadcastChannel", {
    value: originalBroadcastChannel,
    writable: true,
  });
  Object.defineProperty(window, "Notification", {
    value: originalNotification,
    writable: true,
  });
  Object.defineProperty(window, "AudioContext", {
    value: originalAudioContext,
    writable: true,
  });
});

describe("CtdpAlertListener", () => {
  it("plays a tone and notification when receiving another tab alert", () => {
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

    const audioSpy = vi.fn();
    class MockAudioContext {
      currentTime = 0;
      destination = {};
      constructor() {
        audioSpy();
      }
      createOscillator() {
        return {
          type: "sine",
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

    render(<CtdpAlertListener />);

    const sender = new MockBroadcastChannel("focus-protocol:ctdp");
    sender.postMessage({
      type: "focus_complete",
      title: "Focus complete",
      body: "You stayed on task.",
      sourceId: "other-tab",
      issuedAt: new Date().toISOString(),
    });

    expect(notifySpy).toHaveBeenCalled();
    expect(audioSpy).toHaveBeenCalled();
  });
});
