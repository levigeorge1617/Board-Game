// Community photos: players submit, an admin approves, everyone gets them in the deck.
//
// Two backends with the same interface:
//  - DEMO (default, no setup): everything stays in this browser/device (IndexedDB).
//    Lets you try the whole loop: submit in the game, approve in admin.html.
//  - SUPABASE (when config.community.supabaseUrl is set): a free hosted Postgres +
//    file storage. Schema, security rules and setup steps: supabase/schema.sql and
//    docs/COMMUNITY-PHOTOS.md. Talks to it with plain fetch(), no SDK.
import { config } from './config';
import type { Photo } from './photos';

export type Status = 'pending' | 'approved' | 'rejected';
export interface Submission {
  id: string; caption: string; nickname: string; status: Status;
  created_at: string; src: string; reports?: number;
}

// ---------------------------------------------------------------- reports
// Players can flag any photo (bundled pack or player-submitted), pick a reason and say why.
export const REPORT_REASONS = [
  { id: 'nsfw', icon: '🔞', label: 'Not safe for work' },
  { id: 'offensive', icon: '🚫', label: 'Offensive or hateful' },
  { id: 'privacy', icon: '🙅', label: 'Shows a child, or someone who didn’t agree' },
  { id: 'stolen', icon: '©️', label: 'Stolen or not theirs to share' },
  { id: 'fake', icon: '🤖', label: 'AI-made, edited or a meme' },
  { id: 'boring', icon: '😴', label: 'Not weird enough' },
  { id: 'broken', icon: '🖼️', label: 'Broken, blurry or won’t load' },
  { id: 'other', icon: '💬', label: 'Something else' },
] as const;
export type ReportReason = typeof REPORT_REASONS[number]['id'];
export const reasonInfo = (id: string) => REPORT_REASONS.find(r => r.id === id) ?? REPORT_REASONS[REPORT_REASONS.length - 1];

export interface ReportInput { photoId: string; community: boolean; reason: ReportReason; details: string; }
export interface Report { reason: ReportReason; details: string; created_at: string; }
/** All open reports for one photo, newest first. */
export interface ReportGroup {
  photoId: string; community: boolean; reports: Report[];
  /** Player photos only: the submission (for its picture, caption and status). */
  submission?: Submission;
}
/** What the admin decided: keep the photo (dismiss the reports) or remove it for everyone. */
export type Verdict = 'kept' | 'removed';

export interface Backend {
  readonly kind: 'demo' | 'supabase';
  submit(img: Blob, caption: string, nickname: string): Promise<void>;
  approved(): Promise<Photo[]>;
  report(r: ReportInput): Promise<void>;
  /** Photo ids an admin removed for everyone (bundled photos included). */
  blocked(): Promise<string[]>;
  // admin
  signIn(email: string, password: string): Promise<void>;
  list(status: Status): Promise<Submission[]>;
  setStatus(id: string, status: Status): Promise<void>;
  remove(id: string): Promise<void>;
  openReports(): Promise<ReportGroup[]>;
  resolve(photoId: string, verdict: Verdict): Promise<void>;
}

export const RULES = [
  'You took it, or you have the right to share it',
  'Safe for work: no nudity, gore, weapons, drugs or anything hateful',
  'No children as the subject, and no one who didn’t agree to be in it',
  'No screenshots, memes, text-heavy images or AI-generated pictures',
  'The weirder (and more real) the better',
];

const uuid = () => crypto.randomUUID?.() ?? 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
  const r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
});
const toPhoto = (s: { id: string; caption: string; nickname: string; src: string }): Photo => ({
  id: 'c-' + s.id, src: s.src, title: s.caption, creator: s.nickname, license: 'community', community: true,
});

/** Shrink to ≤1200px and re-encode as JPEG. Re-encoding drops EXIF, including GPS location. */
export async function prepareImage(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' } as ImageBitmapOptions);
  const scale = Math.min(1, 1200 / Math.max(bmp.width, bmp.height));
  const w = Math.round(bmp.width * scale), h = Math.round(bmp.height * scale);
  const cv = document.createElement('canvas');
  cv.width = w; cv.height = h;
  cv.getContext('2d')!.drawImage(bmp, 0, 0, w, h);
  bmp.close?.();
  return new Promise((res, rej) => cv.toBlob(b => (b ? res(b) : rej(new Error('encode failed'))), 'image/jpeg', 0.82));
}

// ---------------------------------------------------------------- demo (on-device)
type Store = 'subs' | 'reports' | 'blocked';
function idb(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open('ff-community', 2);
    r.onupgradeneeded = () => {
      const db = r.result, has = (n: string) => db.objectStoreNames.contains(n);
      if (!has('subs')) db.createObjectStore('subs', { keyPath: 'id' });
      if (!has('reports')) db.createObjectStore('reports', { keyPath: 'id', autoIncrement: true });
      if (!has('blocked')) db.createObjectStore('blocked', { keyPath: 'photo_id' });
    };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>, store: Store = 'subs'): Promise<T> {
  const db = await idb();
  return new Promise((res, rej) => {
    const req = fn(db.transaction(store, mode).objectStore(store));
    req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error);
  });
}
interface DemoReport extends Report { id?: number; photo_id: string; community: boolean; status: 'open' | Verdict; }
/** Bundle open reports by photo, most-reported first. */
function group(rows: { photo_id: string; community: boolean; reason: string; details: string; created_at: string }[],
  sub: (uuid: string) => Submission | undefined): ReportGroup[] {
  const by = new Map<string, ReportGroup>();
  for (const r of rows) {
    const g = by.get(r.photo_id) ?? { photoId: r.photo_id, community: r.community, reports: [] };
    g.reports.push({ reason: r.reason as ReportReason, details: r.details, created_at: r.created_at });
    by.set(r.photo_id, g);
  }
  const out = [...by.values()];
  for (const g of out) {
    g.reports.sort((a, b) => b.created_at.localeCompare(a.created_at));
    if (g.community) g.submission = sub(g.photoId.replace(/^c-/, ''));
  }
  return out.sort((a, b) => b.reports.length - a.reports.length || b.reports[0].created_at.localeCompare(a.reports[0].created_at));
}

interface DemoRow { id: string; blob: Blob; caption: string; nickname: string; status: Status; created_at: string; reports: number; }
const urls = new Map<string, string>();
const blobUrl = (r: DemoRow) => urls.get(r.id) ?? (urls.set(r.id, URL.createObjectURL(r.blob)), urls.get(r.id)!);

const demo: Backend = {
  kind: 'demo',
  async submit(blob, caption, nickname) {
    const row: DemoRow = { id: uuid(), blob, caption, nickname, status: 'pending', created_at: new Date().toISOString(), reports: 0 };
    await tx('readwrite', s => s.put(row));
  },
  async approved() {
    const rows = await tx<DemoRow[]>('readonly', s => s.getAll());
    return rows.filter(r => r.status === 'approved').map(r => toPhoto({ ...r, src: blobUrl(r) }));
  },
  async report(r) {
    const rec: DemoReport = { photo_id: r.photoId, community: r.community, reason: r.reason, details: r.details, created_at: new Date().toISOString(), status: 'open' };
    await tx('readwrite', s => s.add(rec), 'reports');
    if (!r.community) return;
    const row = await tx<DemoRow | undefined>('readonly', s => s.get(r.photoId.replace(/^c-/, '')));
    if (!row) return;
    row.reports++;
    if (row.reports >= 3 && row.status === 'approved') row.status = 'pending'; // same rule as the SQL trigger
    await tx('readwrite', s => s.put(row));
  },
  async blocked() {
    return (await tx<{ photo_id: string }[]>('readonly', s => s.getAll(), 'blocked')).map(b => b.photo_id);
  },
  async openReports() {
    const all = (await tx<DemoReport[]>('readonly', s => s.getAll(), 'reports')).filter(r => r.status === 'open');
    const subs = new Map((await tx<DemoRow[]>('readonly', s => s.getAll())).map(r => [r.id, r]));
    return group(all, id => {
      const r = subs.get(id);
      return r && { id: r.id, caption: r.caption, nickname: r.nickname, status: r.status, created_at: r.created_at, reports: r.reports, src: blobUrl(r) };
    });
  },
  async resolve(photoId, verdict) {
    const all = await tx<DemoReport[]>('readonly', s => s.getAll(), 'reports');
    for (const r of all) if (r.photo_id === photoId && r.status === 'open') await tx('readwrite', s => s.put({ ...r, status: verdict }), 'reports');
    if (photoId.startsWith('c-')) await demo.setStatus(photoId.slice(2), verdict === 'kept' ? 'approved' : 'rejected');
    else if (verdict === 'removed') await tx('readwrite', s => s.put({ photo_id: photoId }), 'blocked');
  },
  async signIn() { /* demo admin: anyone on this device */ },
  async list(status) {
    const rows = await tx<DemoRow[]>('readonly', s => s.getAll());
    return rows.filter(r => r.status === status)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .map(r => ({ id: r.id, caption: r.caption, nickname: r.nickname, status: r.status, created_at: r.created_at, reports: r.reports, src: blobUrl(r) }));
  },
  async setStatus(id, status) {
    const row = await tx<DemoRow | undefined>('readonly', s => s.get(id));
    if (row) { row.status = status; if (status === 'approved') row.reports = 0; await tx('readwrite', s => s.put(row)); }
    // Approving or rejecting also settles any open reports about it.
    if (status !== 'pending') {
      const all = await tx<DemoReport[]>('readonly', s => s.getAll(), 'reports');
      for (const r of all) if (r.photo_id === 'c-' + id && r.status === 'open')
        await tx('readwrite', s => s.put({ ...r, status: status === 'approved' ? 'kept' : 'removed' }), 'reports');
    }
  },
  async remove(id) { await tx('readwrite', s => s.delete(id)); },
};

// ---------------------------------------------------------------- Supabase (hosted)
function supabase(): Backend {
  const { supabaseUrl: url, supabaseAnonKey: anon, bucket } = config.community;
  let token = anon; // replaced by the admin's session token after signIn
  const h = (extra: Record<string, string> = {}) => ({ apikey: anon, Authorization: `Bearer ${token}`, ...extra });
  const ok = async (r: Response) => { if (!r.ok) throw new Error(`${r.status} ${await r.text()}`); return r; };
  const pub = (path: string) => `${url}/storage/v1/object/public/${bucket}/${path}`;
  type Row = { id: string; path: string; caption: string; nickname: string; status: Status; created_at: string; reports: number };
  const row2sub = (r: Row): Submission => ({ ...r, src: pub(r.path) });

  return {
    kind: 'supabase',
    async submit(blob, caption, nickname) {
      const id = uuid(), path = `${id}.jpg`;
      await ok(await fetch(`${url}/storage/v1/object/${bucket}/${path}`, {
        method: 'POST', headers: h({ 'Content-Type': 'image/jpeg', 'x-upsert': 'false' }), body: blob,
      }));
      await ok(await fetch(`${url}/rest/v1/submissions`, {
        method: 'POST', headers: h({ 'Content-Type': 'application/json', Prefer: 'return=minimal' }),
        body: JSON.stringify({ id, path, caption, nickname }),
      }));
    },
    async approved() {
      const r = await ok(await fetch(`${url}/rest/v1/submissions?status=eq.approved&select=id,path,caption,nickname&order=created_at.desc&limit=1000`, { headers: h() }));
      return ((await r.json()) as Row[]).map(x => toPhoto({ ...x, src: pub(x.path) }));
    },
    async report(r) {
      await ok(await fetch(`${url}/rest/v1/reports`, {
        method: 'POST', headers: h({ 'Content-Type': 'application/json', Prefer: 'return=minimal' }),
        body: JSON.stringify({
          photo_id: r.photoId, submission_id: r.community ? r.photoId.replace(/^c-/, '') : null,
          reason: r.reason, details: r.details.slice(0, 300),
        }),
      }));
    },
    async blocked() {
      const r = await ok(await fetch(`${url}/rest/v1/blocked_photos?select=photo_id&limit=5000`, { headers: h() }));
      return ((await r.json()) as { photo_id: string }[]).map(b => b.photo_id);
    },
    async openReports() {
      const r = await ok(await fetch(`${url}/rest/v1/reports?status=eq.open&select=photo_id,submission_id,reason,details,created_at&order=created_at.desc&limit=1000`, { headers: h() }));
      const rows = ((await r.json()) as { photo_id: string; submission_id: string | null; reason: string; details: string; created_at: string }[])
        .map(x => ({ ...x, community: !!x.submission_id }));
      const ids = [...new Set(rows.filter(x => x.submission_id).map(x => x.submission_id!))];
      const subs = new Map<string, Submission>();
      if (ids.length) {
        const sr = await ok(await fetch(`${url}/rest/v1/submissions?id=in.(${ids.join(',')})&select=*`, { headers: h() }));
        for (const x of (await sr.json()) as Row[]) subs.set(x.id, row2sub(x));
      }
      return group(rows, id => subs.get(id));
    },
    async resolve(photoId, verdict) {
      await ok(await fetch(`${url}/rest/v1/reports?photo_id=eq.${encodeURIComponent(photoId)}&status=eq.open`, {
        method: 'PATCH', headers: h({ 'Content-Type': 'application/json', Prefer: 'return=minimal' }),
        body: JSON.stringify({ status: verdict }),
      }));
      if (photoId.startsWith('c-')) await this.setStatus(photoId.slice(2), verdict === 'kept' ? 'approved' : 'rejected');
      else if (verdict === 'removed') await ok(await fetch(`${url}/rest/v1/blocked_photos`, {
        method: 'POST', headers: h({ 'Content-Type': 'application/json', Prefer: 'return=minimal,resolution=ignore-duplicates' }),
        body: JSON.stringify({ photo_id: photoId }),
      }));
    },
    async signIn(email, password) {
      const r = await ok(await fetch(`${url}/auth/v1/token?grant_type=password`, {
        method: 'POST', headers: { apikey: anon, 'Content-Type': 'application/json' }, body: JSON.stringify({ email, password }),
      }));
      token = (await r.json()).access_token;
    },
    async list(status) {
      const r = await ok(await fetch(`${url}/rest/v1/submissions?status=eq.${status}&select=*&order=created_at.desc&limit=200`, { headers: h() }));
      return ((await r.json()) as Row[]).map(row2sub);
    },
    async setStatus(id, status) {
      await ok(await fetch(`${url}/rest/v1/submissions?id=eq.${id}`, {
        method: 'PATCH', headers: h({ 'Content-Type': 'application/json', Prefer: 'return=minimal' }),
        body: JSON.stringify(status === 'approved' ? { status, reports: 0 } : { status }),
      }));
      if (status !== 'pending') await ok(await fetch(`${url}/rest/v1/reports?photo_id=eq.c-${id}&status=eq.open`, {
        method: 'PATCH', headers: h({ 'Content-Type': 'application/json', Prefer: 'return=minimal' }),
        body: JSON.stringify({ status: status === 'approved' ? 'kept' : 'removed' }),
      }));
    },
    async remove(id) {
      await ok(await fetch(`${url}/storage/v1/object/${bucket}/${id}.jpg`, { method: 'DELETE', headers: h() }));
      await ok(await fetch(`${url}/rest/v1/submissions?id=eq.${id}`, { method: 'DELETE', headers: h() }));
    },
  };
}

export const community: Backend = config.community.supabaseUrl && config.community.supabaseAnonKey ? supabase() : demo;

// ---------------------------------------------------------------- sending reports from the game
// A report made offline (no signal at the party) is kept and sent on the next launch.
const QUEUE_KEY = 'ff.reportQueue', DONE_KEY = 'ff.reported';
const readJSON = <T>(k: string, d: T): T => { try { return JSON.parse(localStorage.getItem(k) ?? '') ?? d; } catch { return d; } };
const writeJSON = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

/** Has this device already reported the photo? (One report per photo per device.) */
export const alreadyReported = (photoId: string) => readJSON<string[]>(DONE_KEY, []).includes(photoId);

export async function sendReport(r: ReportInput) {
  writeJSON(DONE_KEY, [...readJSON<string[]>(DONE_KEY, []), r.photoId].slice(-500));
  try { await community.report(r); }
  catch { writeJSON(QUEUE_KEY, [...readJSON<ReportInput[]>(QUEUE_KEY, []), r].slice(-50)); }
}
export async function flushReports() {
  const q = readJSON<ReportInput[]>(QUEUE_KEY, []);
  if (!q.length) return;
  const left: ReportInput[] = [];
  for (const r of q) { try { await community.report(r); } catch { left.push(r); } }
  writeJSON(QUEUE_KEY, left);
}
