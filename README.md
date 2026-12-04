# Walkie site

Static files for Walkie's public website and invite links (GitHub Pages). Plain HTML/CSS and a few lines of vanilla JS: no build step, no frameworks, no trackers, no third-party scripts or fonts. Contains no secrets.

- `index.html`: home page (hero with a CSS-built phone mockup, features, how it works, "Get the app" by email, Android install steps, FAQ).
- `privacy.html`, `terms.html`, `delete-account.html`: legal pages (privacy and terms are needed for the Google sign-in consent screen; the delete page is the Play Store data-deletion URL). Edit their text with care: the store listings point to them.
- `style.css`: the one shared stylesheet. `site.js`: header shadow on scroll and the fade-in of sections (the site works without it; animations are off for people who prefer reduced motion).
- `favicon.svg`, `assets/apple-touch-icon.png`, `assets/og-image.png` (1200×630 link preview).
- `.well-known/assetlinks.json` lets Android open `https://<this host>/invite/<code>` straight in the Walkie app.
- `404.html` / `invite/index.html`: fallback page when the app is not installed (open the app, or install it). Self-contained styles; do not link them to `style.css`.

## Real screenshots (optional, later)

The home page uses a phone mockup drawn in CSS (placeholder names like "Mom" and "Team"), so no images are required. To use real screenshots instead, drop these into `assets/` and ask for the mockup to be swapped:

- `assets/screenshot-home.png`: the home screen (friend grid + talk button), portrait, about 1080×2280, with test accounts only (no real names or photos).
- `assets/screenshot-talking.png` (optional): a message playing / "is talking" state, same size.

Keep each file under about 300 KB (PNG or WebP).

## The install link

"Get the app" asks people to email walkie-help@googlegroups.com. No APK link is published on the site on purpose.
