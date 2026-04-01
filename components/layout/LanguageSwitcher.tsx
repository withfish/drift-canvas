"use client";

import styles from "@/components/layout/LanguageSwitcher.module.css";
import { getAppCopy } from "@/lib/i18n/copy";
import { useAppLanguage, type AppLanguage } from "@/lib/i18n/language";

const LANGUAGES: AppLanguage[] = ["en", "zh"];

export const LanguageSwitcher = () => {
  const [language, setLanguage] = useAppLanguage();
  const copy = getAppCopy(language).layout;

  return (
    <div className={styles.shell} aria-label={copy.languageLabel}>
      <span className={styles.label}>{copy.languageLabel}</span>
      <div className={styles.group} role="group" aria-label={copy.languageLabel}>
        {LANGUAGES.map((item) => {
          const label = item === "en" ? copy.english : copy.chinese;
          const active = item === language;

          return (
            <button
              key={item}
              type="button"
              className={`${styles.button} ${active ? styles.active : ""}`}
              aria-pressed={active}
              onClick={() => setLanguage(item)}
            >
              {label}
            </button>
          );
        })}
      </div>
    </div>
  );
};
