// Ads for the free edition.
//
// Where ads go:
//  - Banner along the bottom of calm screens only: menu, setup, how-to, settings,
//    credits, "pass the phone", final scores. NEVER while someone is describing,
//    voting or watching a reveal.
//  - One video ad (interstitial) between games, frequency-capped.
//  - Every banner carries a small "Remove ads" button.
//
// Native free app → Google AdMob (test ads until config.ads.testing = false).
// Web → no real ads; Settings → Developer → "Preview ad slots" draws placeholders.
import {
  AdMob, AdmobConsentStatus, BannerAdPosition, BannerAdSize, BannerAdPluginEvents, InterstitialAdPluginEvents,
} from '@capacitor-community/admob';
import { Capacitor } from '@capacitor/core';
import { config } from './config';
import { isNative } from './native';
import { premium } from './premium';
import { settings } from './settings';

const nativeAds = () => isNative && config.ads.enabled && !config.paidEdition && !premium.active;
/** Should this device show ads (or ad placeholders) at all? */
export const adsOn = () => !premium.active && !config.paidEdition && (nativeAds() || settings.showAdSlots);
const preview = () => !isNative && settings.showAdSlots && adsOn();
const ids = () => (Capacitor.getPlatform() === 'ios' ? config.ads.ios : config.ads.android);

// ---- init + consent (GDPR via Google's UMP, iOS App Tracking Transparency) ----
let ready: Promise<boolean> | null = null;
function init(): Promise<boolean> {
  if (!nativeAds()) return Promise.resolve(false);
  return (ready ??= (async () => {
    try {
      const info = await AdMob.requestConsentInfo();
      if (info.isConsentFormAvailable && info.status === AdmobConsentStatus.REQUIRED) await AdMob.showConsentForm();
      const att = await AdMob.trackingAuthorizationStatus();
      if (att.status === 'notDetermined') await AdMob.requestTrackingAuthorization();
      await AdMob.initialize({ initializeForTesting: config.ads.testing });
      AdMob.addListener(BannerAdPluginEvents.SizeChanged, s =>
        document.documentElement.style.setProperty('--ad-h', `${Math.round(s.height)}px`));
      return true;
    } catch { return false; }
  })());
}

/** Let the user change their ad-privacy choices (required in the EU when consent applies). */
export async function privacyOptions(): Promise<boolean> {
  if (!(await init())) return false;
  try { await AdMob.showPrivacyOptionsForm(); return true; } catch { return false; }
}

// ---- banner ----------------------------------------------------------------
/** Markup for the bottom ad strip; main.ts adds it to screens that allow a banner. */
export function bannerHTML(): string {
  if (!adsOn()) return '';
  return `<div class="ad-bar">
    <button class="ad-remove" data-act="premium">✕ Remove ads</button>
    <div class="ad-slot">${preview() ? '<span>Ad · banner (preview)</span>' : ''}</div>
  </div>`;
}

let bannerState: 'none' | 'shown' | 'hidden' = 'none';
export async function banner(show: boolean) {
  if (!show && bannerState !== 'shown') return;
  if (!(await init())) return;
  try {
    if (show && bannerState === 'none') {
      await AdMob.showBanner({
        adId: ids().banner, adSize: BannerAdSize.ADAPTIVE_BANNER,
        position: BannerAdPosition.BOTTOM_CENTER, margin: 0, isTesting: config.ads.testing,
      });
      bannerState = 'shown';
    } else if (show && bannerState === 'hidden') { await AdMob.resumeBanner(); bannerState = 'shown'; }
    else if (!show) { await AdMob.hideBanner(); bannerState = 'hidden'; }
  } catch { /* no fill / offline: the strip just stays empty */ }
}
/** Bought "remove ads": take everything down immediately. */
export async function removeAll() {
  document.querySelectorAll('.ad-bar').forEach(el => el.remove());
  if (isNative && bannerState !== 'none') { try { await AdMob.removeBanner(); } catch {} bannerState = 'none'; }
}

// ---- video ad between games ------------------------------------------------
let gamesSince = 0;
let lastAdAt = Date.now(); // never right after opening the app
let prepared = false;

export function gameStarted() {
  // Load the next video in the background so it's ready when the game ends.
  if (!nativeAds() || prepared) return;
  init().then(async ok => {
    if (!ok) return;
    try { await AdMob.prepareInterstitial({ adId: ids().interstitial, isTesting: config.ads.testing }); prepared = true; } catch {}
  });
}
export function gameFinished() { gamesSince++; }

/** Called between games (Rematch / back to menu). Resolves when it's OK to continue. */
export async function betweenGames(pauseAudio: (on: boolean) => void): Promise<void> {
  if (!adsOn()) return;
  const due = gamesSince >= config.ads.interstitialEveryGames
    && Date.now() - lastAdAt >= config.ads.interstitialMinMinutes * 60_000;
  if (!due && !(preview() && gamesSince > 0)) return; // previews skip the time cap so you can see it
  gamesSince = 0; lastAdAt = Date.now();
  pauseAudio(true);
  try {
    if (nativeAds() && prepared) await showNativeInterstitial();
    else if (preview()) await fakeInterstitial();
  } finally { pauseAudio(false); prepared = false; }
}

function showNativeInterstitial(): Promise<void> {
  return new Promise(resolve => {
    const done = () => { clearTimeout(t); handles.forEach(h => h.then(x => x.remove())); resolve(); };
    const t = setTimeout(done, 120_000);
    const handles = [
      AdMob.addListener(InterstitialAdPluginEvents.Dismissed, done),
      AdMob.addListener(InterstitialAdPluginEvents.FailedToShow, done),
    ];
    AdMob.showInterstitial().catch(done);
  });
}

/** Web preview of where the video ad goes, with the upsell. */
function fakeInterstitial(): Promise<void> {
  return new Promise(resolve => {
    const d = document.createElement('div');
    d.className = 'fake-ad';
    d.innerHTML = `<div class="fake-ad-box">
      <p class="tag">Ad · preview</p>
      <div class="fake-video">▶︎ A short video ad plays here<br><small>Between games only, never mid-turn</small></div>
      <button class="btn small" id="fa-close" disabled>Close in 5</button>
      <button class="btn primary small" id="fa-remove">Remove ads · ${config.store.displayPrice}</button>
    </div>`;
    document.body.appendChild(d);
    const close = d.querySelector<HTMLButtonElement>('#fa-close')!;
    let n = 5;
    const iv = setInterval(() => {
      n--; close.textContent = n > 0 ? `Close in ${n}` : 'Close ✕';
      if (n <= 0) { clearInterval(iv); close.disabled = false; }
    }, 1000);
    const finish = (upsell: boolean) => {
      clearInterval(iv); d.remove(); resolve();
      if (upsell) window.dispatchEvent(new Event('ff:premium'));
    };
    close.onclick = () => finish(false);
    d.querySelector<HTMLButtonElement>('#fa-remove')!.onclick = () => finish(true);
  });
}
