"use client";

import { useSyncExternalStore } from "react";
import styles from "./landing.module.css";

const motionPreference = "(prefers-reduced-motion: no-preference)";

function subscribe(onChange: () => void) {
  const media = window.matchMedia(motionPreference);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

function allowsMotion() {
  return window.matchMedia(motionPreference).matches;
}

function initialMotion() {
  return false;
}

export function FooterArtwork() {
  const shouldPlay = useSyncExternalStore(
    subscribe,
    allowsMotion,
    initialMotion,
  );

  return (
    <div className={styles.art} aria-hidden="true">
      {shouldPlay && (
        <video
          src="/assets/screely-autumn-breeze-sway.mp4"
          poster="/assets/screely-autumn-footer-still.webp"
          width={1280}
          height={480}
          autoPlay
          loop
          muted
          playsInline
        />
      )}
    </div>
  );
}
