# Walkie site

Static files for Walkie's public website and invite links (GitHub Pages). Plain HTML/CSS and a few lines of vanilla JS: no build step, no frameworks, no trackers, no third-party scripts or fonts. Contains no secrets.

- `index.html`: home page (hero with a CSS-built phone mockup, features, how it works, "Get the app" by email, Android install steps, FAQ).
- `guide.html`: "How to use Walkie" (install + battery tips per brand, set up, add friends, talk, listen, groups and channels, Quiet/mute/block, updates, delete account, troubleshooting). Each section has a CSS-only illustration (`.il-*` in `style.css`). Linked from the header, the hero ("See how it works") and every footer. The app's Settings → Help and tutorial → "Open the online guide" opens it, so keep the file name.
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

## The demo video (guide page)

`guide.html` has a "Watch the demo" spot with a plain `<video>` tag (no YouTube, no embeds, no trackers). Until a video exists it shows a "Demo coming soon" card (`site.js` notices the missing file).

To add it:

1. Record the screen on two phones (test accounts only: no real names, photos or numbers). Keep it short (20–40 s), portrait.
2. Export as **MP4 (H.264 video, AAC audio)**, 720×1280 or 1080×1920, ideally **under 10 MB** (GitHub Pages serves every byte to every visitor; files over 100 MB are rejected by GitHub).
   With ffmpeg: `ffmpeg -i input.mov -vf "scale=720:-2" -c:v libx264 -crf 26 -preset slow -c:a aac -b:a 96k -movflags +faststart assets/demo.mp4`
3. Save it as **`assets/demo.mp4`**. That's all the page needs.
4. Optional: replace the poster (the still image shown before playing). Either overwrite `assets/demo-poster.svg`, or add `assets/demo-poster.jpg` (720×1280, under 150 KB) and change `poster="/assets/demo-poster.svg"` in `guide.html` to the `.jpg`.
   With ffmpeg: `ffmpeg -ss 2 -i assets/demo.mp4 -frames:v 1 -q:v 4 assets/demo-poster.jpg`
5. Commit and push. Check https://mohdzaidnawaz.github.io/guide.html#demo: the video plays inline, and the "coming soon" card is gone.
