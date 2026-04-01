"use client";

import { getAppCopy } from "@/lib/i18n/copy";
import { useAppLanguage } from "@/lib/i18n/language";
import styles from "@/app/page.module.css";

export const HomeHero = () => {
  const [language] = useAppLanguage();
  const copy = getAppCopy(language).home;

  return (
    <header className={styles.hero}>
      <p className={styles.kicker}>{copy.kicker}</p>
      <h1>{copy.title}</h1>
      <p>{copy.description}</p>
    </header>
  );
};
