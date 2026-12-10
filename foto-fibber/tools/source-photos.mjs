#!/usr/bin/env node
// Finds REAL, openly-licensed photos of absurd things via the Openverse API
// (aggregates Flickr, Wikimedia Commons, etc.), downloads candidates for review.
//
//   node tools/source-photos.mjs [--per 6] [--from 0] [--to 999]
//
// Output: tools/.candidates/<id>.jpg + tools/.candidates/candidates.json
// Next step: review them (tools/review.html) and run tools/bundle-photos.mjs.
//
// Licenses requested: CC0, Public Domain Mark, CC BY, CC BY-SA. All allow
// commercial use; BY/BY-SA require credit (shown on the in-app Credits screen).
// Openverse filters mature content by default; every photo is still reviewed by hand.

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const root = path.dirname(new URL(import.meta.url).pathname);
const outDir = path.join(root, '.candidates');
const metaFile = path.join(outDir, 'candidates.json');
fs.mkdirSync(outDir, { recursive: true });

const arg = (name, def) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? Number(process.argv[i + 1]) : def;
};
const PER = arg('per', 6), FROM = arg('from', 0), TO = arg('to', 9999);
// --wildcard N : instead of the themed list, search N random everyday words
// ("imgur roulette" serendipity, but still licensed + SFW-filtered + reviewed).
const WILDCARD = arg('wildcard', 0);

const readList = f => fs.readFileSync(path.join(root, f), 'utf8')
  .split('\n').map(s => s.trim()).filter(s => s && !s.startsWith('#'));
const queries = WILDCARD
  ? readList('wildcard-words.txt').sort(() => Math.random() - 0.5).slice(0, WILDCARD)
  : readList('queries.txt').slice(FROM, TO);

const meta = fs.existsSync(metaFile) ? JSON.parse(fs.readFileSync(metaFile, 'utf8')) : {};
// Photos already reviewed (kept or rejected) are never fetched again.
const curated = JSON.parse(fs.readFileSync(path.join(root, 'curated.json'), 'utf8'));
const reviewed = new Set([...(curated.keep ?? []), ...(curated.reject ?? [])]);
const UA = 'FotoFibberAssetTool/0.1 (open-license photo curation)';
const sleep = ms => new Promise(r => setTimeout(r, ms));
// Sources that are almost always mundane (map-grid survey photos, museum scans).
const BORING = ['geographorguk', 'thorvaldsensmuseum', 'nappy'];
const AI_WORDS = ['midjourney', 'stable diffusion', 'stablediffusion', 'dall-e', 'dalle', 'ai generated',
  'ai-generated', 'aiart', 'ai art', 'generative', 'render', '3d model', 'blender', 'second life', 'secondlife', 'opensim', 'avatar', 'bento', 'nsfw', 'sexy', 'lingerie', 'bikini'];

async function search(q) {
  const u = new URL('https://api.openverse.org/v1/images/');
  u.search = new URLSearchParams({
    q, license: 'cc0,pdm,by,by-sa', category: 'photograph', mature: 'false',
    size: 'medium,large', page_size: String(PER * 3),
    // Real snapshots only: skip museum/engraving archives.
    source: 'flickr,wikimedia,stocksnap',
  });
  for (let attempt = 0; attempt < 4; attempt++) {
    const res = await fetch(u, { headers: { 'User-Agent': UA } });
    if (res.status === 429) { await sleep(15000 * (attempt + 1)); continue; }
    if (!res.ok) throw new Error(`search ${res.status}`);
    return (await res.json()).results;
  }
  throw new Error('rate limited');
}

async function download(r) {
  const file = path.join(outDir, `${r.id}.jpg`);
  if (fs.existsSync(file)) return true;
  const res = await fetch(r.url, { headers: { 'User-Agent': UA } });
  if (!res.ok) return false;
  const tmp = file + '.src';
  fs.writeFileSync(tmp, Buffer.from(await res.arrayBuffer()));
  try {
    // Normalise: max 1000px long side, JPEG ~q80, strip metadata.
    execFileSync('ffmpeg', ['-nostdin', '-v', 'error', '-y', '-i', tmp, '-vf',
      "scale='if(gt(iw,ih),min(1000,iw),-2)':'if(gt(iw,ih),-2,min(1000,ih))'",
      '-q:v', '4', '-map_metadata', '-1', file]);
    return true;
  } catch { return false; } finally { fs.rmSync(tmp, { force: true }); }
}

for (const q of queries) {
  let got = 0;
  try {
    for (const r of await search(q)) {
      if (got >= PER) break;
      if (BORING.includes(r.source) || meta[r.id] || reviewed.has(r.id)) continue;
      if (r.width && r.height && Math.min(r.width, r.height) < 400) continue;
      const words = [r.title, ...(r.tags ?? []).map(t => t.name)].join(' ').toLowerCase();
      if (AI_WORDS.some(w => words.includes(w))) continue; // no AI renders
      if (!(await download(r).catch(() => false))) continue;
      meta[r.id] = {
        id: r.id, query: q, title: r.title, creator: r.creator, creator_url: r.creator_url,
        license: r.license, license_version: r.license_version, license_url: r.license_url,
        source: r.source, landing_url: r.foreign_landing_url, attribution: r.attribution,
      };
      got++;
    }
  } catch (e) { console.warn(`! ${q}: ${e.message}`); }
  console.log(`${String(got).padStart(2)}  ${q}`);
  fs.writeFileSync(metaFile, JSON.stringify(meta, null, 1));
  await sleep(1200);
}
console.log(`\n${Object.keys(meta).length} candidates in ${outDir}`);
