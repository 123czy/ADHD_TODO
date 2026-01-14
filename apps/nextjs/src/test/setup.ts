/**
 * @file setup.ts
 * @input Vitest globals, jest-dom matchers, Next.js font mocks, Focus Protocol logger mocks
 * @output Global test setup for Next.js app tests
 * @pos App / Testing
 * @invariant No network or filesystem side effects
 */
import "@testing-library/jest-dom/vitest";
import { vi } from "vitest";

// Mock Next.js font loader - must return a function that returns an object with className string
vi.mock("next/font/google", () => {
  return {
    Cormorant_Garamond: () => ({
      className: "mock-cormorant-garamond",
      style: {},
      variable: "--font-cormorant-garamond",
    }),
    IBM_Plex_Mono: () => ({
      className: "mock-ibm-plex-mono",
      style: {},
      variable: "--font-ibm-plex-mono",
    }),
    Saira_Stencil_One: () => ({
      className: "mock-saira-stencil-one",
      style: {},
      variable: "--font-saira-stencil-one",
    }),
    Newsreader: () => ({
      className: "mock-newsreader",
      style: {},
      variable: "--font-newsreader",
    }),
  };
});

// Mock Next.js client-side only APIs
Object.defineProperty(window, "crypto", {
  value: {
    randomUUID: () => {
      return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
        const r = (Math.random() * 16) | 0;
        const v = c === "x" ? r : (r & 0x3) | 0x8;
        return v.toString(16);
      });
    },
  },
  writable: true,
});

// Mock localStorage for storage adapter
const localStorageMock = (() => {
  const store: Record<string, string> = {};
  return {
    getItem: vi.fn((key: string) => store[key] ?? null),
    setItem: vi.fn((key: string, value: string) => {
      store[key] = value;
    }),
    removeItem: vi.fn((key: string) => {
      delete store[key];
    }),
    clear: vi.fn(() => {
      Object.keys(store).forEach((key) => delete store[key]);
    }),
    get length() {
      return Object.keys(store).length;
    },
    key: vi.fn((index: number) => {
      const keys = Object.keys(store);
      return keys[index] ?? null;
    }),
  };
})();

Object.defineProperty(window, "localStorage", {
  value: localStorageMock,
  writable: true,
});

Object.defineProperty(window, "matchMedia", {
  value: (query: string) => ({
    matches: false,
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

vi.mock("@acme/logging", () => ({
  createFocusProtocolLogger: () => ({
    ctdpRitualConfirmed: vi.fn(),
    ctdpBufferStarted: vi.fn(),
    ctdpBufferEnded: vi.fn(),
    ctdpFocusStarted: vi.fn(),
    ctdpCourtJudgementSuccess: vi.fn(),
    ctdpCourtJudgementFailure: vi.fn(),
    ctdpCourtJudgementAmendment: vi.fn(),
    ctdpShamePillarAdded: vi.fn(),
    ctdpShatterTriggered: vi.fn(),
    ctdpShatterAudioPlayed: vi.fn(),
    ctdpMaxStreakUpdated: vi.fn(),
    rsipNodeAdded: vi.fn(),
    rsipNodeDeleted: vi.fn(),
    rsipNodeCascadeDeleted: vi.fn(),
    rsipNodeDestructionTriggered: vi.fn(),
    rsipDeleteConfirmOpened: vi.fn(),
    rsipDeleteConfirmCancelled: vi.fn(),
    rsipDeleteConfirmConfirmed: vi.fn(),
    rsipDestroyedTreesUpdated: vi.fn(),
    rsipDailyLimitTriggered: vi.fn(),
  }),
}));
