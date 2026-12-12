"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type ReactNode } from "react";
import apps from "./gallery.json";
import styles from "./landing.module.css";

type Listing = (typeof apps)[number];
const featured = "Featured";
const all = "All apps";
const categories = [featured, all, ...new Set(apps.map((app) => app.category))];

function matches(app: Listing, filter: string) {
  return (
    filter === all ||
    (filter === featured ? app.featured : app.category === filter)
  );
}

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

type Props = { brand: ReactNode; navigation: ReactNode; children: ReactNode };

export function Gallery({ brand, navigation, children }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState(featured);
  const [preview, setPreview] = useState<{
    app: Listing;
    initial: number;
  } | null>(null);
  useEffect(() => {
    function focusSearch(event: KeyboardEvent) {
      if (
        event.key !== "/" ||
        event.ctrlKey ||
        event.metaKey ||
        event.altKey ||
        event.target === input.current ||
        document.querySelector("dialog[open]")
      )
        return;
      event.preventDefault();
      input.current?.focus();
    }
    window.addEventListener("keydown", focusSearch);
    return () => window.removeEventListener("keydown", focusSearch);
  }, []);

  const words = query.toLowerCase().trim().split(/\s+/);
  const results = apps.filter((app) => {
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
  const visible = results.filter((app) => matches(app, category));

  function search(value: string) {
    setQuery(value);
    if (!value.trim()) setCategory(featured);
    else if (category === featured) setCategory(all);
  }

  return (
    <>
      <header id="top" className={styles.header}>
        {brand}
        <search className={styles.search}>
          <svg
            aria-hidden="true"
            width="18"
            height="18"
            viewBox="0 0 24 24"
            stroke="currentColor"
            fill="none"
            strokeWidth="2"
            strokeLinecap="round"
          >
            <circle cx="10" cy="10" r="7" />
            <path d="m15.5 15.5 5 5" />
          </svg>
          <input
            ref={input}
            type="search"
            maxLength={120}
            aria-label="Search screenshots"
            placeholder="Search apps, colors or styles"
            value={query}
            onChange={(event) => search(event.target.value)}
          />
          {!query && <kbd aria-hidden="true">/</kbd>}
        </search>
        {navigation}
      </header>
      <main>
        {children}
        <div className={styles.selection}>
          <h2>App Store picks</h2>
          <Link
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
        </div>
        <div
          role="group"
          aria-label="Filter screenshots"
          className={styles.filters}
        >
          {categories.map((label) => (
            <button
              key={label}
              aria-pressed={category === label}
              onClick={() => setCategory(label)}
            >
              {label === featured && (
                <svg
                  aria-hidden="true"
                  width="21"
                  height="21"
                  viewBox="0 0 24 24"
                >
                  <path
                    fill="#ffdc49"
                    stroke="#f3ae19"
                    strokeLinejoin="round"
                    strokeWidth="1.5"
                    d="M12 1.5 15.2 8l7.2 1-5.2 5.1 1.2 7.2-6.4-3.4-6.4 3.4 1.2-7.2L1.6 9l7.2-1Z"
                  />
                </svg>
              )}
              {label}{" "}
              <span aria-hidden="true">
                {results.filter((app) => matches(app, label)).length}
              </span>
            </button>
          ))}
        </div>
        <p className="sr-only" role="status">
          {visible.length} apps shown
        </p>
        {visible.map((app) => (
          <article className={styles.row} key={app.store}>
            <div className={styles.details}>
              <Image src={app.icon} alt="" width={50} height={50} unoptimized />
              <div>
                <h3>{app.title}</h3>
                <p>{app.developer}</p>
                <div className={styles.facts}>
                  <span>{app.category}</span>
                  <svg
                    aria-hidden="true"
                    width="13"
                    height="13"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    strokeLinejoin="round"
                  >
                    <path d="M12 2 15 8l7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1Z" />
                  </svg>
                  <span
                    aria-label={`${app.rating} out of 5, ${app.ratings} ratings`}
                  >
                    {app.rating} (
                    {new Intl.NumberFormat("en-US", {
                      notation: "compact",
                      maximumFractionDigits: 1,
                    }).format(app.ratings)}
                    )
                  </span>
                </div>
                <StoreLink app={app} />
              </div>
            </div>
            <div className={styles.rail}>
              {app.shots.map(({ src, alt }, index) => (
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
              ))}
            </div>
          </article>
        ))}
        {!visible.length && (
          <div className={styles.empty}>
            <h2>No matching apps</h2>
            <button onClick={() => search("")}>Reset filters</button>
          </div>
        )}
      </main>
      {preview && <Viewer {...preview} close={() => setPreview(null)} />}
    </>
  );
}
