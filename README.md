# Foto Fibber

A one-phone party game for 2+ players. The **Fibber** gets a random, very weird
(real!) photo, secretly locks in **Truth** or **Fib**, and describes it — or
makes something up. Everyone else votes in secret. Then the reveal.

Built as a web app (Vite + TypeScript, no framework) and wrapped with
[Capacitor](https://capacitorjs.com) so the same code ships to **Android** and **iOS**.

## Game flow

1. Menu → **1 vs 1** or **Party Mode** (up to 10) → names, turns each, describe timer
2. *Pass the phone to {Fibber}* → pick a tile on the 3×3 board (used tiles go dark)
3. Photo appears → lock in **Truth** or **Fib**
4. Describe it before the timer runs out (hold **👀 Peek** to re-check the photo)
5. Time's up → phone passes around in turn order; each guesser votes **secretly**
6. Back to the Fibber → **Reveal**: photo + TRUTH/FIB stamp + points
7. After everyone's had their turns → final scores, crown, rematch

Scoring: right guess **+1** · Fibber **+1 per guesser fooled** · fool everyone **+1 bonus**.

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
- A "submit a photo" community pack later (needs moderation)

## Project layout

```
src/main.ts      screens + game logic       src/eyes.ts    the shifty face
src/audio.ts     music loops + synth SFX     src/photos.ts  photo deck + credits
src/style.css    all styling                public/photos  bundled photo pack
tools/           photo sourcing, review, bundling
design/          original Illustrator mockups
resources/       icon + splash sources
android/ ios/    generated native projects (Capacitor)
```
