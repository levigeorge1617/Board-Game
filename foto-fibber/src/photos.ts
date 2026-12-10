// Bundled photo pack. Built by tools/bundle-photos.mjs -> public/photos/manifest.json
export interface Photo {
  id: string; src: string; title: string; creator: string;
  license: string; license_version?: string; license_url?: string; landing_url?: string;
  /** Player-submitted (community) photo: shown with "Submitted by". */
  community?: boolean;
}

const SEEN_KEY = 'ff.seen';
const HIDDEN_KEY = 'ff.hidden';
let base: Photo[] = [];
let extra: Photo[] = [];
let all: Photo[] = [];
/** Removed for everyone by a moderator (fetched at launch, so it works without an app update). */
let blocked = new Set<string>();
const rebuild = () => { const h = hidden(); all = [...base, ...extra].filter(p => !h.has(p.id) && !blocked.has(p.id)); };
export function setBlocked(ids: string[]) { blocked = new Set(ids); rebuild(); }
function hidden(): Set<string> { try { return new Set(JSON.parse(localStorage.getItem(HIDDEN_KEY) ?? '[]')); } catch { return new Set(); } }

export async function loadPhotos(): Promise<Photo[]> {
  // Always ask for the current photo list: a cached old copy would hide newly added photos.
  // (?v= changes with every build; no-cache still revalidates within a build.)
  const res = await fetch(`photos/manifest.json?v=${__BUILD_ID__}`, { cache: 'no-cache' });
  const data = await res.json();
  base = (data.photos as any[]).map(p => ({ ...p, src: `photos/${p.file}` }));
  rebuild();
  // Warm the cache so tiles flip instantly.
  all.slice(0, 12).forEach(p => { const i = new Image(); i.src = p.src; });
  return all;
}

/** Replace the community (player-submitted) part of the deck. */
export function setCommunityPhotos(list: Photo[]) { extra = list; rebuild(); }
export const communityCount = () => extra.length;

/** Never show this photo again on this device (after a report). */
export function hidePhoto(id: string) {
  const h = hidden(); h.add(id);
  try { localStorage.setItem(HIDDEN_KEY, JSON.stringify([...h])); } catch {}
  rebuild();
}

export const photoCount = () => all.length;
export const allPhotos = () => all;
/** Forget which photos this device has seen, so the whole deck feels fresh again. */
export function resetSeen() { try { localStorage.removeItem(SEEN_KEY); } catch {} }

function readSeen(): string[] {
  try { return JSON.parse(localStorage.getItem(SEEN_KEY) ?? '[]'); } catch { return []; }
}

/** A photo only counts as used once someone actually flips it. */
export function markSeen(id: string) {
  const seen = readSeen().filter(s => s !== id);
  seen.push(id);
  try { localStorage.setItem(SEEN_KEY, JSON.stringify(seen)); } catch {}
}

/** Draw n photos, preferring ones this device hasn't revealed yet; skip `exclude`. */
export function drawPhotos(n: number, exclude: string[] = []): Photo[] {
  const seen = new Set(readSeen());
  const pool = all.filter(p => !exclude.includes(p.id));
  const fresh = shuffle(pool.filter(p => !seen.has(p.id)));
  // Not enough unseen photos left: top up with the ones seen longest ago.
  if (fresh.length < n) {
    const order = readSeen();
    const old = pool.filter(p => seen.has(p.id)).sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
    fresh.push(...old.slice(0, n - fresh.length));
  }
  const picked = fresh.slice(0, n);
  picked.forEach(p => { const i = new Image(); i.src = p.src; });
  return picked;
}

function shuffle<T>(a: T[]): T[] {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export function licenseLabel(p: Photo): string {
  const v = p.license_version && p.license_version !== 'N/A' ? ' ' + p.license_version : '';
  switch (p.license) {
    case 'cc0': return 'CC0';
    case 'pdm': return 'Public domain';
    case 'by': return 'CC BY' + v;
    case 'by-sa': return 'CC BY-SA' + v;
    default: return p.license.toUpperCase() + v;
  }
}

const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

export function creditLine(p: Photo, long = false): string {
  if (p.community) {
    const cap = p.title ? `“${esc(p.title.slice(0, long ? 80 : 40))}” · ` : '';
    return `${cap}Submitted by ${esc((p.creator || 'a player').slice(0, 30))}`;
  }
  const title = p.title ? `“${esc(p.title.slice(0, long ? 80 : 40))}”` : 'Photo';
  const by = p.creator ? ` by ${esc(p.creator.slice(0, 40))}` : '';
  const lic = p.license_url ? `<a href="${esc(p.license_url)}" target="_blank" rel="noopener">${licenseLabel(p)}</a>` : licenseLabel(p);
  const t = p.landing_url && long ? `<a href="${esc(p.landing_url)}" target="_blank" rel="noopener">${title}</a>` : title;
  return `${t}${by} · ${lic}`;
}
