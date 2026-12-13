import Image from "next/image";
import Link from "next/link";
import { jakarta } from "../_landing/font";
import { plans } from "../_sponsor/cards";
import styles from "./pricing.module.css";

export const dynamic = "force-dynamic";
export const metadata = { title: "Sponsorship pricing · Screely" };

export default async function Pricing({ searchParams }: PageProps<"/pricing">) {
  const [prices, { theme }] = await Promise.all([plans(), searchParams]);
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
          Put your app in front of people exploring the{" "}
          <Link href="/apps">Screely catalog</Link>. Three sponsored spots
          rotate among up to nine apps.
        </p>
        {prices.length ? (
          <>
            <div className={styles.tiers}>
              {prices.map(({ plan, cents, weight, currency }) => (
                <article data-plan={plan} key={plan}>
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
                  <h2>{plan}</h2>
                  <p className={styles.amount}>
                    <strong>
                      {"$"}
                      {cents / 100}
                    </strong>{" "}
                    {currency} / reserved month
                  </p>
                  <p className={styles.weight}>Rotation weight {weight}×</p>
                </article>
              ))}
            </div>
            <p className={styles.note}>
              Higher weights improve the odds of appearing and being shown
              first. Positions and impression counts vary.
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
            <h2>What’s included</h2>
            <p>
              Every plan includes a custom headline, one approved screenshot and
              the same impression and click reports.
            </p>
          </div>
          <div>
            <h2>When you pay</h2>
            <p>
              Each booking covers one calendar month. You have 24 hours to
              complete test checkout after reserving a spot. Renew manually by
              booking another month.
            </p>
          </div>
        </section>
      </main>
    </div>
  );
}
