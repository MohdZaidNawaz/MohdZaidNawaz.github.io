// Walkie demo video: renders ../../assets/demo.mp4 and ../../assets/demo-poster.jpg.
// Voice: out/voice/line*.wav from tts.ps1 (npm run voice), or your own recordings with
//   node render.mjs --voice=<folder with line1.wav .. line8.wav> [--noise=-35]
// --stills saves key frames to out/stills/ instead of rendering. See ../../README.md.
import { spawn, spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import ffmpegPath from 'ffmpeg-static';
import { chromium } from 'playwright-core';

const here = dirname(fileURLToPath(import.meta.url));
const out = join(here, 'out');
const arg = (name) => process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=').slice(1).join('=');
const ownVoice = arg('voice');
const voiceDir = ownVoice ? resolve(ownVoice) : join(out, 'voice');
const workDir = join(out, 'voice-work');
const NOISE = arg('noise') ?? '-40'; // silence threshold in dB; raise to -35/-30 for noisy home recordings
const assets = resolve(here, '..', '..', 'assets');
const FPS = 30;
const SIZE = 1080;
mkdirSync(workDir, { recursive: true });

// ───── 1. Where the speech is in each line (silence detection; System.Speech's word times are unreliable)
function durationOf(path) {
  const m = spawnSync(ffmpegPath, ['-hide_banner', '-i', path], { encoding: 'utf8' }).stderr.match(/Duration: (\d+):(\d+):([\d.]+)/);
  if (!m) throw new Error('cannot read ' + path);
  return +m[1] * 3600 + +m[2] * 60 + +m[3];
}
const narration = JSON.parse(readFileSync(join(here, 'narration.json'), 'utf8'));
const timing = narration.lines.map((text, i) => {
  const file = `line${i + 1}.wav`;
  return { file, text, duration: durationOf(join(voiceDir, file)) };
});
function phrases(file, duration) {
  const r = spawnSync(ffmpegPath, ['-hide_banner', '-i', join(voiceDir, file), '-af', `silencedetect=noise=${NOISE}dB:d=0.12`, '-f', 'null', '-'], { encoding: 'utf8' });
  const sil = [];
  let start = null;
  for (const m of r.stderr.matchAll(/silence_(start|end): ([0-9.]+)/g)) {
    if (m[1] === 'start') start = +m[2];
    else if (start !== null) { sil.push([start, +m[2]]); start = null; }
  }
  if (start !== null) sil.push([start, duration]);
  const speech = [];
  let cur = 0;
  for (const [a, b] of sil) { if (a - cur > 0.08) speech.push({ s: cur, e: a }); cur = b; }
  if (duration - cur > 0.08) speech.push({ s: cur, e: duration });
  return speech;
}
// Zira pauses almost a second after every sentence: rebuild each line with its pauses capped at
// MAX_GAP (and no leading/trailing silence), so the video stays close to 30 seconds.
const MAX_GAP = 0.38, PAD = 0.05;
function tighten(l) {
  const src = phrases(l.file, l.duration);
  const cuts = src.map((p) => ({ s: Math.max(0, p.s - PAD), e: Math.min(l.duration, p.e + PAD) }));
  const parts = [], labels = [], newPhrases = [];
  let at = 0;
  cuts.forEach((c, k) => {
    if (k > 0) {
      const gap = Math.min(MAX_GAP, Math.max(0, c.s - cuts[k - 1].e));
      if (gap > 0.01) { parts.push(`anullsrc=r=44100:cl=mono,atrim=0:${gap.toFixed(3)}[g${k}]`); labels.push(`[g${k}]`); at += gap; }
    }
    parts.push(`[0]atrim=${c.s.toFixed(3)}:${c.e.toFixed(3)},asetpts=PTS-STARTPTS,aresample=44100,aformat=channel_layouts=mono[p${k}]`);
    labels.push(`[p${k}]`);
    newPhrases.push({ s: at + (src[k].s - c.s), e: at + (src[k].e - c.s) });
    at += c.e - c.s;
  });
  const file = 'tight_' + l.file;
  const r = spawnSync(ffmpegPath, ['-hide_banner', '-y', '-i', join(voiceDir, l.file), '-filter_complex',
    [...parts, `${labels.join('')}concat=n=${labels.length}:v=0:a=1[out]`].join(';'), '-map', '[out]', join(workDir, file)], { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`tighten failed:\n${r.stderr.slice(-1200)}`);
  return { ...l, file, duration: at, phrases: newPhrases };
}
const lines = timing.map(tighten);

// ───── 2. Timeline: each scene = lead-in + its narration line + a short tail
const lead = [0.8, 0.3, 0.2, 0.35, 0.3, 0.3, 0.3, 0.4];
const tail = [0.45, 0.15, 0.5, 0.45, 0.6, 0.5, 0.55, 1.6];
const seg = [], L = [], audio = [];
let cursor = 0;
lines.forEach((l, i) => {
  const first = l.phrases[0], last = l.phrases[l.phrases.length - 1];
  const speechAt = cursor + lead[i];
  const offset = speechAt - first.s; // where the WAV file starts
  audio.push({ file: join(workDir, l.file), at: offset, vol: 1 });
  const abs = l.phrases.map((ph) => ({ s: offset + ph.s, e: offset + ph.e }));
  L.push({ text: l.text, s: speechAt, e: offset + last.e, phrases: abs });
  seg.push({ s: cursor, e: offset + last.e + tail[i] });
  cursor = seg[i].e;
});
const total = cursor;
const ph = (i, k, fallbackFrac) => L[i].phrases[k]?.s ?? L[i].s + (L[i].e - L[i].s) * fallbackFrac;
const T = {
  seg,
  lines: L.map(({ text, s, e }) => ({ text, s, e })),
  tagline: ph(0, 1, 0.3),
  tap: ph(1, 0, 0) + 0.1,
  holdS: ph(1, 1, 0.45) + 0.35, // "…then hold"
  holdE: L[2].s + 0.15, // "Let go"
  lock: ph(3, 0, 0) + 0.2,
  play: ph(3, 2, 0.45), // "…and your voice plays out loud"
  quietOn: ph(4, 1, 0.3) + 0.4, // "Turn on Quiet mode"
  quietNote: ph(4, 2, 0.6), // "…and messages wait silently"
  group: L[5].s + 0.3,
  channel: L[5].s + (L[5].e - L[5].s) * 0.4, // "…and channels"
  facts: [ph(6, 0, 0), ph(6, 1, 0.45), ph(6, 2, 0.75)],
  endHold: ph(7, 1, 0.4), // "Hold to talk."
};
// Sound effects from the app: start blip when the button goes down, "roger" on send.
audio.push({ file: join(here, 'sfx', 'walkie_start.wav'), at: T.holdS, vol: 0.55 });
audio.push({ file: join(here, 'sfx', 'walkie_roger.wav'), at: T.holdE + 0.05, vol: 0.65 });
writeFileSync(join(out, 'timeline.json'), JSON.stringify(T, null, 2));
console.log(`timeline: ${total.toFixed(2)} s, ${Math.ceil(total * FPS)} frames`);
seg.forEach((s, i) => console.log(`  scene ${i + 1}: ${s.s.toFixed(2)}-${s.e.toFixed(2)}  "${L[i].text}"`));

// ───── 3. Audio mix (voice + effects), loudness-normalised
const audioWav = join(out, 'audio.wav');
{
  const args = ['-hide_banner', '-y'];
  audio.forEach((a) => args.push('-i', a.file));
  const parts = audio.map((a, i) => {
    const ms = Math.max(0, Math.round(a.at * 1000));
    return `[${i}]aresample=44100,aformat=channel_layouts=stereo,volume=${a.vol},adelay=${ms}|${ms}[a${i}]`;
  });
  const mix = `${audio.map((_, i) => `[a${i}]`).join('')}amix=inputs=${audio.length}:normalize=0:duration=longest,apad,atrim=0:${total.toFixed(3)},loudnorm=I=-16:TP=-1.5:LRA=11[out]`;
  args.push('-filter_complex', [...parts, mix].join(';'), '-map', '[out]', '-ar', '44100', audioWav);
  const r = spawnSync(ffmpegPath, args, { encoding: 'utf8' });
  if (r.status !== 0) throw new Error('audio mix failed:\n' + r.stderr.slice(-1500));
}

// ───── 4. Frames (headless Microsoft Edge via playwright-core) -> ffmpeg -> MP4
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const page = await browser.newPage({ viewport: { width: SIZE, height: SIZE }, deviceScaleFactor: 1 });
await page.goto(pathToFileURL(join(here, 'demo.html')).href);
await page.evaluate((tl) => window.setTimeline(tl), T);

// --stills: save a few key frames to out/stills/ for a quick look, then stop.
if (process.argv.includes('--stills')) {
  mkdirSync(join(out, 'stills'), { recursive: true });
  const at = { logo: seg[0].e - 0.5, tap: T.tap + 0.3, rec: T.holdS + 1.2, sent: T.holdE + 0.6, lock: T.play + 1, quiet: T.quietNote + 0.6, groups: T.group + 0.5, channel: T.channel + 0.5, facts: seg[6].e - 0.3, end: total - 0.3 };
  for (const [name, t] of Object.entries(at)) {
    await page.evaluate((x) => window.renderAt(x), t);
    await page.screenshot({ type: 'png', path: join(out, 'stills', name + '.png') });
  }
  await browser.close();
  console.log('stills in', join(out, 'stills'));
  process.exit(0);
}

const mp4 = join(assets, 'demo.mp4');
const ff = spawn(ffmpegPath, [
  '-hide_banner', '-loglevel', 'error', '-y',
  '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
  '-i', audioWav,
  '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '23', '-tune', 'animation', '-pix_fmt', 'yuv420p', '-r', String(FPS),
  '-c:a', 'aac', '-b:a', '128k',
  '-movflags', '+faststart', '-shortest', mp4,
], { stdio: ['pipe', 'inherit', 'inherit'] });
const done = new Promise((ok, fail) => ff.on('close', (c) => (c === 0 ? ok() : fail(new Error('ffmpeg exit ' + c)))));

const frames = Math.ceil(total * FPS);
const t0 = Date.now();
for (let f = 0; f < frames; f++) {
  await page.evaluate((t) => window.renderAt(t), f / FPS);
  const jpg = await page.screenshot({ type: 'jpeg', quality: 92 });
  if (!ff.stdin.write(jpg)) await new Promise((r) => ff.stdin.once('drain', r));
  if (f % 150 === 0) console.log(`  frame ${f}/${frames} (${((Date.now() - t0) / 1000).toFixed(0)} s)`);
}
ff.stdin.end();
await done;

// ───── 5. Poster: the logo frame with the tagline, no caption
await page.evaluate((t) => { window.renderAt(t); document.getElementById('cap').style.opacity = 0; }, seg[0].e - 0.5);
const poster = join(assets, 'demo-poster.jpg');
await page.screenshot({ type: 'jpeg', quality: 85, path: poster });
await browser.close();

const mb = (p) => (statSync(p).size / 1024 / 1024).toFixed(2) + ' MB';
console.log(`done: ${mp4} (${mb(mp4)}, ${total.toFixed(1)} s), ${poster} (${mb(poster)})`);
