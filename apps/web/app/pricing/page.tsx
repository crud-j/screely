import Image from "next/image";
import Link from "next/link";
import { jakarta } from "../_landing/font";
import { plans } from "../_sponsor/cards";
import styles from "./pricing.module.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Sponsorship pricing · Screely" };

const planGuide: Record<string, string> = {
  Silver: "For a first campaign on a budget.",
  Gold: "For a launch or a major update.",
  Diamond: "For your biggest campaign.",
};

const benefits = [
  "First-page catalog rotation",
  "Your own headline",
  "One approved app screenshot",
  "Impressions, clicks and click rate",
  "7-day priority renewal window",
];

export default async function Pricing({ searchParams }: PageProps<"/pricing">) {
  const [prices, { theme }] = await Promise.all([plans(), searchParams]);
  const silverWeight = prices.find(({ plan }) => plan === "Silver")?.weight;
  const dark = theme === "dark";
  const back = dark ? "/" : "/#discover";
  return (
    <div
      className={`${jakarta.className} ${styles.page}`}
      data-theme={dark ? "dark" : "light"}
    >
      <header>
        <Link href={back} className={styles.brand}>
          <Image
            src={
              dark
                ? "/assets/icons/Screely-Electric-Blue-160.png"
                : "/assets/icons/Screely-Indigo-160.png"
            }
            width={40}
            height={40}
            unoptimized
            alt=""
          />
          Screely
        </Link>
        <Link href="/apps">
          View catalog <span aria-hidden="true">↗</span>
        </Link>
      </header>
      <main>
        <h1>Sponsor your app.</h1>
        <p className={styles.lede}>
          Get discovered on the first page of the{" "}
          <Link href="/apps">Screely catalog</Link>. Three sponsored spots
          rotate among up to nine apps.
        </p>
        {prices.length ? (
          <>
            <div className={styles.tiers}>
              {prices.map(({ plan, cents, weight, currency }) => (
                <article data-plan={plan} key={plan} aria-labelledby={plan}>
                  <div className={styles.topline}>
                    <div className={styles.screens} aria-hidden="true">
                      {Array.from({ length: weight }, (_, i) => (
                        <i
                          key={i}
                          style={{
                            transform: `translateX(${i * 12}px) rotate(${-14 + i * 8}deg)`,
                          }}
                        />
                      ))}
                    </div>
                    <p className={styles.weight}>
                      Rotation weight <strong>{weight}×</strong>
                    </p>
                  </div>
                  <h2 id={plan}>{plan}</h2>
                  <p className={styles.guide}>{planGuide[plan]}</p>
                  <p className={styles.amount}>
                    <strong>
                      {"$"}
                      {cents / 100}
                    </strong>{" "}
                    <span>{currency} / reserved month</span>
                  </p>
                  <ul
                    className={styles.benefits}
                    aria-label={`Included with ${plan}`}
                    role="list"
                  >
                    {[
                      plan === "Silver" || !silverWeight
                        ? "Standard rotation weight"
                        : `${weight / silverWeight}× Silver’s chance to appear first`,
                      ...benefits,
                    ].map((benefit) => (
                      <li key={benefit}>
                        <svg
                          aria-hidden="true"
                          viewBox="0 0 20 20"
                          width="20"
                          height="20"
                        >
                          <path
                            d="m5.5 10 3 3 6-6"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                        {benefit}
                      </li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
            <p className={styles.note}>
              Comparisons are for apps in the same rotation. No plan guarantees
              a position or number of views.
            </p>
            <div className={styles.action}>
              <Link href="/dashboard/sponsorships/new">
                Choose a verified app <span aria-hidden="true">→</span>
              </Link>
              <p>Simulated payments only. No real charges.</p>
            </div>
          </>
        ) : (
          <p role="alert">
            Plans unavailable.{" "}
            <a href={dark ? "/pricing?theme=dark" : "/pricing"}>Try again</a>
          </p>
        )}
        <section aria-label="Sponsorship details">
          <div>
            <h2>How rotation works</h2>
            <p>
              Each time someone opens the catalog without filters, Screely picks
              up to three different apps, one spot at a time. A higher weight
              improves your chances at each spot. Track results in your private
              campaign report.
            </p>
          </div>
          <div>
            <h2>Booking and renewal</h2>
            <p>
              Each booking covers one calendar month. Complete test checkout
              within 24 hours of reserving a spot. Renew manually by booking
              another month. Priority opens eight days before your term ends and
              closes one day before.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
