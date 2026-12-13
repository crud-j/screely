"use client";

import Image from "next/image";
import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type RefObject,
} from "react";
import apps from "./gallery.json";
import styles from "./landing.module.css";

type Listing = (typeof apps)[number];
const featured = "Featured";
const all = "All apps";
const savedOnly = "Saved";
const bookmarks = "screely.library.bookmarks";
const primary = [
  "Productivity",
  "Mindfulness",
  "Photo & Video",
  "Travel",
  "Health & Fitness",
];
const other = [
  featured,
  ...new Set(
    apps.map((app) => app.category).filter((c) => !primary.includes(c)),
  ),
];
const orderedApps = [...apps].sort(
  (a, b) => (a.gridOrder ?? apps.length) - (b.gridOrder ?? apps.length),
);

function StoreLink({ app }: { app: Listing }) {
  return (
    <a
      href={app.store}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`View ${app.title} on the App Store`}
    >
      App Store <span aria-hidden="true">↗</span>
    </a>
  );
}

function Viewer({
  app,
  initial,
  close,
}: {
  app: Listing;
  initial: number;
  close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [index, setIndex] = useState(initial);
  const total = app.shots.length;
  const move = (step: number) => setIndex((i) => (i + total + step) % total);
  useEffect(() => {
    dialog.current?.showModal();
  }, []);

  return (
    <dialog
      aria-label={app.title}
      className={styles.viewer}
      ref={dialog}
      onClose={close}
      onClick={(event) => {
        if (event.target === event.currentTarget) dialog.current?.close();
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowRight") move(1);
        if (event.key === "ArrowLeft") move(-1);
      }}
    >
      <button
        aria-label="Close preview"
        onClick={() => dialog.current?.close()}
      >
        ×
      </button>
      <Image
        unoptimized
        src={app.shots[index].src}
        width={600}
        height={1300}
        alt={`${app.title} screenshot ${index + 1} — ${app.shots[index].alt}`}
      />
      <div>
        <button aria-label="Previous screenshot" onClick={() => move(-1)}>
          ←
        </button>
        <span aria-live="polite">
          {index + 1} / {total}
        </span>
        <button aria-label="Next screenshot" onClick={() => move(1)}>
          →
        </button>
      </div>
    </dialog>
  );
}

function Search({
  input,
  query,
  search,
}: {
  input: RefObject<HTMLInputElement | null>;
  query: string;
  search: (value: string) => void;
}) {
  const label = "Search apps, colors, or styles";
  return (
    <form
      role="search"
      aria-label={label}
      className={styles.search}
      onSubmit={(event) => {
        event.preventDefault();
        document
          .getElementById("screen-results")
          ?.focus({ preventScroll: true });
      }}
    >
      <svg
        aria-hidden="true"
        width="22"
        height="22"
        viewBox="0 0 24 24"
        stroke="currentColor"
        fill="none"
        strokeWidth="1.7"
        strokeLinecap="round"
      >
        <circle cx="10" cy="10" r="8" />
        <path d="m16 16 6 6" />
      </svg>
      <input
        ref={input}
        type="search"
        maxLength={120}
        aria-label={label}
        placeholder={label}
        value={query}
        onChange={(event) => search(event.target.value)}
      />
      {query ? (
        <button type="submit" aria-label="Show results">
          →
        </button>
      ) : (
        <kbd aria-hidden="true">/</kbd>
      )}
    </form>
  );
}

function readBookmarks() {
  try {
    return localStorage.getItem(bookmarks);
  } catch {
    return null;
  }
}

function subscribeBookmarks(refresh: () => void) {
  window.addEventListener("storage", refresh);
  window.addEventListener(bookmarks, refresh);
  return () => {
    window.removeEventListener("storage", refresh);
    window.removeEventListener(bookmarks, refresh);
  };
}

function savedApps(raw: string | null): string[] {
  try {
    const stored: unknown = JSON.parse(raw ?? "[]");
    if (Array.isArray(stored))
      return apps.map((app) => app.store).filter((url) => stored.includes(url));
  } catch {
    // A malformed browser value should not prevent browsing.
  }
  return [];
}

export function Gallery({
  input,
}: {
  input: RefObject<HTMLInputElement | null>;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState(all);
  const [list, setList] = useState(false);
  const stored = useSyncExternalStore(
    subscribeBookmarks,
    readBookmarks,
    () => null,
  );
  const [temporary, setTemporary] = useState<string[] | null>(null);
  const saved = temporary ?? savedApps(stored);
  const [preview, setPreview] = useState<{
    app: Listing;
    initial: number;
  } | null>(null);

  function toggleBookmark(url: string) {
    const next = saved.includes(url)
      ? saved.filter((entry) => entry !== url)
      : [...saved, url];
    try {
      localStorage.setItem(bookmarks, JSON.stringify(next));
      setTemporary(null);
      window.dispatchEvent(new Event(bookmarks));
    } catch {
      setTemporary(next);
    }
  }

  const words = query.toLowerCase().trim().split(/\s+/);
  const visible = orderedApps.filter((app) => {
    if (category === savedOnly && !saved.includes(app.store)) return false;
    if (category === featured && !app.featured) return false;
    if (![all, featured, savedOnly, app.category].includes(category))
      return false;
    const text = [
      app.title,
      app.developer,
      app.category,
      app.keywords,
      ...app.shots.map((shot) => shot.alt),
    ]
      .join(" ")
      .toLowerCase();
    return words.every((word) => text.includes(word));
  });

  return (
    <div className={styles.gallery}>
      <div className={styles.selection}>
        <h1>Screen library</h1>
        <Search input={input} query={query} search={setQuery} />
      </div>
      <div className={styles.toolbar}>
        <select
          className={styles.mobileFilter}
          aria-label="Filter screenshots"
          value={category}
          onChange={(event) => setCategory(event.target.value)}
        >
          {[all, savedOnly, ...primary, ...other].map((label) => (
            <option key={label}>{label}</option>
          ))}
        </select>
        <div
          role="group"
          aria-label="Filter screenshots"
          className={styles.filters}
        >
          {[all, ...primary].map((label) => (
            <button
              key={label}
              aria-pressed={category === label}
              onClick={() => setCategory(label)}
            >
              {label}
            </button>
          ))}
          <select
            aria-label="More categories"
            value={other.includes(category) ? category : ""}
            onChange={(event) => setCategory(event.target.value)}
          >
            <option disabled value="">
              More
            </option>
            {other.map((label) => (
              <option key={label}>{label}</option>
            ))}
          </select>
          <button
            aria-pressed={category === savedOnly}
            onClick={() => setCategory(savedOnly)}
          >
            Saved{saved.length > 0 && ` (${saved.length})`}
          </button>
        </div>
        <div role="group" aria-label="Layout" className={styles.layout}>
          <button
            aria-label="Grid view"
            aria-pressed={!list}
            onClick={() => setList(false)}
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 20 20"
              fill="currentColor"
              aria-hidden="true"
            >
              <rect x="1" y="1" width="8" height="8" rx="2" />
              <rect x="11" y="1" width="8" height="8" rx="2" />
              <rect x="1" y="11" width="8" height="8" rx="2" />
              <rect x="11" y="11" width="8" height="8" rx="2" />
            </svg>
          </button>
          <button
            aria-label="List view"
            aria-pressed={list}
            onClick={() => setList(true)}
          >
            <svg
              width="22"
              height="22"
              viewBox="0 0 20 20"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden="true"
            >
              <path d="M1 4h2m2 0h14M1 10h2m2 0h14M1 16h2m2 0h14" />
            </svg>
          </button>
        </div>
      </div>
      <p className="sr-only" role="status">
        {visible.length} apps shown
      </p>
      {(category === savedOnly || (temporary && saved.length > 0)) && (
        <p className={styles.notice}>
          {temporary
            ? "Bookmarks are available in this tab until you reload."
            : "These bookmarks are saved on this device."}
        </p>
      )}
      <div
        id="screen-results"
        className={styles.results}
        data-list={list}
        tabIndex={-1}
      >
        {visible.map((app) => {
          const marked = saved.includes(app.store);
          return (
            <article className={styles.row} key={app.store}>
              <div className={styles.details}>
                <Image
                  src={app.icon}
                  alt=""
                  width={60}
                  height={60}
                  unoptimized
                />
                <div>
                  <h2>
                    <a
                      href={app.store}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={`View ${app.title} on the App Store`}
                    >
                      {app.title}
                    </a>
                  </h2>
                  <p>
                    {app.category} · {app.shots.length} screens
                  </p>
                  {list && (
                    <>
                      <p>{app.developer}</p>
                      <p
                        aria-label={`${app.rating} out of 5, ${app.ratings} ratings`}
                      >
                        ☆ {app.rating} ({app.ratings.toLocaleString("en-US")})
                      </p>
                      <StoreLink app={app} />
                    </>
                  )}
                </div>
                <button
                  className={styles.bookmark}
                  aria-pressed={marked}
                  onClick={() => toggleBookmark(app.store)}
                  aria-label={`Bookmark ${app.title} on this device`}
                  title={marked ? "Remove bookmark" : "Save on this device"}
                >
                  <svg
                    aria-hidden="true"
                    width="23"
                    height="28"
                    viewBox="0 0 24 28"
                    fill={marked ? "currentColor" : "none"}
                    stroke="currentColor"
                    strokeWidth="1.9"
                    strokeLinejoin="round"
                  >
                    <path d="M3 26V4a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v22l-9-7Z" />
                  </svg>
                </button>
              </div>
              <div className={styles.rail}>
                {app.shots.map(({ src, alt }, index) => {
                  if (
                    !list &&
                    !(app.previewScreens ?? [1, 2, 3]).includes(index + 1)
                  )
                    return null;
                  return (
                    <button
                      key={src}
                      aria-label={`Preview ${app.title} screenshot ${index + 1} — ${alt}`}
                      onClick={() => setPreview({ app, initial: index })}
                    >
                      <Image
                        unoptimized
                        src={src}
                        width={600}
                        height={1300}
                        alt=""
                      />
                    </button>
                  );
                })}
              </div>
              {!list && (
                <button
                  className={styles.view}
                  onClick={() => setPreview({ app, initial: 0 })}
                  aria-label={`View all ${app.shots.length} screenshots of ${app.title}`}
                >
                  View all {app.shots.length} <span aria-hidden="true">→</span>
                </button>
              )}
            </article>
          );
        })}
      </div>
      {!visible.length && (
        <div className={styles.empty}>
          <h2>
            {category === savedOnly && !saved.length
              ? "No saved apps yet"
              : "No matching apps"}
          </h2>
          <button
            onClick={() => {
              setQuery("");
              setCategory(all);
            }}
          >
            Reset filters
          </button>
        </div>
      )}
      <Link
        className={styles.catalog}
        prefetch={false}
        href={
          query.trim()
            ? { pathname: "/apps", query: { q: query.trim() } }
            : "/apps"
        }
      >
        {query.trim() ? "Search the catalog" : "Explore the catalog"}{" "}
        <span aria-hidden="true">→</span>
      </Link>
      {preview && <Viewer {...preview} close={() => setPreview(null)} />}
    </div>
  );
}
