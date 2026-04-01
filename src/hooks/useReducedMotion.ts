"use client";

import { useSyncExternalStore } from "react";

const MOTION_QUERY = "(prefers-reduced-motion: reduce)";

const getMotionPreference = (): boolean => {
  if (typeof window === "undefined") {
    return false;
  }

  return window.matchMedia(MOTION_QUERY).matches;
};

const subscribeReducedMotion = (listener: () => void): (() => void) => {
  if (typeof window === "undefined") {
    return () => undefined;
  }

  const mediaQuery = window.matchMedia(MOTION_QUERY);
  const handler = (): void => {
    listener();
  };

  mediaQuery.addEventListener("change", handler);
  return () => {
    mediaQuery.removeEventListener("change", handler);
  };
};

export const useReducedMotion = (): boolean => {
  return useSyncExternalStore(subscribeReducedMotion, getMotionPreference, () => false);
};
