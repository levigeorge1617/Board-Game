// Thin wrappers over native features. Each works in the installed app (Capacitor)
// and degrades gracefully in a plain browser.
import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { App } from '@capacitor/app';
import { ScreenOrientation } from '@capacitor/screen-orientation';
import { settings } from './settings';

export const isNative = Capacitor.isNativePlatform();
const quiet = (p: Promise<unknown> | undefined) => { p?.catch(() => {}); };

/** Taps, locks and verdicts you can feel. iPhone has no navigator.vibrate, so go native. */
const on = () => settings.haptics;
export const haptic = {
  tap: () => !on() ? undefined : isNative ? quiet(Haptics.impact({ style: ImpactStyle.Light })) : undefined,
  lock: () => !on() ? undefined : isNative ? quiet(Haptics.impact({ style: ImpactStyle.Heavy })) : vibrate(60),
  thud: () => !on() ? undefined : isNative ? quiet(Haptics.impact({ style: ImpactStyle.Medium })) : vibrate(25),
  good: () => !on() ? undefined : isNative ? quiet(Haptics.notification({ type: NotificationType.Success })) : vibrate(40),
  bad: () => !on() ? undefined : isNative ? quiet(Haptics.notification({ type: NotificationType.Error })) : vibrate([60, 40, 60]),
  alarm: () => !on() ? undefined : isNative ? quiet(Haptics.notification({ type: NotificationType.Warning })) : vibrate([80, 60, 80]),
};
function vibrate(p: number | number[]) { try { navigator.vibrate?.(p); } catch {} }

/** Stop the phone dimming/locking while someone is mid-description (web build). */
let wakeLock: { release(): Promise<void> } | null = null;
export async function stayAwake(on: boolean) {
  try {
    if (isNative) return; // the app keeps the screen on natively (MainActivity / AppDelegate)
    const nav = navigator as any;
    if (on && !wakeLock && nav.wakeLock) wakeLock = await nav.wakeLock.request('screen');
    if (!on && wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch { /* not supported: fine */ }
}
// Browsers drop the wake lock when the page is hidden; re-take it on return.
document.addEventListener('visibilitychange', () => {
  if (!isNative && !document.hidden && wakeLock) { wakeLock = null; stayAwake(true); }
});

/** Android hardware/gesture back button. Return true if handled. */
export function onBack(handler: () => boolean) {
  if (!isNative) return;
  quiet(App.addListener('backButton', () => { if (!handler()) quiet(App.exitApp()); }));
}

/** Notify when the app goes to the background (to save progress). */
export function onPause(fn: () => void) {
  if (isNative) quiet(App.addListener('pause', fn));
  document.addEventListener('visibilitychange', () => document.hidden && fn());
}

export function lockPortrait() {
  if (isNative) quiet(ScreenOrientation.lock({ orientation: 'portrait' }));
}
