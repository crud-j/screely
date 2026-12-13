"use client";

import {
  easeInOut,
  motion,
  useScroll,
  useTransform,
  useMotionValueEvent,
  type MotionStyle,
  type MotionValue,
} from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import {
  useRef,
  useState,
  type RefObject,
  type CSSProperties,
  type MouseEvent,
} from "react";
import styles from "./hero.module.css";
import { Device } from "./device";
import { Chapters } from "./chapters";

function prefersStillFrames() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function brandIcon(library: boolean) {
  return library
    ? "/assets/icons/Screely-Indigo-160.png"
    : "/assets/icons/Screely-Electric-Blue-160.png";
}

export function Header({
  signedIn,
  library = false,
  brandOpacity,
  onHome,
  onDiscover,
}: {
  signedIn: boolean;
  library?: boolean;
  brandOpacity?: MotionValue<number>;
  onHome?: () => void;
  onDiscover?: () => void;
}) {
  return (
    <header className={styles.header} data-library={library}>
      <motion.a
        href="#top"
        className={styles.brand}
        style={{ opacity: brandOpacity }}
        title={library ? "Return to the introduction" : undefined}
        // A fast swipe can suppress the next synthesized click on touchscreens.
        onTap={
          onHome &&
          ((event) => {
            if (event instanceof PointerEvent && event.pointerType === "touch")
              onHome();
          })
        }
        onClick={(event) => {
          if (
            !onHome ||
            event.metaKey ||
            event.ctrlKey ||
            event.shiftKey ||
            event.altKey
          )
            return;
          event.preventDefault();
          if (
            event.nativeEvent instanceof PointerEvent &&
            event.nativeEvent.pointerType === "touch"
          )
            return;
          onHome();
        }}
      >
        <Image
          src={brandIcon(library)}
          alt=""
          width={160}
          height={160}
          loading="eager"
          unoptimized
        />
        <span>Screely</span>
      </motion.a>
      <nav aria-label="Main navigation">
        <a href="#discover" onClick={onDiscover}>
          Discover
        </a>
        <Link href="/collections">Collections</Link>
        <Link
          prefetch={false}
          href={library ? "/pricing" : "/pricing?theme=dark"}
        >
          Pricing
        </Link>
      </nav>
      <Link
        prefetch={false}
        className={styles.account}
        href={signedIn ? "/profile" : "/sign-in"}
      >
        {signedIn ? "Your profile" : "Sign in"}
      </Link>
    </header>
  );
}

const notes = [
  [
    "Visual hierarchy",
    "The largest number answers the first question. How warm is it?",
  ],
  ["Imagery", "The sky shows what to expect before you read a word."],
  [
    "Components",
    "Repeated icons and aligned temperatures make each hour easy to scan.",
  ],
];

const examples = [
  {
    id: "weather",
    name: "Weather",
    color: "#417bb3",
    alt: "Cupertino forecast in Apple Weather",
  },
  {
    id: "books",
    name: "Apple Books",
    color: "#cdb699",
    alt: "Apple Books audiobook player",
  },
  {
    id: "music",
    name: "Apple Music",
    color: "#81a8b2",
    alt: "Now playing in Apple Music",
  },
  {
    id: "fitness",
    name: "Fitness",
    color: "#fa305c",
    alt: "Activity rings in Apple Fitness",
  },
  {
    id: "trail",
    name: "AllTrails",
    color: "#485c32",
    alt: "AllTrails guided trail tour",
  },
] as const;
const lenses = [
  {
    name: "Typography",
    start: 1,
    details: [
      "Temperature scale",
      "Chapter title",
      "Title and artist",
      "Metric labels",
      "Distance labels",
    ],
  },
  { name: "Color", start: 0, details: [] },
  {
    name: "Navigation",
    start: 4,
    details: [
      "Location switcher",
      "Chapter list",
      "Play queue",
      "Tab bar",
      "Trail views",
    ],
  },
  {
    name: "Components",
    start: 2,
    details: [
      "Hourly forecast",
      "Playback speed",
      "Scrubber",
      "Activity rings",
      "Elevation chart",
    ],
  },
  {
    name: "Dark mode",
    start: 3,
    details: [
      "Blue overlays",
      "Muted controls",
      "Artwork tint",
      "Black canvas",
      "Photo overlay",
    ],
  },
];

function DetailNotes() {
  const [selected, setSelected] = useState(0);
  return (
    <div className={styles.notes}>
      {notes.map(([title, description], index) => (
        <div key={title} data-selected={selected === index}>
          <button
            type="button"
            aria-expanded={selected === index}
            aria-controls={`forecast-${index}`}
            onClick={() => setSelected(index)}
          >
            {title}
            {selected !== index && <span aria-hidden="true">+</span>}
          </button>
          <p id={`forecast-${index}`} hidden={selected !== index}>
            {description}
          </p>
        </div>
      ))}
    </div>
  );
}

function useVisibility(opacity: MotionValue<number>) {
  return useTransform(opacity, (value) => (value > 0 ? "visible" : "hidden"));
}

export function Hero({
  signedIn,
  container,
  browse,
  unzip,
}: {
  signedIn: boolean;
  container: RefObject<HTMLDivElement | null>;
  browse: () => void;
  unzip: MotionValue<number>;
}) {
  const track = useRef<HTMLDivElement>(null);
  const shift = useTransform(
    unzip,
    [0, 0.1, 0.6, 1],
    ["0%", "1%", "15.5%", "30%"],
  );
  const copyOpacity = useTransform(unzip, [0.03, 0.24], [1, 0]);
  const brandOpacity = useTransform(unzip, [0.27, 0.39], [1, 0]);
  const [active, setActive] = useState(0);
  const [lens, setLens] = useState(1);
  const [playMotion, setPlayMotion] = useState(false);
  const { scrollYProgress } = useScroll({
    container,
    target: track,
    offset: ["start start", "end end"],
  });
  const intro = useTransform(scrollYProgress, [0.02, 0.19], [1, 0]);
  const close = useTransform(scrollYProgress, [0, 0.34], [1, 0], {
    ease: easeInOut,
  });
  const details = useTransform(
    scrollYProgress,
    [0.21, 0.34, 0.56, 0.69],
    [0, 1, 1, 0],
  );
  const fan = useTransform(scrollYProgress, [0.56, 0.9], [0, 1], {
    ease: easeInOut,
  });
  const compare = useTransform(scrollYProgress, [0.75, 0.9], [0, 1]);
  // Allow the arrows and swipe to animate between examples only after the
  // fan settles. During a scroll the transforms must track the finger directly.
  const switchTime = useTransform(fan, (value) =>
    value === 1 ? "420ms" : "0ms",
  );
  const showIntro = useVisibility(intro);
  const showDetails = useVisibility(details);
  const showCompare = useVisibility(compare);
  const current = examples[active];
  const move = (delta: number) =>
    setActive((i) => (i + delta + examples.length) % examples.length);

  // The central phone becomes the annotated Weather screen on the way back.
  useMotionValueEvent(scrollYProgress, "change", (progress) => {
    if (
      (active || lens !== 1) &&
      progress < 0.74 &&
      (playMotion || !prefersStillFrames())
    ) {
      setActive(0);
      setLens(1);
    }
  });

  function jump(event: MouseEvent<HTMLAnchorElement>) {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)
      return;
    event.preventDefault();
    document.getElementById(event.currentTarget.hash.slice(1))?.scrollIntoView({
      behavior: playMotion || !prefersStillFrames() ? "smooth" : "instant",
    });
  }

  return (
    <>
      <div className={styles.introBar}>
        <Header
          signedIn={signedIn}
          onDiscover={browse}
          brandOpacity={brandOpacity}
        />
      </div>
      <motion.div
        id="top"
        className={styles.story}
        data-play={playMotion}
        style={{ x: shift }}
      >
        <div ref={track} className={styles.track}>
          <div id="designs" className={styles.destination} />
          <div id="compare" className={styles.destination} />
          <motion.div
            className={styles.stage}
            style={
              {
                "--intro": intro,
                "--show-intro": showIntro,
                "--close": close,
                "--details": details,
                "--show-details": showDetails,
                "--compare": compare,
                "--show-compare": showCompare,
                "--fan": fan,
                "--switch-time": switchTime,
              } as MotionStyle
            }
          >
            <section className={styles.opening}>
              <motion.div
                className={styles.copy}
                style={{ opacity: copyOpacity }}
              >
                <h1>
                  App design,
                  <br />
                  up close.
                </h1>
                <p>
                  Explore real app screens and save the details that inspire
                  you.
                </p>
                <div className={styles.actions}>
                  <button
                    className={styles.pill}
                    type="button"
                    onClick={browse}
                  >
                    Explore the library <span aria-hidden="true">→</span>
                  </button>
                  <a href="#designs" onClick={jump}>
                    How it works <span aria-hidden="true">↓</span>
                  </a>
                </div>
              </motion.div>
              <div className={styles.still}>
                <Device screen="weather" />
              </div>
              <motion.div
                className={styles.hint}
                style={{ opacity: copyOpacity }}
              >
                <button type="button" onClick={browse}>
                  Drag the zipper to explore <span aria-hidden="true">→</span>
                </button>
                <button
                  type="button"
                  className={styles.enable}
                  onClick={() => {
                    setActive(0);
                    setLens(1);
                    setPlayMotion(!playMotion);
                  }}
                >
                  {playMotion ? "Reduce motion" : "Enable motion"}
                </button>
              </motion.div>
            </section>
            <section className={styles.details}>
              <div className={styles.copy}>
                <h2>
                  Every detail <br />
                  has a purpose.
                </h2>
                <p>Select a detail to look closer.</p>
              </div>
              <div className={styles.still}>
                <Device screen="weather" />
              </div>
              <DetailNotes />
              <a href="#compare" onClick={jump} className={styles.skip}>
                Compare screens ↓
              </a>
            </section>
            <section
              className={styles.showcase}
              aria-label="App design examples"
              onKeyDown={(event) => {
                if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
                  event.preventDefault();
                  move(event.key === "ArrowLeft" ? -1 : 1);
                }
              }}
            >
              <div className={styles.compareTitle}>
                <h2>One problem. Many beautiful solutions.</h2>
                <div
                  className={styles.tabs}
                  role="group"
                  aria-label="Design focus"
                >
                  {lenses.map(({ name, start }, index) => (
                    <button
                      key={name}
                      type="button"
                      aria-pressed={lens === index}
                      onClick={() => {
                        setLens(index);
                        setActive(start);
                      }}
                    >
                      {name}
                    </button>
                  ))}
                </div>
              </div>
              <motion.div
                className={styles.deck}
                onPanEnd={(_, { offset }) => {
                  if (
                    compare.get() === 0 &&
                    (playMotion || !prefersStillFrames())
                  )
                    return;
                  if (Math.abs(offset.x) > Math.max(40, Math.abs(offset.y)))
                    move(offset.x < 0 ? 1 : -1);
                }}
              >
                {examples.map(({ id, alt, color }, index) => {
                  const slot =
                    ((index - active + examples.length + 2) % examples.length) -
                    2;
                  return (
                    <div
                      key={id}
                      className={styles.slide}
                      data-slot={slot}
                      style={
                        {
                          "--slot": slot,
                          "--distance": Math.abs(slot),
                        } as CSSProperties
                      }
                    >
                      <div className={styles.frame}>
                        <Device
                          screen={id}
                          alt={slot === 0 ? alt : ""}
                          preload={id === "weather"}
                        />
                      </div>
                      <div className={styles.legend}>
                        {lens === 1 ? (
                          <span style={{ backgroundColor: color }} />
                        ) : (
                          lenses[lens].details[index]
                        )}
                      </div>
                    </div>
                  );
                })}
              </motion.div>
              <div className={styles.controls}>
                <button
                  type="button"
                  aria-label="Previous design"
                  onClick={() => move(-1)}
                >
                  ←
                </button>
                <span className="sr-only" aria-live="polite">
                  {current.name} {lenses[lens].details[active]}
                </span>
                <button
                  type="button"
                  aria-label="Next design"
                  onClick={() => move(1)}
                >
                  →
                </button>
              </div>
            </section>
          </motion.div>
        </div>
        <Chapters container={container} browse={browse} />
      </motion.div>
    </>
  );
}
