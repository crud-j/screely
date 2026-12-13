import localFont from "next/font/local";
import Link from "next/link";
import { readSession } from "./_identity/session";
import { seo } from "./_server/seo";
import { Landing } from "./_landing/zipper";
import Image from "next/image";
import styles from "./_landing/landing.module.css";

const jakarta = localFont({
  src: "./_landing/plus-jakarta-sans.woff2",
  weight: "400 800",
});

const logo = "/assets/icons/Screely-Electric-Blue.png";
const home = seo(
  "Screely — App discovery and design inspiration",
  "Explore app screenshots for design ideas. Browse the Screely catalog by category, tag or platform and organize favorite apps into collections.",
  "/",
);
export const metadata = {
  ...home,
  openGraph: { ...home.openGraph, images: [logo] },
  twitter: { ...home.twitter, images: [logo] },
};

export default async function Home() {
  const { accessToken, refreshToken } = await readSession();
  const signedIn = Boolean(accessToken || refreshToken);
  return (
    <div className={`${jakarta.className} ${styles.home}`}>
      <Landing
        signedIn={signedIn}
        introFooter={<Footer dark />}
        libraryFooter={<Footer />}
      />
    </div>
  );
}

function Footer({ dark = false }: { dark?: boolean }) {
  return (
    <footer className={styles.footer} data-dark={dark}>
      {!dark && (
        <>
          <div className={styles.links}>
            <div>
              <strong>Screely</strong>
              <p>
                Save favorite apps from the catalog and organize design
                references into collections.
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
          <Image
            className={styles.art}
            aria-hidden="true"
            alt=""
            unoptimized
            width={1920}
            height={720}
            src="/assets/screely-autumn-footer-bg.gif"
          />
        </>
      )}
      <div className={styles.credits}>
        <span>© {new Date().getFullYear()} Screely</span>
        <span>
          App icons and screenshots belong to their respective developers.
        </span>
        <a href={dark ? "#top" : "#discover"}>Back to top ↑</a>
      </div>
    </footer>
  );
}
