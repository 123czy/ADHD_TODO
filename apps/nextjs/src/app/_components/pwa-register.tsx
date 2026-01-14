/**
 * @file pwa-register.tsx
 * @input Navigator service worker support and browser load events
 * @output Client-only helper to register the app service worker
 * @pos App / Nextjs UI Component
 * @invariant Registration only runs in production browsers
 */
"use client";

import { useEffect } from "react";

const PwaRegister = () => {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") {
      return;
    }

    if (!("serviceWorker" in navigator)) {
      return;
    }

    const register = () => {
      navigator.serviceWorker
        .register("/sw.js", { scope: "/" })
        .catch(() => undefined);
    };

    window.addEventListener("load", register);
    return () => window.removeEventListener("load", register);
  }, []);

  return null;
};

export { PwaRegister };
