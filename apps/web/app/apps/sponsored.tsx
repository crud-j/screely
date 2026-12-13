"use client";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

type Promotion = {
  name: string;
  slug: string;
  image: string;
  alt: string;
  headline: string;
  reference: string;
};
function record(reference: string, kind: "click" | "impression") {
  void fetch("/api/sponsored", {
    method: "POST",
    credentials: "omit",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ reference, kind }),
    keepalive: true,
  }).catch(() => {});
}
function PromotionCard({ card }: { card: Promotion }) {
  const link = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    const target = link.current;
    if (!target || !window.IntersectionObserver) return;
    let timer: number | undefined,
      visible = false;
    function update() {
      window.clearTimeout(timer);
      if (visible && !document.hidden)
        timer = window.setTimeout(() => {
          record(card.reference, "impression");
          observer.disconnect();
          document.removeEventListener("visibilitychange", update);
        }, 1000);
    }
    const observer = new IntersectionObserver(
      (entries) => {
        visible = entries[entries.length - 1].intersectionRatio >= 0.5;
        update();
      },
      { threshold: [0.5] },
    );
    observer.observe(target);
    document.addEventListener("visibilitychange", update);
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, [card.reference]);
  return (
    <Link
      ref={link}
      href={"/apps/" + card.slug}
      prefetch={false}
      onClick={() => record(card.reference, "click")}
      className="group grid min-w-0 grid-cols-[1fr_5rem] items-center gap-4 overflow-hidden rounded-2xl border border-amber-900/15 bg-[#faf3e7] p-4 text-slate-950 transition hover:border-amber-900/50 focus-visible:outline-2"
    >
      <div className="min-w-0 break-words">
        <span className="text-xs font-semibold tracking-wide text-amber-900">
          Sponsored
        </span>
        <h2 className="mt-3 text-lg font-semibold tracking-tight group-hover:underline">
          {card.name}
        </h2>
        <p className="mt-1 text-sm leading-5">{card.headline}</p>
      </div>
      <Image
        unoptimized
        src={"/media/" + card.image + "?thumb=1"}
        alt={card.alt}
        width={80}
        height={160}
        className="h-40 w-20 rounded-lg object-contain"
      />
    </Link>
  );
}
export function Sponsored() {
  const [cards, setCards] = useState<Promotion[]>([]);
  useEffect(() => {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), 2500);
    fetch("/api/sponsored", {
      signal: controller.signal,
      cache: "no-store",
      credentials: "omit",
    })
      .then((r) => (r.ok ? r.json() : []))
      .then((items) => {
        if (Array.isArray(items) && !controller.signal.aborted) setCards(items);
      })
      .catch(() => {})
      .finally(() => clearTimeout(timer));
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, []);
  if (!cards.length) return null;
  return (
    <section
      aria-label="Sponsored apps"
      className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3"
    >
      {cards.map((card) => (
        <PromotionCard key={card.slug} card={card} />
      ))}
    </section>
  );
}
