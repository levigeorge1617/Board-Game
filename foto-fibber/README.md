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
   confetti, each call flips over, surprise payouts, points count up
8. After everyone's had their turns → final scores, awards
   (Smoothest fibber, Human lie detector, Board boss, Hot streak, Lone wolf…), rematch with the next player going first

Scoring: right guess **+1** · Fibber **+1 per guesser fooled** · fool everyone
**+1 bonus** (3+ players only, so 1 vs 1 stays fair).

**Two modes**
- **1 vs 1 Showdown**: fool your rival (at least half the guessers) to **claim** the tile.
  Three in a row is **+3**. The Tile thief surprise steals one of their tiles.
- **Party (3–10)**: no tile claiming. Instead there's a podium, a **bounty** on the
  sole leader (catch them for +1), the **lone wolf** bonus, and the **Heist** surprise.

**Surprise tiles** (Settings → Surprise tiles). Every tile looks the same; most hide a
surprise you only see once you pick it. Each one changes the scoring to match what it
does to you:

| Kind | Surprise | What happens | Scoring |
|---|---|---|---|
| — | Golden photo | — | every point that turn ×2, for everyone |
| Handicap | Twist | must tell the truth, or must fib | Fibber's points ×2 |
| Handicap | Blind lock | pick Truth/Fib before seeing the photo | Fibber's points ×3 |
| Handicap | Blurry clue | guessers get a blurry look at the real photo | Fibber's points ×2 |
| Handicap | Speed round | 15 seconds to describe it | fool half the table: +2 |
| Handicap | One sentence | one sentence, then yes/no answers only | fool half the table: +3 |
| Handicap | In character | describe it as a given character | +2 per guesser fooled, not +1 |
| Advantage | Pick one | Fibber chooses between two photos | each guesser who catches you takes 1 point from you |
| Advantage | No questions | guessers can't ask anything | right calls +2, not +1 |
| Gamble | Double or nothing | — | fool half: points ×2; fool nobody: −2 |
| Gamble | Lucky box | — | +1 free |
| Gamble | Tile thief (1 vs 1) | win it and steal a rival tile | can complete your three in a row |
| Gamble | Heist (party) | — | fool half: steal 2 points from the leader |

**Bonus rules** (Settings → Bonus rules): double down on your call (+2 if right, the
Fibber gets +1 if wrong), streaks (+1 for every 3 right calls in a row), and the
last round counts double.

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

Players can submit photos (**📸 Add a photo**). Moderators approve them on a
**private moderation site** (`npm run build:admin`), and approved photos join everyone's deck.

Every reveal has a **⚑ Report** link, for any photo (bundled ones too). Players pick a
reason (not safe for work, offensive, privacy, stolen, AI or fake, boring, broken, other)
and can describe the problem. Moderators see every report on the **Reports** tab of
`admin.html`, next to new submissions, and either keep the photo or remove it for
everyone (bundled photos are removed through a blocklist, no app update needed).
In the web preview's demo mode, Settings → **🛡️ Review photos & reports** opens it.

**Moderation is a private website, never in the store apps or the public site.**
The app build never has the review page; the public web build only has it in demo
mode and drops it once Supabase is set. The moderation site is built separately
and goes behind an access gate (Cloudflare Access: allowed emails only) plus the
moderator login, with Supabase sign-ups turned off. Setup:
[`docs/COMMUNITY-PHOTOS.md`](docs/COMMUNITY-PHOTOS.md#where-moderation-happens-a-private-website).
The store apps also hide 📸 Add a photo until the online photo service is connected.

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
npm run cap:sync                   # app build (game only, no admin page) → android/ and ios/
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

The pack has 110 photos (two rounds of review: 110 kept out of 730 candidates). A good game wants 300+, so ideas for growing it:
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
src/community.ts  player photo backend        src/admin.ts      admin.html review page (private site)
src/style.css     all styling                 public/photos     bundled photo pack
public/sw.js, manifest.webmanifest, icons/    home-screen install + offline
supabase/         database setup for player photos
docs/             monetization, community photos, privacy policy
tools/            photo sourcing, review, bundling
design/           original Illustrator mockups
resources/        icon + splash sources
android/ ios/     native projects (Capacitor)
```
