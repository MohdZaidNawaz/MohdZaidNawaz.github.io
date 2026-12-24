# Walkie site

Static files for Walkie's public website and invite links (GitHub Pages). Plain HTML/CSS and a few lines of vanilla JS: no build step, no frameworks, no trackers, no third-party scripts or fonts. Contains no secrets.

- `index.html`: home page (hero with a CSS-built phone mockup, features, how it works, "Get the app" by email, Android install steps, FAQ).
- `guide.html`: "How to use Walkie" (install + battery tips per brand, set up, add friends, talk, listen, groups and channels, Quiet/mute/block, updates, delete account, troubleshooting). Each section has a CSS-only illustration (`.il-*` in `style.css`). Linked from the header, the hero ("See how it works") and every footer. The app's Settings → Help and tutorial → "Open the online guide" opens it, so keep the file name.
- `privacy.html`, `terms.html`, `delete-account.html`: legal pages (privacy and terms are needed for the Google sign-in consent screen; the delete page is the Play Store data-deletion URL). Edit their text with care: the store listings point to them.
- `style.css`: the one shared stylesheet. `site.js`: header shadow on scroll, the fade-in of sections, closing the phone menu, and the press-and-hold try-out on the home page's phone (an animation only; it never uses the microphone). The site works without it; animations are off for people who prefer reduced motion.
- `favicon.svg`, `assets/apple-touch-icon.png`, `assets/og-image.png` (1200×630 link preview).
- `.well-known/assetlinks.json` lets Android open `https://<this host>/invite/<code>` straight in the Walkie app.
- `404.html` and `invite/index.html`: **the same file twice** (edit one, copy it over the other). `/invite/<code>` shows the invite (open the app, install it, copy the code); any other unknown address shows "page not found". Self-contained styles; do not link them to `style.css`.
- `install/index.html`: the one install address to send people, `/install/`. Not indexed and not linked from the home page. It reads `app/latest.json`.

## Real screenshots (optional, later)

The home page uses a phone mockup drawn in CSS (placeholder names like "Mom" and "Team"), so no images are required. To use real screenshots instead, drop these into `assets/` and ask for the mockup to be swapped:

- `assets/screenshot-home.png`: the home screen (friend grid + talk button), portrait, about 1080×2280, with test accounts only (no real names or photos).
- `assets/screenshot-talking.png` (optional): a message playing / "is talking" state, same size.

Keep each file under about 300 KB (PNG or WebP).

## The install link

"Get the app" on the home page asks people to email walkie-help@googlegroups.com. The answer is always the same address: `https://mohdzaidnawaz.github.io/install/`.

Never send or publish an expo.dev build link: Expo deletes builds after about two weeks and the link then says "Something went wrong".

`app/latest.json` drives both the install page and the app's "New version available" banner:

- `versionCode`: the app shows the banner when its own number is lower. Raise it only for a build people really have to install.
- `url`: what the banner's "Get it" opens. Always `https://mohdzaidnawaz.github.io/install/`.
- `apk` (optional): a permanent https address of the APK file (a GitHub Release asset, not expo.dev). With it, `/install/` shows a Download button; without it, it asks people to email.
- `notes`: one short line shown next to the version.

## The demo video

`assets/demo.mp4` (1080×1080, 30 fps, H.264 + AAC, about 36 s, about 1.3 MB) and its poster `assets/demo-poster.jpg` are shown in the guide's "Watch the demo" section and under "How it works" on the home page. Plain `<video>` tags: no YouTube, no embeds, no trackers, no autoplay. Captions are burned into the picture, so it works muted.

It is an animation, not a screen recording: generic names only (Sam, Bestie, Mom, Team, # Squad), no real accounts. Everything that makes it lives in `tools/demo/`:

- `narration.json`: the 8 narration lines, the Windows voice and its speed.
- `tts.ps1`: makes `out/voice/line1.wav … line8.wav` with Windows' built-in offline text-to-speech (System.Speech; installed voices here: Microsoft David Desktop (used) / Zira Desktop). No online service, no keys.
- `demo.html`: the animation. Every frame is a pure function of the time, so the render is exact. Open it in a browser with `?preview` to watch it play live (rough timing).
- `render.mjs`: finds the phrases in each voice line (ffmpeg silence detection), shortens long pauses, times the scenes to the voice, mixes in the app's own sounds (`sfx/walkie_start.wav` when the button goes down, `sfx/walkie_roger.wav` on send), renders every frame in headless Microsoft Edge (playwright-core, uses the Edge already on Windows) and encodes with ffmpeg (`ffmpeg-static`, `-preset veryfast`, `+faststart`). The poster is the logo frame.

### Re-render it

```
cd tools/demo
npm install            # once; node_modules/ and out/ are git-ignored
npm run build          # voice + video  (or: npm run voice, then npm run render)
node render.mjs --stills   # optional: key frames to out/stills/ for a quick look
```

Then commit `assets/demo.mp4` and `assets/demo-poster.jpg`. If the length changes a lot, update "36 seconds" in `guide.html` and `index.html`.

### Narration (re-record it in your own voice)

1. "This is Walkie. A walkie-talkie for you and your friends."
2. "Tap a friend… then hold the yellow button and talk."
3. "Let go, and it's sent."
4. "On their side, the phone is locked… and your voice plays out loud. Instantly."
5. "Busy? Turn on Quiet mode, and messages wait silently."
6. "Make groups and channels for your whole squad."
7. "Clips disappear after 24 hours. No ads. No tracking."
8. "Walkie. Hold to talk."

To use your own voice: record each line as a separate file named `line1.wav` … `line8.wav` (any sample rate, mono or stereo; a quiet room; leave a short pause where the line has a comma or "…", because the scenes are timed to those pauses: line 2 "then hold", line 4 "the phone is locked" / "and your voice plays", line 5 "Turn on Quiet mode" / "and messages wait", line 7's three sentences, line 8 "Hold to talk"). Put them in one folder (not in git), then:

```
cd tools/demo
node render.mjs --voice="C:/path/to/my-voice"            # add --noise=-35 if there is background hiss
```

The pictures re-time themselves to your recording. To change the words, edit `narration.json` (captions come from there) and re-record.
