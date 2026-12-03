// "Remove ads" — a one-time purchase.
//
// The store itself (App Store / Google Play billing) goes through RevenueCat once
// keys are set in config.ts; see docs/MONETIZATION.md for the ~20 lines to add.
// Until then:
//  - the paid edition build is always premium;
//  - the web/dev preview offers a pretend purchase so the flow can be tested.
import { config } from './config';
import { isNative } from './native';

const KEY = 'ff.premium';
const listeners: (() => void)[] = [];

export const premium = {
  get active(): boolean {
    if (config.paidEdition) return true;
    try { return localStorage.getItem(KEY) === '1'; } catch { return false; }
  },
  /** Is a real store connected? */
  get storeReady(): boolean {
    return isNative && !!(config.store.revenueCatAppleKey || config.store.revenueCatGoogleKey);
  },
  /** Web/dev preview: pretend purchases are allowed so the flow can be tried. */
  get demo(): boolean { return !isNative; },

  async buy(): Promise<'bought' | 'cancelled' | 'unavailable'> {
    if (this.storeReady) {
      // TODO(store): Purchases.purchaseStoreProduct(...) via RevenueCat — see docs/MONETIZATION.md
      return 'unavailable';
    }
    if (this.demo) { set(true); return 'bought'; }
    return 'unavailable';
  },
  async restore(): Promise<boolean> {
    if (this.storeReady) {
      // TODO(store): Purchases.restorePurchases() → check the "no_ads" entitlement
      return false;
    }
    return this.active;
  },
  /** Demo only: undo the pretend purchase. */
  reset() { set(false); },
  onChange(fn: () => void) { listeners.push(fn); },
};

function set(on: boolean) {
  try { on ? localStorage.setItem(KEY, '1') : localStorage.removeItem(KEY); } catch {}
  listeners.forEach(fn => fn());
}
