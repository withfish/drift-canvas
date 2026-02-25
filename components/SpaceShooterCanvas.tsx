"use client";

import { useEffect, useRef } from "react";
import type { Game as PhaserGame } from "phaser";
import styles from "@/components/SpaceShooterCanvas.module.css";

export const SpaceShooterCanvas = () => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const gameRef = useRef<PhaserGame | null>(null);

  useEffect(() => {
    let disposed = false;

    const boot = async () => {
      if (disposed || !mountRef.current || gameRef.current) {
        return;
      }

      const { createSpaceShooterGame } = await import(
        "@/games/space-shooter/phaser/createGame"
      );

      if (disposed || !mountRef.current || gameRef.current) {
        return;
      }

      gameRef.current = createSpaceShooterGame(mountRef.current);
    };

    void boot();

    return () => {
      disposed = true;
      if (gameRef.current) {
        gameRef.current.destroy(true);
        gameRef.current = null;
      }
    };
  }, []);

  return (
    <section className={styles.shell}>
      <div className={styles.frame}>
        <div ref={mountRef} className={styles.mount} />
      </div>
    </section>
  );
};
