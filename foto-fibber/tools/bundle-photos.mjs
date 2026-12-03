#!/usr/bin/env node
// Copies the KEEP photos from tools/curated.json into public/photos/ and writes
// public/photos/manifest.json (with license + credit info for the in-app Credits).
import fs from 'node:fs';
import path from 'node:path';

const root = path.dirname(new URL(import.meta.url).pathname);
const cand = path.join(root, '.candidates');
const out = path.join(root, '..', 'public', 'photos');
const meta = JSON.parse(fs.readFileSync(path.join(cand, 'candidates.json'), 'utf8'));
const { keep } = JSON.parse(fs.readFileSync(path.join(root, 'curated.json'), 'utf8'));

fs.mkdirSync(out, { recursive: true });
const prev = fs.existsSync(path.join(out, 'manifest.json'))
  ? JSON.parse(fs.readFileSync(path.join(out, 'manifest.json'), 'utf8')).photos : [];
const byId = new Map(prev.map(p => [p.id, p]));

for (const id of keep) {
  const m = meta[id];
  const src = path.join(cand, `${id}.jpg`);
  if (!m || !fs.existsSync(src)) { if (!byId.has(id)) console.warn('missing', id); continue; }
  const file = `${id.slice(0, 8)}.jpg`;
  fs.copyFileSync(src, path.join(out, file));
  byId.set(id, {
    id, file, title: m.title ?? '', creator: m.creator ?? '', license: m.license,
    license_version: m.license_version, license_url: m.license_url, landing_url: m.landing_url, source: m.source,
  });
}
// Drop anything no longer kept.
const keepSet = new Set(keep);
for (const [id, p] of byId) if (!keepSet.has(id)) { byId.delete(id); fs.rmSync(path.join(out, p.file), { force: true }); }

const photos = [...byId.values()];
fs.writeFileSync(path.join(out, 'manifest.json'), JSON.stringify({ photos }, null, 1));
const bytes = photos.reduce((s, p) => s + fs.statSync(path.join(out, p.file)).size, 0);
console.log(`${photos.length} photos bundled (${(bytes / 1e6).toFixed(1)} MB)`);
