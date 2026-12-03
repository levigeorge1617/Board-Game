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

export interface Backend {
  readonly kind: 'demo' | 'supabase';
  submit(img: Blob, caption: string, nickname: string): Promise<void>;
  approved(): Promise<Photo[]>;
  report(photoId: string, reason: string): Promise<void>;
  // admin
  signIn(email: string, password: string): Promise<void>;
  list(status: Status): Promise<Submission[]>;
  setStatus(id: string, status: Status): Promise<void>;
  remove(id: string): Promise<void>;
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
function idb(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open('ff-community', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('subs', { keyPath: 'id' });
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
async function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await idb();
  return new Promise((res, rej) => {
    const req = fn(db.transaction('subs', mode).objectStore('subs'));
    req.onsuccess = () => res(req.result); req.onerror = () => rej(req.error);
  });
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
  async report(photoId) {
    const row = await tx<DemoRow | undefined>('readonly', s => s.get(photoId.replace(/^c-/, '')));
    if (!row) return;
    row.reports++;
    if (row.reports >= 3) row.status = 'pending'; // pulled back for review (same rule as the SQL trigger)
    await tx('readwrite', s => s.put(row));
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
    async report(photoId, reason) {
      await ok(await fetch(`${url}/rest/v1/reports`, {
        method: 'POST', headers: h({ 'Content-Type': 'application/json', Prefer: 'return=minimal' }),
        body: JSON.stringify({ submission_id: photoId.replace(/^c-/, ''), reason }),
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
    },
    async remove(id) {
      await ok(await fetch(`${url}/storage/v1/object/${bucket}/${id}.jpg`, { method: 'DELETE', headers: h() }));
      await ok(await fetch(`${url}/rest/v1/submissions?id=eq.${id}`, { method: 'DELETE', headers: h() }));
    },
  };
}

export const community: Backend = config.community.supabaseUrl && config.community.supabaseAnonKey ? supabase() : demo;
