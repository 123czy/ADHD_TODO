/**
 * @file ctdp-alerts.tsx
 * @input BroadcastChannel, Notification API, Web Audio API, visibility state
 * @output CTDP alert helper utilities and cross-tab listener component
 * @pos App / Nextjs UI Component
 * @invariant Listener ignores self-originated alerts
 */
"use client";

import { useEffect } from "react";

type CtdpAlertType =
  | "buffer_timeout"
  | "focus_complete"
  | "focus_timer_complete";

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
    (record.type === "buffer_timeout" ||
      record.type === "focus_complete" ||
      record.type === "focus_timer_complete") &&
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
    const masterGain = context.createGain();
    masterGain.gain.setValueAtTime(0.0001, context.currentTime);
    masterGain.gain.exponentialRampToValueAtTime(
      0.26,
      context.currentTime + 0.03,
    );
    masterGain.connect(context.destination);

    const notes = [
      { frequency: 420, duration: 0.22, gain: 0.18 },
      { frequency: 620, duration: 0.22, gain: 0.2 },
      { frequency: 860, duration: 0.28, gain: 0.22 },
    ];
    const noteSpacing = 0.18;
    const startAt = context.currentTime + 0.02;
    let lastOscillator: OscillatorNode | null = null;

    notes.forEach((note, index) => {
      const startTime = startAt + index * noteSpacing;
      const oscillator = context.createOscillator();
      const gainNode = context.createGain();
      oscillator.type = "triangle";
      oscillator.frequency.setValueAtTime(note.frequency, startTime);
      gainNode.gain.setValueAtTime(0.0001, startTime);
      gainNode.gain.exponentialRampToValueAtTime(
        note.gain,
        startTime + 0.03,
      );
      gainNode.gain.exponentialRampToValueAtTime(
        0.0001,
        startTime + note.duration,
      );
      oscillator.connect(gainNode);
      gainNode.connect(masterGain);
      oscillator.start(startTime);
      oscillator.stop(startTime + note.duration + 0.04);
      lastOscillator = oscillator;
    });

    if (lastOscillator) {
      lastOscillator.onended = () => {
        try {
          context.close();
        } catch {
          return;
        }
      };
    }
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
      playAlertTone(false);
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
