"use client";

import {
  animate,
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Gallery } from "./gallery";
import { brandIcon, Header, Hero } from "./hero";
import { seamGeometry } from "./seam";
import styles from "./zipper.module.css";

function Folds({ edge }: { edge: MotionValue<string> }) {
  return (
    <svg aria-hidden="true" className={styles.folds}>
      <defs>
        <motion.path id="fold-edge" d={edge} />
        <linearGradient id="piping" x2="0" y2="1">
          <stop stopColor="#6e7178" />
          <stop offset=".45" stopColor="#1b1c1f" />
          <stop offset=".52" stopColor="#44454b" />
          <stop offset="1" stopColor="#131315" />
        </linearGradient>
      </defs>
      <g fill="none" strokeLinejoin="round">
        {/* A shallow contact shadow on the paper under the rolled hems. */}
        {[0.22, 0.16, 0.12, 0.09, 0.06, 0.04, 0.025, 0.015, 0.01].map(
          (opacity, i) => (
            <use
              key={i}
              href="#fold-edge"
              stroke="#190d04"
              strokeWidth={9 + 2 * i}
              opacity={opacity}
            />
          ),
        )}
        <use href="#fold-edge" stroke="#09090a" strokeWidth="7" />
        <use href="#fold-edge" stroke="url(#piping)" strokeWidth="3" />
        <use href="#fold-edge" stroke="#09090a" strokeWidth="1.5" />
        <use
          href="#fold-edge"
          stroke="#969599"
          strokeWidth="1"
          strokeDasharray="1 2"
          opacity=".62"
        />
      </g>
    </svg>
  );
}

function Pull() {
  return (
    <svg aria-hidden="true" viewBox="0 0 96 34" fill="none">
      <defs>
        <linearGradient id="steel" x2="0" y2="1">
          <stop stopColor="#a9a8a6" />
          <stop offset=".12" stopColor="#fefefe" />
          <stop offset=".3" stopColor="#dcdcd9" />
          <stop offset=".57" stopColor="#fcfcfc" />
          <stop offset=".9" stopColor="#aaa9a8" />
          <stop offset="1" stopColor="#777779" />
        </linearGradient>
        <linearGradient id="clasp">
          <stop stopColor="#646363" />
          <stop offset=".18" stopColor="#efefef" />
          <stop offset=".45" stopColor="#a1a0a0" />
          <stop offset=".8" stopColor="#f9f9f9" />
          <stop offset="1" stopColor="#656466" />
        </linearGradient>
      </defs>
      <path
        d="M5 6Q9 3 18 8L26 12V22L18 26Q9 31 5 28Q-2 17 5 6Z"
        fill="url(#clasp)"
        stroke="#555"
      />
      <rect
        x="21"
        y="2"
        width="74"
        height="30"
        rx="15"
        fill="url(#steel)"
        stroke="#767575"
      />
      <rect x="27" y="9" width="12" height="16" rx="4" fill="#101010" />
      <rect
        x="5"
        y="12"
        width="29"
        height="10"
        rx="4"
        fill="url(#steel)"
        stroke="#686666"
      />
      <path
        d="M64 17h16m-6-6 6 6-6 6"
        stroke="#171617"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

type Drag = {
  id: number;
  start: number;
  from: number;
  width: number;
  moved: boolean;
};

export function Landing({
  signedIn,
  introFooter,
  libraryFooter,
}: {
  signedIn: boolean;
  introFooter: ReactNode;
  libraryFooter: ReactNode;
}) {
  const intro = useRef<HTMLDivElement>(null);
  const atIntroEnd = useRef(false);
  const library = useRef<HTMLDivElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const drag = useRef<Drag | null>(null);
  const ignoreClick = useRef(false);
  const [open, setOpen] = useState(false);
  const progress = useMotionValue(0);
  const size = useMotionValue({ width: 0, height: 0, start: 0 });
  const trailing = useSpring(progress, { stiffness: 360, damping: 28 });
  const seam = useTransform(() =>
    seamGeometry(size.get(), progress.get(), progress.get() - trailing.get()),
  );
  const edge = useTransform(seam, (frame) => frame.edge);
  const x = useTransform(seam, (frame) => frame.x);
  const gather = useTransform(seam, (frame) => frame.gather);
  const angle = useTransform(seam, (frame) => frame.angle);
  const clipPath = useTransform(seam, (frame) => frame.clip);
  const opacity = useTransform(progress, [0.81, 0.99], [1, 0]);
  const reveal = useTransform(progress, [0.025, 0.16], [0, 1]);
  const hardware = useTransform(progress, [0.93, 0.995], [1, 0]);
  const visibility = useTransform(progress, (p) =>
    p >= 1 ? "hidden" : "visible",
  );

  useLayoutEffect(() => {
    const surface = track.current!;
    function measure() {
      size.set({
        width: surface.clientWidth,
        height: surface.clientHeight,
        start: parseFloat(getComputedStyle(surface).paddingLeft),
      });
    }
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(surface);
    return () => observer.disconnect();
  }, [size]);

  const settle = useCallback(
    (next: boolean, instant = false) => {
      setOpen(next);
      if (
        instant ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        progress.jump(Number(next));
      } else {
        animate(progress, Number(next), {
          type: "spring",
          // A fast swipe must not throw the handle past the edge of the screen.
          velocity: 0,
          stiffness: 140,
          damping: 24,
          restDelta: 0.001,
          restSpeed: 0.02,
        });
      }
    },
    [progress],
  );

  useEffect(() => {
    // Restoring the pinned opening adds scroll distance above the finale.
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    function keepFooterVisible() {
      const panel = intro.current;
      if (panel && atIntroEnd.current) panel.scrollTop = panel.scrollHeight;
    }
    preference.addEventListener("change", keepFooterVisible);
    return () => preference.removeEventListener("change", keepFooterVisible);
  }, []);

  const returnHome = useCallback(() => {
    if (location.hash === "#discover")
      history.replaceState(
        history.state,
        "",
        location.pathname + location.search,
      );
    settle(false);
  }, [settle]);

  useLayoutEffect(() => {
    // Resolve a direct link after the browser has measured the landing surface.
    if (location.hash !== "#discover") return;
    const frame = requestAnimationFrame(() => {
      if (location.hash === "#discover") settle(true, true);
    });
    return () => cancelAnimationFrame(frame);
  }, [settle]);

  useEffect(() => {
    function followHash() {
      if (location.hash === "#discover") settle(true);
      else if (
        !location.hash ||
        location.hash === "#top" ||
        location.hash === "#designs"
      )
        settle(false);
    }
    function shortcut(event: KeyboardEvent) {
      if (event.defaultPrevented || document.querySelector("dialog[open]"))
        return;
      if (
        event.key === "Escape" &&
        open &&
        !(event.target instanceof HTMLInputElement)
      ) {
        returnHome();
        return;
      }
      if (
        event.key !== "/" ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        event.target instanceof HTMLInputElement ||
        drag.current
      )
        return;
      event.preventDefault();
      settle(true);
      requestAnimationFrame(() => search.current?.focus());
    }

    window.addEventListener("hashchange", followHash);
    window.addEventListener("keydown", shortcut);
    return () => {
      window.removeEventListener("hashchange", followHash);
      window.removeEventListener("keydown", shortcut);
    };
  }, [settle, open, returnHome]);

  useEffect(() => {
    if (document.activeElement === document.body)
      (open ? library : intro).current?.focus({ preventScroll: true });
  }, [open]);

  return (
    <main className={styles.shell}>
      <link rel="icon" type="image/png" href={brandIcon(open)} />
      <motion.div
        className={styles.panel}
        style={{ opacity }}
        ref={intro}
        onScroll={({ currentTarget: panel }) => {
          atIntroEnd.current =
            panel.scrollHeight - panel.clientHeight - panel.scrollTop <= 1;
        }}
        tabIndex={-1}
        inert={open}
        aria-hidden={open}
        aria-label="Introduction"
        role="region"
      >
        <Hero
          signedIn={signedIn}
          unzip={progress}
          container={intro}
          browse={() => settle(true)}
        />
        {introFooter}
      </motion.div>
      <motion.div
        className={styles.slider}
        aria-hidden="true"
        style={{ x, visibility }}
      >
        <motion.div
          className={styles.crease}
          style={{ rotate: angle, scale: gather }}
        />
        <motion.div
          className={styles.crease}
          style={{ rotate: angle, scale: gather, scaleY: -1 }}
        />
      </motion.div>
      <motion.div
        className={styles.aperture}
        style={{ clipPath }}
        inert={!open}
      >
        <motion.div
          className={`${styles.panel} ${styles.library}`}
          ref={library}
          style={{ opacity: reveal }}
          aria-hidden={!open}
          tabIndex={-1}
          role="region"
          aria-label="Screen library"
        >
          <div id="discover">
            <Header signedIn={signedIn} library onHome={returnHome} />
            <div className={styles.content}>
              <Gallery input={search} />
            </div>
            {libraryFooter}
          </div>
        </motion.div>
      </motion.div>
      <motion.div
        className={styles.track}
        ref={track}
        style={{ opacity: hardware, visibility }}
        inert={open}
        aria-hidden={open}
      >
        <Folds edge={edge} />
        <motion.div className={styles.slider} style={{ x }}>
          <button
            type="button"
            className={styles.pull}
            aria-label="Open screen library"
            aria-controls="discover"
            aria-expanded={open}
            onPointerDown={(event) => {
              if (!event.isPrimary || event.button !== 0 || drag.current)
                return;
              event.currentTarget.setPointerCapture(event.pointerId);
              progress.stop();
              ignoreClick.current = false;
              drag.current = {
                id: event.pointerId,
                start: event.clientX,
                from: progress.get(),
                width: Math.max(1, track.current!.clientWidth - event.clientX),
                moved: false,
              };
            }}
            onPointerMove={(event) => {
              const gesture = drag.current;
              if (!gesture || gesture.id !== event.pointerId) return;
              const distance = event.clientX - gesture.start;
              if (!gesture.moved && Math.abs(distance) < 5) return;
              gesture.moved = true;
              progress.set(
                Math.max(
                  0,
                  Math.min(1, gesture.from + distance / gesture.width),
                ),
              );
            }}
            onPointerUp={(event) => {
              const gesture = drag.current;
              if (!gesture || gesture.id !== event.pointerId) return;
              drag.current = null;
              ignoreClick.current = gesture.moved;
              if (gesture.moved) settle(progress.get() >= 0.5);
            }}
            onLostPointerCapture={(event) => {
              if (drag.current?.id !== event.pointerId) return;
              drag.current = null;
              settle(open);
            }}
            onClick={(event) => {
              if (!ignoreClick.current || event.detail === 0) settle(true);
            }}
            onKeyDown={(event) => {
              if (event.key === "ArrowRight" || event.key === "End")
                settle(true);
              if (
                event.key === "ArrowLeft" ||
                event.key === "Home" ||
                event.key === "Escape"
              )
                settle(false);
            }}
          >
            <Pull />
          </button>
        </motion.div>
      </motion.div>
    </main>
  );
}
