/**
 * @file 2026-01-14-ctdp-cross-tab-alerts-plan.md
 * @input CTDP cross-tab alert requirements, current CTDP route behavior
 * @output Implementation plan for BroadcastChannel alerts and audio cues
 * @pos Docs / Plans
 * @invariant Plan steps remain TDD-first and testable
 */
# CTDP Cross-Tab Alerts Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Ensure buffer timeout and focus completion alerts broadcast across tabs with audio cues and preserve existing local notifications.

**Architecture:** Add a BroadcastChannel alert helper and app-shell listener. CTDP emits alert messages; the listener in every tab triggers notifications and a short tone while ignoring self-originated messages.

**Tech Stack:** Next.js app router, React, BroadcastChannel API, Notification API, Web Audio API, Vitest + RTL.

### Task 1: Add failing tests for broadcast emission and listener behavior

**Files:**
- Modify: `apps/nextjs/src/app/ctdp/page.test.tsx`
- Create: `apps/nextjs/src/app/_components/ctdp-alerts.test.tsx`

**Step 1: Write the failing tests (CTDP broadcast)**

Add imports and a BroadcastChannel mock to `apps/nextjs/src/app/ctdp/page.test.tsx`:

```tsx
import { setUserConfig } from "@acme/web";
import { createUserConfig } from "@acme/validators";
import { act } from "react-dom/test-utils";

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
```

Add setup/teardown helpers near the top-level `describe`:

```tsx
const originalBroadcastChannel = window.BroadcastChannel;

beforeEach(() => {
  postMessageSpy.mockClear();
});

afterEach(() => {
  Object.defineProperty(window, "BroadcastChannel", {
    value: originalBroadcastChannel,
    writable: true,
  });
  vi.useRealTimers();
});
```

Add tests:

```tsx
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
  await waitFor(() => {
    expect(screen.getByText(/Local sync active/i)).toBeInTheDocument();
  });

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

  await waitFor(() => {
    expect(screen.getByText(/Local sync active/i)).toBeInTheDocument();
  });

  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
  await user.click(screen.getByTestId("ritual-seat-checkbox"));
  await user.click(screen.getByTestId("ritual-signal-checkbox"));
  await user.click(screen.getByTestId("ritual-confirm"));
  await user.click(screen.getByTestId("start-buffer"));

  await act(async () => {
    vi.advanceTimersByTime(60000);
  });

  await waitFor(() => {
    expect(postMessageSpy).toHaveBeenCalledWith(
      expect.objectContaining({ type: "buffer_timeout" }),
    );
  });

  Object.defineProperty(window, "Notification", {
    value: originalNotification,
    writable: true,
  });
});
```

**Step 2: Run tests to verify failure**

Run: `pnpm -F nextjs test -- src/app/ctdp/page.test.tsx`
Expected: FAIL with missing BroadcastChannel emission helpers.

**Step 3: Write the failing tests (listener)**

Create `apps/nextjs/src/app/_components/ctdp-alerts.test.tsx`:

```tsx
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
```

**Step 4: Run tests to verify failure**

Run: `pnpm -F nextjs test -- src/app/_components/ctdp-alerts.test.tsx`
Expected: FAIL because the alert helper/component does not exist yet.

**Step 5: Commit**

```bash
git add apps/nextjs/src/app/ctdp/page.test.tsx apps/nextjs/src/app/_components/ctdp-alerts.test.tsx
git commit -m "test(ctdp): :white_check_mark: cover cross-tab alerts"
```

### Task 2: Implement cross-tab alerts + audio

**Files:**
- Create: `apps/nextjs/src/app/_components/ctdp-alerts.tsx`
- Modify: `apps/nextjs/src/app/ctdp/page.tsx`
- Modify: `apps/nextjs/src/app/layout.tsx`

**Step 1: Implement alert helper and listener**

Create `apps/nextjs/src/app/_components/ctdp-alerts.tsx`:

```tsx
/**
 * @file ctdp-alerts.tsx
 * @input BroadcastChannel, Notification API, Web Audio API, visibility state
 * @output CTDP alert helper utilities and cross-tab listener component
 * @pos App / Nextjs UI Component
 * @invariant Listener ignores self-originated alerts
 */
"use client";

import { useEffect } from "react";

type CtdpAlertType = "buffer_timeout" | "focus_complete";

type CtdpAlertPayload = {
  type: CtdpAlertType;
  title: string;
  body: string;
  sourceId: string;
  issuedAt: string;
};

type NotifyOptions = {
  allowPermissionRequest?: boolean;
  allowAlertFallback?: boolean;
  tag?: string;
};

const CTDP_ALERT_CHANNEL = "focus-protocol:ctdp";
const SOURCE_KEY = "__ctdpAlertSourceId";

const createSourceId = (): string => {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID();
  }
  return `${Date.now()}_${Math.round(Math.random() * 1000)}`;
};

const getCtdpAlertSourceId = (): string => {
  if (typeof window === "undefined") {
    return "server";
  }
  const holder = window as typeof window & { [SOURCE_KEY]?: string };
  if (!holder[SOURCE_KEY]) {
    holder[SOURCE_KEY] = `ctdp_${createSourceId()}`;
  }
  return holder[SOURCE_KEY] ?? "ctdp_unknown";
};

const isAlertPayload = (value: unknown): value is CtdpAlertPayload => {
  if (typeof value !== "object" || value === null) {
    return false;
  }
  const record = value as Record<string, unknown>;
  return (
    (record.type === "buffer_timeout" || record.type === "focus_complete") &&
    typeof record.title === "string" &&
    typeof record.body === "string" &&
    typeof record.sourceId === "string" &&
    typeof record.issuedAt === "string"
  );
};

const notifyBrowser = (
  title: string,
  body: string,
  options: NotifyOptions = {},
): void => {
  if (typeof window === "undefined") {
    return;
  }
  const allowPermissionRequest = options.allowPermissionRequest ?? true;
  const allowAlertFallback = options.allowAlertFallback ?? true;
  const tag = options.tag ?? "focus-protocol";

  const fallback = () => {
    if (!allowAlertFallback) {
      return;
    }
    if (typeof window.alert === "function") {
      try {
        window.alert(`${title}\n${body}`);
      } catch {
        return;
      }
    }
  };

  if (!("Notification" in window)) {
    fallback();
    return;
  }

  const NotificationApi = window.Notification;
  const send = () => {
    try {
      new NotificationApi(title, { body, tag });
    } catch {
      fallback();
    }
  };

  if (NotificationApi.permission === "granted") {
    send();
    return;
  }

  if (NotificationApi.permission === "denied") {
    fallback();
    return;
  }

  if (!allowPermissionRequest) {
    return;
  }

  void NotificationApi.requestPermission().then((permission) => {
    if (permission === "granted") {
      send();
      return;
    }
    if (permission === "denied") {
      fallback();
    }
  });
};

const playAlertTone = (onlyWhenVisible = true): void => {
  if (typeof window === "undefined") {
    return;
  }
  if (onlyWhenVisible && document.visibilityState !== "visible") {
    return;
  }
  const AudioContextClass =
    window.AudioContext ??
    (window as typeof window & { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioContextClass) {
    return;
  }
  try {
    const context = new AudioContextClass();
    const oscillator = context.createOscillator();
    const gainNode = context.createGain();
    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(520, context.currentTime);
    gainNode.gain.setValueAtTime(0.18, context.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(
      0.0001,
      context.currentTime + 0.25,
    );
    oscillator.connect(gainNode);
    gainNode.connect(context.destination);
    oscillator.start();
    oscillator.stop(context.currentTime + 0.25);
    oscillator.onended = () => {
      try {
        context.close();
      } catch {
        return;
      }
    };
  } catch {
    return;
  }
};

const publishCtdpAlert = (
  payload: Omit<CtdpAlertPayload, "sourceId" | "issuedAt">,
): boolean => {
  if (typeof window === "undefined") {
    return false;
  }
  if (!("BroadcastChannel" in window)) {
    return false;
  }
  const channel = new BroadcastChannel(CTDP_ALERT_CHANNEL);
  channel.postMessage({
    ...payload,
    sourceId: getCtdpAlertSourceId(),
    issuedAt: new Date().toISOString(),
  });
  channel.close();
  return true;
};

const CtdpAlertListener = () => {
  useEffect(() => {
    if (typeof window === "undefined") {
      return;
    }
    if (!("BroadcastChannel" in window)) {
      return;
    }
    const channel = new BroadcastChannel(CTDP_ALERT_CHANNEL);
    const handle = (event: MessageEvent<unknown>) => {
      if (!isAlertPayload(event.data)) {
        return;
      }
      if (event.data.sourceId === getCtdpAlertSourceId()) {
        return;
      }
      notifyBrowser(event.data.title, event.data.body, {
        allowPermissionRequest: false,
        allowAlertFallback: false,
      });
      playAlertTone(true);
    };
    channel.addEventListener("message", handle);
    return () => {
      channel.removeEventListener("message", handle);
      channel.close();
    };
  }, []);

  return null;
};

export {
  CTDP_ALERT_CHANNEL,
  CtdpAlertListener,
  notifyBrowser,
  playAlertTone,
  publishCtdpAlert,
};
export type { CtdpAlertPayload, CtdpAlertType };
```

**Step 2: Update CTDP page to publish alerts + local tone**

Modify `apps/nextjs/src/app/ctdp/page.tsx`:

- Import helpers:

```tsx
import {
  notifyBrowser,
  playAlertTone,
  publishCtdpAlert,
} from "~/app/_components/ctdp-alerts";
```

- Remove the local `notifyBrowser` implementation.
- In buffer timeout handler, replace the notification call with:

```tsx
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
```

- In focus success handler, replace the notification call with:

```tsx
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
```

**Step 3: Mount the listener in layout**

Modify `apps/nextjs/src/app/layout.tsx`:

```tsx
import { CtdpAlertListener } from "~/app/_components/ctdp-alerts";
```

Add inside `<ThemeProvider>` (near `PwaRegister` is fine):

```tsx
<CtdpAlertListener />
```

**Step 4: Run tests to verify pass**

Run: `pnpm -F nextjs test -- src/app/ctdp/page.test.tsx src/app/_components/ctdp-alerts.test.tsx`
Expected: PASS.

**Step 5: Commit**

```bash
git add apps/nextjs/src/app/_components/ctdp-alerts.tsx apps/nextjs/src/app/ctdp/page.tsx apps/nextjs/src/app/layout.tsx
git commit -m "feat(ctdp): :loud_sound: broadcast alerts across tabs"
```

### Task 3: Update docs and headers

**Files:**
- Modify: `apps/nextjs/src/app/ctdp/README.md`
- Modify: `apps/nextjs/src/app/_components/README.md`
- Modify: `apps/nextjs/src/app/ctdp/page.tsx` header comment
- Modify: `apps/nextjs/src/app/layout.tsx` header comment

**Step 1: Update README responsibilities**

Add CTDP README bullet:
- "Broadcast buffer timeout and focus completion alerts across tabs with audio cues."

Add _components README bullet:
- "Provide CTDP cross-tab alert listener and notification helper utilities."

**Step 2: Update headers**

Update header inputs/outputs in `apps/nextjs/src/app/ctdp/page.tsx` and `apps/nextjs/src/app/layout.tsx` to mention alert helper/listener.

**Step 3: Run docs-focused tests (optional)**

No automated tests required.

**Step 4: Commit**

```bash
git add apps/nextjs/src/app/ctdp/README.md apps/nextjs/src/app/_components/README.md apps/nextjs/src/app/ctdp/page.tsx apps/nextjs/src/app/layout.tsx
git commit -m "docs(ctdp): :memo: note cross-tab alerts"
```
