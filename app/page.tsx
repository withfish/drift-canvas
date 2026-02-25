import Link from "next/link";
import styles from "@/app/page.module.css";

export default function Home() {
  return (
    <main className={styles.page}>
      <header className={styles.hero}>
        <p className={styles.kicker}>Ace Mini Games</p>
        <h1>Bubble Strike Arcade Hub</h1>
        <p>
          A PC-first sci-fi cartoon mini game collection. Start with Bubble Strike:
          dodge and blast splitting asteroids in a neon sticker galaxy.
        </p>
      </header>

      <section className={styles.grid}>
        <article className={styles.card}>
          <div className={styles.badge}>Playable</div>
          <h2>Bubble Strike</h2>
          <p>
            Rotate, thrust, and shoot your way through asteroid waves. Build combos,
            protect your shield, and chase daily seeded highscores.
          </p>
          <ul>
            <li>Logical resolution: 1280x720</li>
            <li>WASD/Arrows + Space + Shift + Esc</li>
            <li>Daily challenge + local best tracking</li>
          </ul>
          <Link className={styles.cta} href="/games/space-shooter">
            Launch Game
          </Link>
        </article>
      </section>
    </main>
  );
}
