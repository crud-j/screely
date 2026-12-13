# Screely introduction — 2026-12-13

**Created:** 2026-12-13 04:11 (Asia/Manila) · **Last updated:** 2026-12-13 04:29 (Asia/Manila)

**Status:** [Implemented locally](../12-change-records/2026-12-13_0429_landing-story.md). The owner approved the seven desktop frames, responsive scroll motion and real iPhone screen references.

## Scope and behavior

Extend the black side of the [zipper design](TDD_LANDING_ZIPPER_2026-12-13.md). Leave the khaki library, account routes and independent panel positions intact. Keep the zipper above the story at every scroll position.

1. Open on an angled, enlarged Weather phone. Offer direct library access and a link to the walkthrough.
2. Straighten that same phone and position selectable notes over real weather information.
3. Expand into five examples with design lenses, swipe and keyboard controls.
4. Demonstrate saving a screen and renaming a sample collection. Keep this example in memory. Catalog collections still store apps.
5. Show designers, developers and founders three views of the design process.
6. Fan out three AllTrails screens and link to the existing submission route.
7. Reveal the supplied dark autumn artwork and let the visitor open the library.

## Implementation and constraints

Drive the shared phone and entrances from Framer Motion values in the introduction scroll container. Keep native vertical scrolling. Provide stacked, stationary frames for reduced motion and preserve the existing footer GIF policy. Scale devices by the [iPhone 16 Pro Max enclosure](https://support.apple.com/en-us/121032) ratio of 77.6 to 163. A browser cannot guarantee a physical size in millimeters. Zoom the first shot and use perspective for the editorial views. Use CSS clipping to remove promotional margins without stretching the images. Align the notes to the Cupertino forecast in place of the concept illustration.

## App Store references

Local files in `apps/web/public/assets/story` are unmodified WebP assets served by Apple. Attribution remains with each publisher. Review reuse rights before public distribution.

- [alltrails.webp](https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/7d/3b/a3/7d3ba399-35e9-b210-042c-cec1e6f17e83/Placeholder.mill/400x400Icon.ApSiOS01-75.webp) from the [App Store listing](https://apps.apple.com/us/app/alltrails-hike-bike-run/id405075943)
- [weather.webp](https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/cc/32/f3/cc32f3d4-1dc8-16c4-e806-92e515fe2b77/iPhone-Location-1320x2868.png/1320x2868bb.webp) from the [App Store listing](https://apps.apple.com/us/app/weather/id1069513131)
- [music.webp](https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/aa/03/6a/aa036a63-fd12-711a-1b56-91954f202b90/iPhone6p9-iOS27-USEN-Music-Wrapper4.png/900x1950bb.webp) from the [App Store listing](https://apps.apple.com/us/app/apple-music/id1108187390)
- [books.webp](https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/5a/d7/44/5ad74478-dffd-3601-541a-570d4aced371/Books-iPhone6p9-RaveB-USEN-Wrapper2.png/900x1950bb.webp) from the [App Store listing](https://apps.apple.com/us/app/apple-books/id364709193)
- [fitness.webp](https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/a0/e0/ad/a0e0ad1b-f65e-9134-9b7d-dca428d14346/Fitness-iPhone6p9-LuckC-USEN-Wrapper1.png/900x1950bb.webp) from the [App Store listing](https://apps.apple.com/us/app/fitness/id1208224953)
- [map.webp](https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/20/dd/a5/20dda5f4-622f-a626-20cb-3aacee01c377/AT-2025rebrand-Organic-iOS-1290-x-2796-EN-US-s5.jpg/900x1950bb.webp) from the [App Store listing](https://apps.apple.com/us/app/alltrails-hike-bike-run/id405075943)
- [trail.webp](https://is1-ssl.mzstatic.com/image/thumb/PurpleSource211/v4/1c/65/e0/1c65e0e5-6b79-3049-b849-e73ce7bcd2fa/AT-2025rebrand-Organic-iOS-1290-x-2796-EN-US-s4.jpg/900x1950bb.webp) from the [App Store listing](https://apps.apple.com/us/app/alltrails-hike-bike-run/id405075943)
- [lake.webp](https://is1-ssl.mzstatic.com/image/thumb/PurpleSource221/v4/b6/38/72/b6387285-aeed-4739-4be5-5f4ad4b93199/AT-2025rebrand-Organic-iOS-1290-x-2796-EN-US-s3.jpg/900x1950bb.webp) from the [App Store listing](https://apps.apple.com/us/app/alltrails-hike-bike-run/id405075943)

## Verification and rollback

Follow [homepage QA](../08-testing/LANDING_HERO_QA_2026-12-13.md) for layout, controls, gestures, reduced motion and library isolation. Run the web checks, production build, OpenNext build and local Worker smoke test. No dependency, schema, authentication or API change is needed. Roll back the introduction components, styles, screen assets and homepage tests together to restore the previous three-column explanation.
