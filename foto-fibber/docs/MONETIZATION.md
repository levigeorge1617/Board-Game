# Ads and "Remove ads"

## The model

**One free app with ads, plus a one-time "Remove ads" purchase.** That's the usual
setup today: one store listing, one set of reviews, and players can try the game
before paying. The code also supports a **separate paid edition** if you'd rather
have two listings (see the end of this page).

| | Free | Remove ads ($2.99 suggested) / Paid edition |
|---|---|---|
| Full game, all photos | ✅ | ✅ |
| Banner on calm screens | ✅ | — |
| Video ad between games | ✅ (capped) | — |

## Where ads appear (already built)

- **Banner** along the bottom of: menu, setup, how to play, settings, credits,
  "pass the phone", final scores.
- **Never** while someone is describing, voting, or watching the reveal.
- **Video ad** (interstitial) when a game ends and you tap *Rematch* or *Menu*.
  At most once per finished game and never twice within 4 minutes
  (`config.ads.interstitialEveryGames` / `interstitialMinMinutes`).
- **Nudges to pay**, kept gentle: a small **✕ Remove ads** button on every banner,
  a *Remove ads* button in Settings, and on the web preview's ad break.

To see it all in a browser: `npm run dev`, open `/?dev`, **Settings → Developer →
Preview ad slots**. Finish a game to see the ad break. The pretend purchase there
only flips a switch on that device.

## Turning on real ads (Google AdMob)

The plugin (`@capacitor-community/admob`) is installed and wired to **Google's
test ads**, which are safe to load and tap while you develop.

1. Create an AdMob account: https://admob.google.com (needs a Google account and
   payment details for payouts).
2. Add two apps (Android + iOS). Each gives you an **app ID** (`ca-app-pub-…~…`).
3. In each app create two ad units: **Banner** and **Interstitial** (allow video).
4. Put the IDs in:
   - Android app ID → `android/app/src/main/res/values/strings.xml` (`admob_app_id`)
   - iOS app ID → `ios/App/App/Info.plist` (`GADApplicationIdentifier`)
   - Ad unit IDs → `src/config.ts` → `ads.android` / `ads.ios`
5. Add Google's full SKAdNetwork list to `Info.plist`
   (https://developers.google.com/admob/ios/quick-start#update_your_infoplist).
6. Keep `config.ads.testing = true` until AdMob approves the app, then set `false`.
   **Never tap your own live ads**; AdMob will ban the account.
7. AdMob → **Privacy & messaging**: create a GDPR consent message (EU/UK) and an
   IDFA explainer (iOS). The app already asks for consent (Google UMP) and iOS
   tracking permission before loading ads, and Settings has **Ad privacy** to change it.
8. Publish `app-ads.txt` on your developer website (AdMob shows the line to add).

## Turning on "Remove ads" (in-app purchase)

The button, screen, restore button and "ads disappear instantly" logic are built
(`src/premium.ts`). What's missing is the store connection. Recommended:
**RevenueCat** (free until you earn real money; handles both stores and receipts).

1. App Store Connect and Play Console: create a **non-consumable** product
   `remove_ads` at your price.
2. RevenueCat: create a project, connect both stores, add an entitlement `no_ads`
   that includes `remove_ads`, and an offering containing it.
3. Put the public SDK keys in `src/config.ts` → `store.revenueCatAppleKey` /
   `revenueCatGoogleKey`.
4. `npm i @revenuecat/purchases-capacitor` and fill in the two TODOs in
   `src/premium.ts`, roughly:

```ts
import { Purchases } from '@revenuecat/purchases-capacitor';

// at startup (native only)
await Purchases.configure({ apiKey: ios ? config.store.revenueCatAppleKey : config.store.revenueCatGoogleKey });
const has = (info: any) => !!info.entitlements.active['no_ads'];
set(has((await Purchases.getCustomerInfo()).customerInfo));

// buy()
const pkg = (await Purchases.getOfferings()).current?.availablePackages[0];
const { customerInfo } = await Purchases.purchasePackage({ aPackage: pkg! });
set(has(customerInfo));

// restore()
set(has((await Purchases.restorePurchases()).customerInfo));
```

Apple requires a visible **Restore purchase** button. It's in Settings and on the Remove ads screen.

## A separate paid edition instead

```bash
VITE_EDITION=paid npm run build && npx cap sync
```

That build never shows ads or purchase buttons. You'd publish it as a second app
with its own `appId` (e.g. `com.yourname.fotofibber.pro`), icon badge and price.
The AdMob plugin is still included but never starts. Most developers skip this and
just use the in-app purchase.

## Store checklist

- **Privacy policy URL** (required by both stores and AdMob): fill in
  [`PRIVACY.md`](PRIVACY.md), host it (GitHub Pages works), put the link in
  `config.privacyUrl` and in both store listings.
- **Age rating**: aim for 12+ (Apple) / Teen (Google). Don't mark the app as
  made for children: that changes which ads you can show (Families policy).
- **Google Play Data safety / Apple privacy labels**: declare "Device or other IDs"
  and "Advertising data" (from AdMob), and "Photos" for player submissions
  (optional, not linked to identity).
- **iOS App Tracking Transparency**: the prompt text is in `Info.plist`
  (`NSUserTrackingUsageDescription`).
