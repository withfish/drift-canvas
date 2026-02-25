import type { Metadata } from "next";
import { SpaceShooterCanvas } from "@/components/SpaceShooterCanvas";
import styles from "@/app/games/space-shooter/page.module.css";

export const metadata: Metadata = {
  title: "Space Shooter",
  description:
    "Play Bubble Strike space shooter: thrust, rotate, and blast asteroids with combo scoring and daily challenge seeds.",
};

export default function SpaceShooterPage() {
  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <p className={styles.kicker}>Game #1</p>
        <h1>Bubble Strike: Space Shooter</h1>
        <p>
          Pilot a sticker-style ship in a fixed 1280x720 arena. Build combos by
          chaining asteroid kills, manage shield and health, and challenge the
          seeded daily pattern.
        </p>
      </header>

      <SpaceShooterCanvas />

      <section className={styles.infoGrid}>
        <article>
          <h2>Controls</h2>
          <p>W/Up thrust, A/D or Left/Right rotate, Space shoot, Shift boost, Esc pause.</p>
        </article>
        <article>
          <h2>Daily Challenge</h2>
          <p>
            Toggle daily challenge in Start/Settings overlay. Spawn patterns are seeded by
            current date (YYYY-MM-DD), and local best score is saved per day.
          </p>
        </article>
      </section>
    </main>
  );
}
