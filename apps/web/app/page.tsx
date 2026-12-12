import Image from "next/image";
import localFont from "next/font/local";
import Link from "next/link";
import { readSession } from "./_identity/session";
import { seo } from "./_server/seo";
import { FooterArtwork } from "./_landing/footer-artwork";
import { Gallery } from "./_landing/gallery";
import styles from "./_landing/landing.module.css";

const jakarta = localFont({
  src: "./_landing/plus-jakarta-sans.woff2",
  weight: "400 800",
});

const logo = "/assets/main-icon-logo.png";
const home = seo(
  "Screely — App discovery and design inspiration",
  "Explore app screenshots for design ideas. Browse the Screely catalog by category, tag or platform and organize favorite apps into collections.",
  "/",
);
export const metadata = {
  ...home,
  openGraph: { ...home.openGraph, images: [logo] },
  twitter: { ...home.twitter, images: [logo] },
  icons: { icon: logo },
};

function Hero() {
  return (
    <div className={styles.hero}>
      <svg
        className={styles.leaves}
        aria-hidden="true"
        viewBox="0 0 1440 160"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <g id="leaf">
            <path d="M0 0Q2-12 25-8Q18 8 0 0" fill="currentColor" />
            <path
              d="M-4 1Q8-2 16-4"
              fill="none"
              stroke="#bc591a"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </g>
        </defs>
        <use
          href="#leaf"
          transform="translate(241 108) rotate(39)"
          color="#f7a135"
        />
        <use
          href="#leaf"
          transform="translate(357 77) rotate(-5) scale(.65)"
          color="#ffa462"
        />
        <use
          href="#leaf"
          transform="translate(1088 110) rotate(-27) scale(.8)"
          color="#f08b39"
        />
        <use
          href="#leaf"
          transform="translate(1180 55) rotate(55)"
          color="#faaf42"
        />
      </svg>
      <h1>
        Discover apps on{" "}
        <Image src={logo} alt="" width={42} height={42} unoptimized /> Screely.
        <span>
          Find design ideas in{" "}
          <svg
            aria-hidden="true"
            className={styles.storeIcon}
            viewBox="0 0 40 40"
          >
            <defs>
              <linearGradient id="sky" x2="0" y2="1">
                <stop stopColor="#51c6ff" />
                <stop offset="1" stopColor="#0573f7" />
              </linearGradient>
            </defs>
            <rect width="40" height="40" rx="10" fill="url(#sky)" />
            <path
              stroke="white"
              strokeWidth="3.5"
              strokeLinecap="round"
              d="m17 9 3 5m3-5-9 15m-3 5-1 2m13-13 7 13M8 24h13m6 0h5"
            />
          </svg>{" "}
          screenshots.
        </span>
      </h1>
    </div>
  );
}

export default async function Home() {
  const { accessToken, refreshToken } = await readSession();
  const signedIn = Boolean(accessToken || refreshToken);
  return (
    <div className={`${jakarta.className} ${styles.home}`}>
      <Gallery
        brand={
          <Link href="/" className={styles.brand}>
            <Image
              src={logo}
              alt=""
              width={38}
              height={38}
              unoptimized
              loading="eager"
            />
            Screely
          </Link>
        }
        navigation={
          <nav aria-label="Main navigation" className={styles.nav}>
            <Link href="/collections" aria-label="Collections">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M4 6h16a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2ZM5 2h14" />
              </svg>
              <span>Collections</span>
            </Link>
            <Link prefetch={false} href={signedIn ? "/profile" : "/sign-in"}>
              {signedIn ? "Your profile" : "Sign in"}{" "}
              <span aria-hidden="true">↗</span>
            </Link>
          </nav>
        }
      >
        <Hero />
      </Gallery>
      <footer className={styles.footer}>
        <div className={styles.links}>
          <div>
            <strong>Screely</strong>
            <p>
              Save favorite apps from the catalog and organize design references
              into collections.
            </p>
          </div>
          <nav aria-label="Explore">
            <Link href="/apps">Browse apps</Link>
            <Link href="/categories">Categories</Link>
            <Link href="/tags">Tags</Link>
          </nav>
          <nav aria-label="Your library">
            <Link href="/dashboard/favorites" prefetch={false}>
              Favorites
            </Link>
            <Link href="/dashboard/collections" prefetch={false}>
              My collections
            </Link>
            <Link href="/submit" prefetch={false}>
              Submit an app
            </Link>
          </nav>
        </div>
        <FooterArtwork />
        <div className={styles.credits}>
          <span>© {new Date().getFullYear()} Screely</span>
          <span>
            App icons and screenshots belong to their respective developers.
          </span>
          <a href="#top">Back to top ↑</a>
        </div>
      </footer>
    </div>
  );
}
