// Bundled photo pack. Built by tools/bundle-photos.mjs -> public/photos/manifest.json
export interface Photo {
  id: string; src: string; title: string; creator: string;
  license: string; license_version?: string; license_url?: string; landing_url?: string;
}

const SEEN_KEY = 'ff.seen';
let all: Photo[] = [];

export async function loadPhotos(): Promise<Photo[]> {
  const res = await fetch('photos/manifest.json');
  const data = await res.json();
  all = (data.photos as any[]).map(p => ({ ...p, src: `photos/${p.file}` }));
  // Warm the cache so tiles flip instantly.
  all.slice(0, 12).forEach(p => { const i = new Image(); i.src = p.src; });
  return all;
}

/** Draw n photos, preferring ones this device hasn't shown recently. */
export function drawPhotos(n: number): Photo[] {
  let seen: string[] = [];
  try { seen = JSON.parse(localStorage.getItem(SEEN_KEY) ?? '[]'); } catch {}
  let fresh = all.filter(p => !seen.includes(p.id));
  if (fresh.length < n) { seen = []; fresh = [...all]; }
  const picked = shuffle(fresh).slice(0, n);
  seen.push(...picked.map(p => p.id));
  try { localStorage.setItem(SEEN_KEY, JSON.stringify(seen)); } catch {}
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
  const title = p.title ? `“${esc(p.title.slice(0, long ? 80 : 40))}”` : 'Photo';
  const by = p.creator ? ` by ${esc(p.creator.slice(0, 40))}` : '';
  const lic = p.license_url ? `<a href="${esc(p.license_url)}" target="_blank" rel="noopener">${licenseLabel(p)}</a>` : licenseLabel(p);
  const t = p.landing_url && long ? `<a href="${esc(p.landing_url)}" target="_blank" rel="noopener">${title}</a>` : title;
  return `${t}${by} · ${lic}`;
}
