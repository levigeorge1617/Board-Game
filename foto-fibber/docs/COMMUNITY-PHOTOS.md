# Community photos

Players send in their own weird photos. You approve them. Approved photos join
everyone's deck. That's how the game keeps itself fresh.

```
Player (in the app)          Supabase (free tier)              Moderators (website: admin.html)
 Settings / menu              ┌──────────────────────┐
 → 📸 Add a photo  ── upload ─▶ storage: community/   │
   (shrunk, GPS removed)      │ table: submissions   │ ◀── review queue ── Approve / Reject
                              │   status = pending   │
 Game start ◀─ approved list ─│   status = approved  │
 Reveal → ⚑ Report ─────────▶ │ table: reports       │ ◀── Reports tab ── Keep / Remove
   (reason + details)         │ table: blocked_photos│ ──▶ removed for everyone at next launch
                              └──────────────────────┘
```

## Where moderation happens: a website, not the app

The review page (`admin.html`) is a **website**, published with the web version of
the game (GitHub Pages: `…/foto-fibber/admin.html`). It is **not** in the App Store
or Google Play builds: `npm run cap:sync` builds the app with `npm run build:app`,
which leaves it out. Why:

- App Review frowns on hidden features and admin logins inside consumer apps.
- Players never see or download moderation code they can't use.
- Moderators (e.g. Damian) review from any phone or computer, no game install needed.
  On a phone, open the page and **Add to Home Screen**: it installs as "FF Review".
- Nothing about moderation needs an app update: approvals, rejections and removals
  reach every player the next time their game starts.

In the store apps, players only get the player side: **⚑ Report** on every reveal,
and **📸 Add a photo** once Supabase is connected (it's hidden while the app is in
demo mode, because demo photos never leave the phone).

## Right now: demo mode

With no Supabase keys in `src/config.ts`, everything stays **on the device**
(IndexedDB). You can try the whole loop in one browser:

1. In the game: **📸 Add a photo** → pick a photo → send.
2. Open `admin.html` in the same browser (locally `http://localhost:5173/admin.html`;
   on the web `…/foto-fibber/admin.html`; in the web game, Settings →
   **🛡️ Review photos & reports**) → **Approve**.
3. Back in the game, the photo is in the deck, credited "Submitted by …".

## Going live (about 15 minutes, free)

1. Create a project at **https://supabase.com** (free tier is plenty to start).
2. **SQL Editor** → paste all of [`supabase/schema.sql`](../supabase/schema.sql) → **Run**.
   This creates the tables, the security rules and the `community` photo bucket.
3. **Authentication → Users → Add user**: your email and a strong password.
   Then in the SQL Editor: `insert into public.admins (email) values ('you@example.com');`
4. **Project Settings → API**: copy the **Project URL** and the **anon public** key into
   `src/config.ts` → `community.supabaseUrl` / `community.supabaseAnonKey`.
   (The anon key is meant to be public; the security rules decide what it can do.)
5. Rebuild and redeploy (push to `main` for the web and the moderation site;
   `npm run cap:sync` for the apps).
6. Open the moderation site (`…/foto-fibber/admin.html`) → sign in → review.

What the security rules allow:

| Who | Can |
|---|---|
| Anyone with the app | upload a JPEG, create a *pending* submission, see *approved* photos and the blocklist, report any photo |
| Admins (emails in `admins`) | see everything, approve / reject / delete, read and settle reports, block photos |

## Reports

Every photo, bundled or player-submitted, has **⚑ Report** on the reveal screen.
The player picks a reason and can describe the problem:

| Reason | |
|---|---|
| 🔞 Not safe for work | 🚫 Offensive or hateful |
| 🙅 Shows a child, or someone who didn't agree | ©️ Stolen or not theirs to share |
| 🤖 AI-made, edited or a meme | 😴 Not weird enough |
| 🖼️ Broken, blurry or won't load | 💬 Something else (needs a few words) |

- By default the photo is hidden for that player straight away (they can untick it).
- One report per photo per device. Reports made offline are sent on the next launch.
- In `admin.html`, the **Reports** tab groups reports by photo, most-reported first,
  with every reason, description and time. Two buttons:
  - **Keep photo**: dismisses the reports (a player photo goes back into the game).
  - **Remove for everyone**: a player photo is rejected; a bundled photo is added to
    `blocked_photos`, and every copy of the game drops it at the next launch. No app update needed.
- Approving or rejecting a photo in **New photos** also settles its open reports.

### Adding moderators

Anyone in the `admins` table can review. For each moderator: create their login
(**Authentication → Users → Add user**), then run
`insert into public.admins (email) values ('their@email');`

## Moderation tips

- Review daily at first. Be strict: the bundled photos set the bar.
- Reject: anything not safe for work, kids as the subject, people who clearly
  didn't agree to be photographed, screenshots/memes, AI images, watermarks,
  anything that looks taken from someone else.
- A photo that gets 3 reports leaves the game and returns to **Pending** with a ⚑ count.
- Reported photos also disappear immediately for the player who reported them.

## Store rules for user-generated content

Apple (App Review Guideline 1.2) and Google Play (User Generated Content policy)
want these for apps with player-submitted content. Status:

| Requirement | Foto Fibber |
|---|---|
| Filter objectionable content before it's shown | ✅ every photo is reviewed before approval |
| A way to report content | ✅ ⚑ Report on every reveal, with a reason and details |
| Act on reports quickly | ✅ auto-hidden at 3 reports; you review |
| A way to block abusive users | ✅ reported photos are hidden for that player; reject/delete removes them for all |
| Published contact info | ⬜ set `config.contactEmail` and list it in the store listing |
| Terms players agree to | ✅ consent checkbox + rules on the submit screen |

Also: put a takedown contact in your privacy policy (someone may find their photo in the game).

## Later ideas

- Abuse protection: add a CAPTCHA (Cloudflare Turnstile) or a Supabase Edge Function
  that rate-limits uploads per device.
- Push approved photos to players without an app update (already works: the deck
  refreshes every launch).
- "Photo of the week" credit on the menu.
