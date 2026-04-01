"use client";

import { useSyncExternalStore } from "react";

export type AppLanguage = "en" | "zh";

const STORAGE_KEY = "ace-language";

let currentLanguage: AppLanguage = "en";
let hydrated = false;
let storageListenerAttached = false;

const listeners = new Set<() => void>();

const normalizeLanguage = (value: string | null | undefined): AppLanguage => {
  return value === "zh" ? "zh" : "en";
};

const setDocumentLanguage = (language: AppLanguage): void => {
  if (typeof document === "undefined") {
    return;
  }

  document.documentElement.lang = language === "zh" ? "zh-CN" : "en";
};

const notifyLanguageChanged = (): void => {
  setDocumentLanguage(currentLanguage);
  listeners.forEach((listener) => listener());
};

const attachStorageListener = (): void => {
  if (storageListenerAttached || typeof window === "undefined") {
    return;
  }

  window.addEventListener("storage", (event) => {
    if (event.key !== STORAGE_KEY) {
      return;
    }

    const nextLanguage = normalizeLanguage(event.newValue);
    if (nextLanguage === currentLanguage) {
      return;
    }

    currentLanguage = nextLanguage;
    hydrated = true;
    notifyLanguageChanged();
  });

  storageListenerAttached = true;
};

const hydrateLanguage = (): void => {
  if (hydrated || typeof window === "undefined") {
    return;
  }

  currentLanguage = normalizeLanguage(window.localStorage.getItem(STORAGE_KEY));
  hydrated = true;
  attachStorageListener();
  setDocumentLanguage(currentLanguage);
};

export const getAppLanguage = (): AppLanguage => {
  hydrateLanguage();
  return currentLanguage;
};

export const setAppLanguage = (language: AppLanguage): void => {
  if (language === currentLanguage && hydrated) {
    setDocumentLanguage(language);
    return;
  }

  currentLanguage = language;
  hydrated = true;
  attachStorageListener();

  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_KEY, language);
  }

  notifyLanguageChanged();
};

export const subscribeAppLanguage = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const useAppLanguage = (): [AppLanguage, (language: AppLanguage) => void] => {
  const language = useSyncExternalStore<AppLanguage>(
    subscribeAppLanguage,
    getAppLanguage,
    () => "en",
  );
  return [language, setAppLanguage];
};
