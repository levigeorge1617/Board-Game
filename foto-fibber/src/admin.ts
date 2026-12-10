// Photo moderation page (admin.html). Approve or reject player submissions.
// Demo mode: works on the device/browser the photos were submitted from.
// Supabase mode: sign in with an admin account (see docs/COMMUNITY-PHOTOS.md).
import '@fontsource/luckiest-guy/400.css';
import '@fontsource/jost/500.css';
import '@fontsource/jost/600.css';
import './admin.css';
import { community, reasonInfo, type ReportGroup, type Status, type Submission, type Verdict } from './community';

// Photo moderation page (admin.html): new player photos, and reports about any photo.
const root = document.getElementById('admin')!;
const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
type Tab = 'reports' | Status;
const TABS: [Tab, string][] = [['pending', 'New photos'], ['reports', 'Reports'], ['approved', 'Approved'], ['rejected', 'Rejected']];
let tab: Tab = 'pending';
let signedIn = community.kind === 'demo';
const when = (iso: string) => new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });

// Bundled photos, so reports about them can show the picture and credit.
type PackPhoto = { id: string; file: string; title: string; creator: string };
let pack: Map<string, PackPhoto> | null = null;
async function packPhotos() {
  if (!pack) {
    try { pack = new Map(((await (await fetch('photos/manifest.json')).json()).photos as PackPhoto[]).map(p => [p.id, p])); }
    catch { pack = new Map(); }
  }
  return pack;
}

function login(err = '') {
  root.innerHTML = `
    <form class="card login" id="f">
      <h1>Foto Fibber · Admin</h1>
      <input name="email" type="email" placeholder="Admin email" autocomplete="username" required>
      <input name="pw" type="password" placeholder="Password" autocomplete="current-password" required>
      ${err ? `<p class="err">${esc(err)}</p>` : ''}
      <button>Sign in</button>
    </form>`;
  document.getElementById('f')!.addEventListener('submit', async e => {
    e.preventDefault();
    const fd = new FormData(e.target as HTMLFormElement);
    try { await community.signIn(String(fd.get('email')), String(fd.get('pw'))); signedIn = true; draw(); }
    catch { login('Sign-in failed. Check the email and password.'); }
  });
}

async function draw() {
  if (!signedIn) return login();
  root.innerHTML = `
    <header>
      ${community.kind === 'demo' ? `<a class="back" href="index.html">← Back to the game</a>` : ''}
      <h1>Photo review</h1>
      <p class="mode">${community.kind === 'demo'
        ? 'Demo mode: showing photos and reports from <b>this browser</b> only. Connect Supabase in src/config.ts to review everyone’s.'
        : 'Connected to Supabase.'}</p>
      <nav>${TABS.map(([t, label]) => `<button class="${t === tab ? 'on' : ''}" data-tab="${t}">${label}<span class="count" data-count="${t}"></span></button>`).join('')}</nav>
    </header>
    <main id="list"><p class="empty">Loading…</p></main>`;
  root.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach(b => (b.onclick = () => { tab = b.dataset.tab as Tab; draw(); }));
  counts();
  const list = document.getElementById('list')!;
  try {
    if (tab === 'reports') await drawReports(list);
    else await drawSubmissions(list, tab);
  } catch (e) { list.innerHTML = `<p class="err">Could not load: ${esc(String(e))}</p>`; }
}

/** Badges on the two tabs that need attention. */
async function counts() {
  const set = (t: Tab, n: number) => { const el = root.querySelector(`[data-count="${t}"]`); if (el) el.textContent = n ? String(n) : ''; };
  community.list('pending').then(r => set('pending', r.length)).catch(() => {});
  community.openReports().then(r => set('reports', r.length)).catch(() => {});
}

const gone = (card: HTMLElement, list: HTMLElement) => {
  card.classList.add('gone');
  setTimeout(() => { card.remove(); if (!list.querySelector('.card')) draw(); else counts(); }, 250);
};

async function drawSubmissions(list: HTMLElement, status: Status) {
  const rows: Submission[] = await community.list(status);
  if (!rows.length) { list.innerHTML = `<p class="empty">Nothing ${status === 'pending' ? 'waiting for review' : status} right now. 🎉</p>`; return; }
  list.innerHTML = rows.map(r => `
    <article class="card" data-id="${esc(r.id)}">
      <a href="${esc(r.src)}" target="_blank" rel="noopener"><img src="${esc(r.src)}" alt="" loading="lazy"></a>
      <div class="meta">
        <p class="cap">${r.caption ? `“${esc(r.caption)}”` : '<i>No caption</i>'}</p>
        <p class="by">by ${esc(r.nickname || 'Anonymous')} · ${when(r.created_at)}</p>
        ${r.reports ? `<p class="rep">⚑ Reported ${r.reports} time${r.reports === 1 ? '' : 's'}. <button class="link" data-goto="reports">See why</button></p>` : ''}
        <div class="acts">
          ${status !== 'approved' ? `<button class="ok" data-do="approved">✓ Approve</button>` : ''}
          ${status !== 'rejected' ? `<button class="no" data-do="rejected">✕ Reject</button>` : ''}
          ${status === 'rejected' ? `<button class="del" data-do="delete">Delete forever</button>` : ''}
        </div>
      </div>
    </article>`).join('');
  list.querySelectorAll<HTMLButtonElement>('[data-goto]').forEach(b => (b.onclick = () => { tab = 'reports'; draw(); }));
  list.querySelectorAll<HTMLButtonElement>('[data-do]').forEach(b => (b.onclick = async () => {
    const card = b.closest<HTMLElement>('.card')!, id = card.dataset.id!;
    b.disabled = true;
    try {
      if (b.dataset.do === 'delete') await community.remove(id);
      else await community.setStatus(id, b.dataset.do as Status);
      gone(card, list);
    } catch (e) { b.disabled = false; alert('Failed: ' + e); }
  }));
}

async function drawReports(list: HTMLElement) {
  const [groups, packs] = await Promise.all([community.openReports(), packPhotos()]);
  if (!groups.length) { list.innerHTML = `<p class="empty">No open reports. 🎉</p>`; return; }
  const view = (g: ReportGroup) => {
    if (g.community) {
      const s = g.submission;
      return { src: s?.src ?? '', title: s?.caption ? `“${s.caption}”` : 'Player photo',
        by: `Player photo by ${s?.nickname || 'Anonymous'}${s ? ` · now ${s.status}` : ' · already deleted'}` };
    }
    const p = packs.get(g.photoId);
    return { src: p ? `photos/${p.file}` : '', title: p?.title ? `“${p.title}”` : 'Built-in photo',
      by: `Built-in photo${p?.creator ? ` by ${p.creator}` : ''}${p ? '' : ' · not in this build'}` };
  };
  list.innerHTML = groups.map(g => {
    const v = view(g), n = g.reports.length;
    const tally = new Map<string, number>();
    g.reports.forEach(r => tally.set(r.reason, (tally.get(r.reason) ?? 0) + 1));
    return `
    <article class="card report" data-id="${esc(g.photoId)}">
      ${v.src ? `<a href="${esc(v.src)}" target="_blank" rel="noopener"><img src="${esc(v.src)}" alt="" loading="lazy"></a>` : '<div class="noimg">No picture</div>'}
      <div class="meta">
        <p class="cap">${esc(v.title)}</p>
        <p class="by">${esc(v.by)}</p>
        <p class="rep">⚑ ${n} report${n === 1 ? '' : 's'}</p>
        <div class="tally">${[...tally].map(([r, k]) => `<span>${reasonInfo(r).icon} ${esc(reasonInfo(r).label)}${k > 1 ? ` <b>×${k}</b>` : ''}</span>`).join('')}</div>
        <ul class="why">${g.reports.map(r => `
          <li><span>${reasonInfo(r.reason).icon}</span><div>${r.details ? `“${esc(r.details)}”` : `<i>${esc(reasonInfo(r.reason).label)}, no details</i>`}<small>${when(r.created_at)}</small></div></li>`).join('')}
        </ul>
        <div class="acts">
          <button class="ok" data-verdict="kept">✓ Keep photo</button>
          <button class="no" data-verdict="removed">✕ Remove for everyone</button>
        </div>
      </div>
    </article>`;
  }).join('');
  list.querySelectorAll<HTMLButtonElement>('[data-verdict]').forEach(b => (b.onclick = async () => {
    const card = b.closest<HTMLElement>('.card')!;
    const verdict = b.dataset.verdict as Verdict;
    if (verdict === 'removed' && !confirm('Remove this photo from everyone’s game?')) return;
    card.querySelectorAll('button').forEach(x => (x.disabled = true));
    try { await community.resolve(card.dataset.id!, verdict); gone(card, list); }
    catch (e) { card.querySelectorAll('button').forEach(x => (x.disabled = false)); alert('Failed: ' + e); }
  }));
}

draw();
