// Photo moderation page (admin.html). Approve or reject player submissions.
// Demo mode: works on the device/browser the photos were submitted from.
// Supabase mode: sign in with an admin account (see docs/COMMUNITY-PHOTOS.md).
import '@fontsource/luckiest-guy/400.css';
import '@fontsource/jost/500.css';
import '@fontsource/jost/600.css';
import './admin.css';
import { community, type Status, type Submission } from './community';

const root = document.getElementById('admin')!;
const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
let tab: Status = 'pending';
let signedIn = community.kind === 'demo';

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
      <h1>Photo review</h1>
      <p class="mode">${community.kind === 'demo'
        ? 'Demo mode: showing submissions from <b>this browser</b> only. Connect Supabase in src/config.ts to review everyone’s.'
        : 'Connected to Supabase.'}</p>
      <nav>${(['pending', 'approved', 'rejected'] as Status[]).map(s =>
        `<button class="${s === tab ? 'on' : ''}" data-tab="${s}">${s[0].toUpperCase() + s.slice(1)}</button>`).join('')}</nav>
    </header>
    <main id="list"><p class="empty">Loading…</p></main>`;
  root.querySelectorAll<HTMLButtonElement>('[data-tab]').forEach(b => (b.onclick = () => { tab = b.dataset.tab as Status; draw(); }));
  let rows: Submission[] = [];
  try { rows = await community.list(tab); }
  catch (e) { document.getElementById('list')!.innerHTML = `<p class="err">Could not load: ${esc(String(e))}</p>`; return; }
  const list = document.getElementById('list')!;
  if (!rows.length) { list.innerHTML = `<p class="empty">Nothing ${tab} right now. 🎉</p>`; return; }
  list.innerHTML = rows.map(r => `
    <article class="card" data-id="${esc(r.id)}">
      <a href="${esc(r.src)}" target="_blank" rel="noopener"><img src="${esc(r.src)}" alt="" loading="lazy"></a>
      <div class="meta">
        <p class="cap">${r.caption ? `“${esc(r.caption)}”` : '<i>No caption</i>'}</p>
        <p class="by">by ${esc(r.nickname || 'Anonymous')} · ${new Date(r.created_at).toLocaleString()}${r.reports ? ` · <b class="rep">⚑ ${r.reports} report${r.reports === 1 ? '' : 's'}</b>` : ''}</p>
        <div class="acts">
          ${tab !== 'approved' ? `<button class="ok" data-do="approved">✓ Approve</button>` : ''}
          ${tab !== 'rejected' ? `<button class="no" data-do="rejected">✕ Reject</button>` : ''}
          ${tab === 'rejected' ? `<button class="del" data-do="delete">Delete forever</button>` : ''}
        </div>
      </div>
    </article>`).join('');
  list.querySelectorAll<HTMLButtonElement>('[data-do]').forEach(b => (b.onclick = async () => {
    const card = b.closest<HTMLElement>('.card')!, id = card.dataset.id!;
    b.disabled = true;
    try {
      if (b.dataset.do === 'delete') await community.remove(id);
      else await community.setStatus(id, b.dataset.do as Status);
      card.classList.add('gone');
      setTimeout(() => { card.remove(); if (!list.querySelector('.card')) draw(); }, 250);
    } catch (e) { b.disabled = false; alert('Failed: ' + e); }
  }));
}

draw();
