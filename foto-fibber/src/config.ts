// Everything you'll need to fill in when the accounts exist.
// See docs/MONETIZATION.md and docs/COMMUNITY-PHOTOS.md.

export const config = {
  /** Build a separate paid, no-ads edition with:  VITE_EDITION=paid npm run build */
  paidEdition: import.meta.env.VITE_EDITION === 'paid',

  ads: {
    /** Ads only ever run in the free native app (never in the paid edition or on the web). */
    enabled: true,
    /** Keep true until AdMob has approved the app: shows Google's test ads, which are safe to tap. */
    testing: true,
    // Google's official TEST ad unit IDs. Replace with your own from the AdMob console.
    // The AdMob *app* IDs go in AndroidManifest (strings.xml) and Info.plist.
    android: { banner: 'ca-app-pub-3940256099942544/6300978111', interstitial: 'ca-app-pub-3940256099942544/8691691433' },
    ios: { banner: 'ca-app-pub-3940256099942544/2934735716', interstitial: 'ca-app-pub-3940256099942544/5135589807' },
    /** Video ad between games: at most one every N finished games, and never twice within M minutes. */
    interstitialEveryGames: 1,
    interstitialMinMinutes: 4,
  },

  store: {
    /** One-time in-app purchase that removes ads. Create it in App Store Connect / Play Console. */
    removeAdsProductId: 'remove_ads',
    displayPrice: '$2.99',
    /** RevenueCat public SDK keys (https://app.revenuecat.com). Empty = store not set up yet. */
    revenueCatAppleKey: '',
    revenueCatGoogleKey: '',
  },

  community: {
    /** Supabase project (https://supabase.com). Empty = demo mode: submissions stay on this device. */
    supabaseUrl: '',
    /** The public "anon" key. It is safe to ship: row-level security decides what it can do. */
    supabaseAnonKey: '',
    bucket: 'community',
  },

  /** Shown in Settings → Privacy. Host docs/PRIVACY.md somewhere public and put the URL here. */
  privacyUrl: '',
  contactEmail: '',
};
