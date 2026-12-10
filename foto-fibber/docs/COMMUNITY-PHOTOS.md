# Community photos

Players send in their own weird photos. You approve them. Approved photos join
everyone's deck. That's how the game keeps itself fresh.

```
Player (in the app)          Supabase (free tier)              Moderators (private site)
 Settings / menu              ┌──────────────────────┐
 → 📸 Add a photo  ── upload ─▶ storage: community/   │
   (shrunk, GPS removed)      │ table: submissions   │ ◀── review queue ── Approve / Reject
                              │   status = pending   │
 Game start ◀─ approved list ─│   status = approved  │
 Reveal → ⚑ Report ─────────▶ │ table: reports       │ ◀── Reports tab ── Keep / Remove
   (reason + details)         │ table: blocked_photos│ ──▶ removed for everyone at next launch
                              └──────────────────────┘
```

## Where moderation happens: a private website

The review page is **never public once the game is live**:

| Build | Who it's for | Has the review page? |
|---|---|---|
| `npm run build:app` (via `npm run cap:sync`) | App Store / Google Play | Never |
| `npm run build` (GitHub Pages) | public web version | Only in demo mode. Once `supabaseUrl` is set in `src/config.ts`, no |
| `npm run build:admin` → `dist-admin/` | moderators only | Yes, deployed on its own, behind an access gate |

Why: App Review frowns on hidden admin areas in consumer apps, players shouldn't
download moderation code, and a moderation login shouldn't sit at a guessable
address next to the game.

### Setting up the private moderation site (about 10 minutes, free)

Two locks: an **access gate** in front of the page, then the **moderator login** inside it.

1. Build it: `npm run build:admin`. Everything is in `dist-admin/`.
2. Host it somewhere separate from the game, e.g. **Cloudflare Pages** (free):
   Workers & Pages → Create → Pages → upload the `dist-admin` folder. Give the
   project a name nobody would guess (not "foto-fibber-admin").
3. Put **Cloudflare Access** in front of it (Zero Trust, free for up to 50 people):
   Access → Applications → add a *self-hosted* application for the site's address,
   with an **Allow** policy listing only the moderators' emails (you, Damian).
   Anyone else gets a Cloudflare sign-in wall and never sees the page; moderators
   get a one-time code by email.
4. In Supabase, **turn off "Allow new users to sign up"** (Authentication settings),
   so nobody can create an account. Create each moderator's login yourself and add
   them to `admins` (see below). Optional: turn on multi-factor sign-in.
5. Moderators bookmark the address. On a phone, **Add to Home Screen** installs it
   as "FF Review".

No hosting at all is also fine for one moderator: `npm run dev`, then open
`http://localhost:5173/admin.html` on that computer.

The page also tells search engines not to index it (`noindex`), but that's a
courtesy, not a lock. The real protection is the access gate plus Supabase's
row-level security: without an admin login, the database refuses every
moderation action, whoever finds the page.

In the store apps, players only get the player side: **⚑ Report** on every reveal,
and **📸 Add a photo** once Supabase is connected (it's hidden while the app is in
demo mode, because demo photos never leave the phone).

## Right now: demo mode

With no Supabase keys in `src/config.ts`, everything stays **on the device**
(IndexedDB). You can try the whole loop in one browser:

1. In the game: **📸 Add a photo** → pick a photo → send.
2. Open `admin.html` in the same browser (locally `http://localhost:5173/admin.html`;
   in the web demo, Settings → **🛡️ Review photos & reports**) → **Approve**.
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
5. Rebuild and redeploy: push to `main` for the web (it drops the review page
   automatically now), `npm run cap:sync` for the apps.
6. Set up the private moderation site (above) → sign in → review.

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
