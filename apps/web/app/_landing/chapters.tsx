import {
  motion,
  useScroll,
  useTransform,
  type MotionStyle,
} from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { useRef, useState, type ReactNode, type RefObject } from "react";
import { Device } from "./device";
import styles from "./hero.module.css";
import art from "./chapters.module.css";

type ScrollPanel = RefObject<HTMLDivElement | null>;

function Chapter({
  container,
  children,
  className,
  end = "start start",
}: {
  container: ScrollPanel;
  children: ReactNode;
  className: string;
  end?: "start start" | "end end";
}) {
  const target = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({
    container,
    target,
    offset: ["start end", end],
  });
  const enter = useTransform(scrollYProgress, [0, 0.94], [1, 0]);
  return (
    <motion.section
      ref={target}
      className={`${art.chapter} ${className}`}
      style={{ "--enter": enter } as MotionStyle}
    >
      {children}
    </motion.section>
  );
}

function Bookmark({ saved = false }: { saved?: boolean }) {
  return (
    <svg
      aria-hidden="true"
      width="1.25em"
      height="1.25em"
      viewBox="0 0 24 24"
      fill={saved ? "currentColor" : "none"}
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinejoin="round"
    >
      <path d="M5 21V4q0-1 1-1h12q1 0 1 1v17l-7-5z" />
    </svg>
  );
}

function CollectionDemo({ container }: { container: ScrollPanel }) {
  const [saved, setSaved] = useState(false);
  const [name, setName] = useState("Field notes");
  const [editing, setEditing] = useState(false);
  return (
    <Chapter container={container} className={art.collection}>
      <div className={art.text}>
        <h2>
          Find it. Save it.
          <br />
          Make it yours.
        </h2>
        <p>Save the screens you love in a collection for your next project.</p>
        <button
          type="button"
          className={styles.pill}
          aria-pressed={saved}
          onClick={() => setSaved(!saved)}
        >
          <Bookmark saved={saved} />
          {saved ? "Undo sample save" : "Try saving a screen"}
        </button>
      </div>
      <div
        className={art.folder}
        data-saved={saved}
        role="group"
        aria-label="Sample collection"
      >
        <div className={art.back} />
        <div className={art.leftCard}>
          <Device screen="trail" />
        </div>
        <div className={art.rightCard}>
          <Device screen="books" />
        </div>
        <div className={art.centerCard}>
          <Device screen="weather" />
          <span>
            <Bookmark saved={saved} />
          </span>
        </div>
        <div className={art.front}>
          {editing ? (
            <input
              aria-label="Sample collection name"
              maxLength={24}
              defaultValue={name}
              autoFocus
              onFocus={(event) => event.target.select()}
              onBlur={(event) => {
                setName(event.target.value.trim() || name);
                setEditing(false);
              }}
              onKeyDown={(event) => {
                if (event.key === "Enter") event.currentTarget.blur();
                if (event.key === "Escape") {
                  event.currentTarget.value = name;
                  event.currentTarget.blur();
                }
              }}
            />
          ) : (
            <button
              type="button"
              aria-label={`Rename sample collection ${name}`}
              onClick={() => setEditing(true)}
            >
              <span>{name}</span>
              <svg
                aria-hidden="true"
                width="1em"
                height="1em"
                viewBox="0 0 24 24"
                stroke="currentColor"
                fill="none"
                strokeWidth="1.8"
                strokeLinejoin="round"
              >
                <path d="M3 21l1-5L17 3l4 4L8 20zM14 6l4 4" />
              </svg>
            </button>
          )}
          <small aria-live="polite">{saved ? 3 : 2} screens</small>
        </div>
      </div>
    </Chapter>
  );
}

const audiences = [
  {
    role: "Designers",
    screen: "music",
    description:
      "Study the type, spacing and color behind an interface you love.",
    colors: ["#8cb2bd", "#203b41", "#fbd0bd"],
  },
  {
    role: "Developers",
    screen: "fitness",
    description:
      "See how rings, labels and progress bars work together in a small space.",
    colors: ["#ff255a", "#a9ed0b", "#00e2fd"],
  },
  {
    role: "Founders",
    screen: "books",
    description:
      "See how a familiar cover and a single play button lead people back into a book.",
    colors: ["#fbf7ea", "#817665", "#d8a06c"],
  },
] as const;

function Audiences({ container }: { container: ScrollPanel }) {
  const [index, setIndex] = useState(0);
  const { screen, colors, description } = audiences[index];
  return (
    <Chapter container={container} className={art.creator}>
      <div className={art.text}>
        <h2>
          For the curious.
          <br />
          And the creators.
        </h2>
        <div className={styles.tabs} role="group" aria-label="Perspective">
          {audiences.map(({ role }, i) => (
            <button
              key={role}
              type="button"
              aria-pressed={index === i}
              onClick={() => setIndex(i)}
            >
              {role}
            </button>
          ))}
        </div>
        <p aria-live="polite">{description}</p>
      </div>
      <div className={art.editor} aria-hidden="true" data-example={screen}>
        <div className={art.ghost}>
          <Device screen={screen} />
        </div>
        <div className={art.canvas} key={screen}>
          <Device screen={screen} />
          <div className={art.selection}>
            <div className={art.cutout}>
              <Device screen={screen} />
            </div>
            <i />
            <i />
            <i />
            <i />
            <svg
              viewBox="0 0 22 25"
              width="24"
              fill="black"
              stroke="white"
              strokeWidth="1.5"
            >
              <path d="M2 2l17 13-8 1-5 6z" />
            </svg>
          </div>
        </div>
        <div className={art.palette}>
          {colors.map((color) => (
            <span key={color} style={{ backgroundColor: color }} />
          ))}
        </div>
      </div>
    </Chapter>
  );
}

export function Chapters({
  container,
  browse,
}: {
  container: ScrollPanel;
  browse: () => void;
}) {
  return (
    <>
      <CollectionDemo container={container} />
      <Audiences container={container} />
      <Chapter container={container} className={art.submit}>
        <div className={art.text}>
          <h2>
            Your app could
            <br />
            inspire someone’s
            <br />
            next idea.
          </h2>
          <p>Share your app and the screens you’re proud of.</p>
          <Link className={styles.pill} href="/submit" prefetch={false}>
            Submit your app <span aria-hidden="true">↗</span>
          </Link>
        </div>
        <div className={art.lineup}>
          <div>
            <Device
              screen="lake"
              alt="Lake Blanche Trail details in AllTrails"
            />
          </div>
          <div>
            <Device screen="map" alt="AllTrails weather map" />
          </div>
          <div>
            <Device
              screen="trail"
              alt="AllTrails trail tour with elevation chart"
            />
          </div>
          <Image
            src="/assets/story/alltrails.webp"
            width={400}
            height={400}
            alt="AllTrails"
            unoptimized
          />
        </div>
      </Chapter>
      <Chapter container={container} className={art.finale} end="end end">
        <div className={art.text}>
          <h2>
            Unzip <span>inspiration.</span>
          </h2>
          <p>Your next design idea is waiting.</p>
          <button className={styles.pill} type="button" onClick={browse}>
            Explore the screen library <span aria-hidden="true">→</span>
          </button>
        </div>
        <Image
          src="/assets/screely-autumn-footer-bg-dark.gif"
          width={1920}
          height={720}
          alt=""
          unoptimized
        />
      </Chapter>
    </>
  );
}
