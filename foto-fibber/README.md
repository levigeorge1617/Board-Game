# Foto Fibber

A one-phone party game for 2+ players. The **Fibber** gets a random, very weird
(real!) photo, secretly locks in **Truth** or **Fib**, and describes it — or
makes something up. Everyone else votes in secret. Then the reveal.

Built as a web app (Vite + TypeScript, no framework) and wrapped with
[Capacitor](https://capacitorjs.com) so the same code ships to **Android** and **iOS**.

## Game flow

1. Menu → **1 vs 1** or **Party Mode** (up to 10) → names, turns each, describe timer
2. *Pass the phone to {Fibber}* → punch out a tile on the 3×3 board
3. Photo appears → lock in **Truth** or **Fib** (unless it was a twist tile)
4. Private briefing (only the Fibber sees it): Truth shows the photo big to study;
   Fib offers a 🎲 fib-idea spinner if you're stuck
5. Public describe screen: big timer, nothing secret on it, so the phone can sit
   face-up on the table (hold **👀 Peek** to re-check the photo)
6. Time's up → phone passes around in turn order; each guesser votes **secretly**
7. Back to the Fibber → **Reveal**: vote tally, drumroll, TRUTH/FIB stamp slam,
   confetti, each call flips over, the tile gets claimed, points count up
8. After everyone's had their turns → final scores, awards
   (Smoothest fibber, Human lie detector, Board boss), rematch with the next player going first

Scoring: right guess **+1** · Fibber **+1 per guesser fooled** · fool everyone
**+1 bonus** (3+ players only, so 1 vs 1 stays fair).

**Board rules** (on by default, Settings → Board rules):
- Fool at least half the guessers → you **claim** the tile (your colour). Otherwise it's **busted**.
- Own **three in a row** → **+3**.
- 2 **golden ★** tiles per board double every point scored that turn.
- 1 hidden **twist** tile per board forces Truth, or forces Fib.

So picking a tile is a real choice: go for gold, build a line, or block someone's.

## Sound

All in `src/audio.ts` (Web Audio). Starts on the first tap (the old version
waited for a pointer-down, which phones don't count as permission to play sound).
Settings has mute plus separate **Music** and **Sound effects** volumes.

| Phase | Music |
|---|---|
| Menu, setup, settings | menu loop |
| Pass, pick a tile, lock in | sneaky pizzicato |
| Describing | waiting loop, speeds up in the last 10 s (+ ticks, heartbeat) |
| Time's up → secret vote | buzzer, then ticking tension |
| Reveal | silence, drumroll, crash + stinger |
| Final scores | fanfare, then a celebration groove |

About 30 synthesized effects (no extra files): punch-out, shutter, lock, whoosh,
dice spin, drumroll, crash, cheer, ooh/aww, coins, golden sparkle, twist, three-in-a-row…

A game in progress is saved at the start of every turn; if the app is closed,
the menu offers **Resume**.

## Settings

Mute · music volume · effects volume · vibration · fib ideas on/off · board rules on/off ·
reduce motion · player photos on/off · submit a photo · reshuffle deck · credits ·
remove ads / restore purchase / ad privacy · privacy · (developer) preview ad slots.

## Player photos

Players can submit photos (**📸 Add a photo**). You approve them on `admin.html`,
and approved photos join everyone's deck. Every reveal has a **⚑ Report** link.
Works on-device in demo mode now; set up Supabase (free) to go live:
[`docs/COMMUNITY-PHOTOS.md`](docs/COMMUNITY-PHOTOS.md).

## Ads and Remove ads

Free app with Google AdMob ads (test ads until you add your IDs) and a one-time
**Remove ads** purchase. Banners only on calm screens, a video ad between games,
and a small "✕ Remove ads" button on every banner. Setup:
[`docs/MONETIZATION.md`](docs/MONETIZATION.md). Privacy policy template:
[`docs/PRIVACY.md`](docs/PRIVACY.md).

## Native touches

- Screen never sleeps during play (`MainActivity.java` / `AppDelegate.swift`)
- Haptics on taps, lock-ins and the reveal (`@capacitor/haptics`; iPhone has no web vibration)
- Android back button steps back, and needs a double press to quit a game (`@capacitor/app`)
- Portrait-only on phones; edge-to-edge with safe-area padding

## Play it on the web

This folder lives in the Board-Game repo. Its GitHub Pages workflow
(`.github/workflows/deploy-pages.yml`) builds Foto Fibber on every push to `main`
and serves it at **https://levigeorge1617.github.io/Board-Game/foto-fibber/**.
Open it on a phone and **Add to Home Screen** (iPhone: Share → Add to Home Screen;
Android: ⋮ → Install app). It gets the Foto Fibber icon, opens full screen,
and works offline after the first visit.

All commands below run from this `foto-fibber/` folder.

## Run it

```bash
npm install
npm run dev          # http://localhost:5173 (open on your phone via the LAN address)
```

## Build the apps

Capacitor 9 needs **Node 24+**.

```bash
npm run build && npx cap sync      # copy the web build into android/ and ios/
npx cap open android               # Android Studio → Run / Build APK
npx cap open ios                   # Xcode (Mac only) → Run / Archive
```

Before store release: change `appId` in `capacitor.config.ts` to your own
reverse-domain ID (e.g. `com.yourname.fotofibber`). Icons and splash screens are
generated from `resources/` with `npx @capacitor/assets generate`.

## Photos (the hard part)

Every photo is a **real snapshot** released under an open license (CC0, public
domain, CC BY, CC BY-SA). No AI images. Credits show under each photo and on the
**Photo credits** screen, which is what CC BY / BY-SA require.

Pipeline:

```bash
npm run source-photos                     # themed absurd queries (tools/queries.txt)
node tools/source-photos.mjs --wildcard 30   # random everyday words, for serendipity
npm run dev                               # open /tools/review.html — tap KEEP / NOPE
#   → "Download curated.json" → save as tools/curated.json
npm run bundle-photos                     # copies keepers into public/photos + manifest
```

Sources come from [Openverse](https://openverse.org) (Flickr, Wikimedia Commons…),
with mature-content filtering on. Expect roughly **1 keeper in 8** — curation is the
job. Review rules: real photo, clearly safe for work (no nudity/swimwear, gore,
weapons, kids as the subject, trademarked characters, real politicians), and it
should make people say *"no way, you made that up."*

The starter pack has 57 photos. A good game wants 300+, so ideas for growing it:
- More/sharper queries in `tools/queries.txt` (the best hits were costumes,
  animals in odd places, art cars, upside-down houses, yarn bombing, festivals)
- Free stock APIs (Pexels, Unsplash, Pixabay) — need free API keys, similar licenses
- Player submissions (built in; see "Player photos" above)

## Project layout

```
src/main.ts       screens + game logic        src/eyes.ts       the shifty face
src/audio.ts      music + synth SFX           src/photos.ts     photo deck + credits
src/board.ts      board rules                 src/fx.ts         confetti, shake, count-up
src/settings.ts   saved settings              src/config.ts     IDs & keys to fill in
src/ads.ts        AdMob banners + video       src/premium.ts    Remove ads purchase
src/community.ts  player photo backend        src/admin.ts      admin.html review page
src/style.css     all styling                 public/photos     bundled photo pack
public/sw.js, manifest.webmanifest, icons/    home-screen install + offline
supabase/         database setup for player photos
docs/             monetization, community photos, privacy policy
tools/            photo sourcing, review, bundling
design/           original Illustrator mockups
resources/        icon + splash sources
android/ ios/     native projects (Capacitor)
```
