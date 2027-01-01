/*
 * PlayController — the in-game HUD overlaid on the board in Play mode:
 * deck/discard piles, a private hand tray, hero/monster popover cards,
 * a virtual dice roller (each character's own dice) and the monster grid roller.
 * All state lives in GameState (js/gamestate.js) and syncs across tabs.
 */
const PH_BACKS = { White: 'css/CardBACK2.png', Black: 'css/CardBACK.png' };
const PH_EMBLEM = { hero: 'css/good.png', monster: 'css/bad.png' };
const PH_COLOR = { RED: '#ff3333', YELLOW: '#ffd21f', GREEN: '#33cc44', BLUE: '#3366ff', PURPLE: '#9933ff', MONSTER: '#5c1020' };
// the same colours, lightened where needed so names stay readable as text on the dark panels
const PH_INK = { RED: '#ff6b62', YELLOW: '#ffd84a', GREEN: '#56d568', BLUE: '#86a5ff', PURPLE: '#c08aff', MONSTER: '#ff6b7d' };
const PH_DICE = [4, 6, 8, 10, 12, 20];
const ICON_SKULL = '<svg class="ci ci-skull" viewBox="0 0 24 24"><path fill="currentColor" d="M12 2a8 8 0 0 0-8 8v3.2c0 1 .5 1.9 1.4 2.4l1.1.6V19a1 1 0 0 0 1 1h1v-2h1v2h2v-2h1v2h1a1 1 0 0 0 1-1v-2.8l1.1-.6c.9-.5 1.4-1.4 1.4-2.4V10a8 8 0 0 0-8-8Zm-3 9a1.6 1.6 0 1 1 0-3.2 1.6 1.6 0 0 1 0 3.2Zm6 0a1.6 1.6 0 1 1 0-3.2 1.6 1.6 0 0 1 0 3.2Z"/></svg>';
const ICON_CARD = '<svg class="ci ci-card" viewBox="0 0 24 24"><rect x="5" y="2.5" width="14" height="19" rx="2.5" fill="none" stroke="currentColor" stroke-width="2"/><path fill="currentColor" d="M12 8.2 14.6 12 12 15.8 9.4 12z"/></svg>';
const ICON_SHIELD = '<svg class="ci ci-shield" viewBox="0 0 24 24"><path fill="currentColor" d="M12 2 4 5v6c0 4.5 3.2 8.6 8 11 4.8-2.4 8-6.5 8-11V5l-8-3Z"/></svg>';

class PlayController {
    constructor(app) {
        this.app = app;
        this.gs = new GameState();
        this.openSeatId = null;      // character popover currently open (local)
        // small screens (phones, or any short landscape screen): the hand starts folded so the board is visible
        this.smallScreen = () => !!(window.matchMedia && window.matchMedia('(max-width: 820px), (max-height: 520px)').matches);
        this.handOpen = !this.smallScreen();
        this.logCollapsed = this.smallScreen();   // small screens: the log starts as a one-line ticker
        this.popKind = null;         // what #ph-pop shows: 'sheet' | 'card' | 'seats' | 'discard' | null
        this.atkTarget = {};         // attacker id → the target last picked for it
        this.built = false;
        this.dragPiece = null;
        this.gs.subscribe(() => { if (this.app.appMode === 'play') { this.render(); this.app.renderer.draw(); } });
    }

    // ---- board piece dragging (called from AppController canvas events) ---
    pieceAt(x, y) {
        if (!this.gs.state.started) return null;
        const all = this.gs.state.seats.concat(this.gs.state.minions || []);
        for (let i = all.length - 1; i >= 0; i--) if (all[i].x === x && all[i].y === y) return all[i].id;
        return null;
    }
    onPieceDown(x, y) {
        const id = this.pieceAt(x, y); if (!id) return false;
        const ent = this.gs.combatant(id); if (!ent) return false;
        this.dragPiece = { seatId: id, x, y, sx: ent.x, sy: ent.y };
        return true;
    }
    onPieceMove(x, y) {
        if (!this.dragPiece) return false;
        const b = this.app.board;
        this.dragPiece.x = Math.max(0, Math.min(b.cols - 1, x));
        this.dragPiece.y = Math.max(0, Math.min(b.rows - 1, y));
        this.app.renderer.draw();
        return true;
    }
    onPieceUp() {
        if (!this.dragPiece) return false;
        const d = this.dragPiece; this.dragPiece = null;
        if (d.x === d.sx && d.y === d.sy) { if (this.app.appMode === 'play') this.openPopover(d.seatId); }   // click = open sheet
        else this.gs.movePiece(d.seatId, d.x, d.y);                     // drag = move
        this.app.renderer.draw();
        return true;
    }

    activate() {
        if (!this.built) { this.build(); this.built = true; }
        document.getElementById('play-hud').style.display = 'block';
        const side = document.getElementById('play-sidebar'); if (side) side.style.display = 'flex';
        this.maybeAutoConnect();
        this.render();
    }

    // Auto-join from a shared ?room=CODE link (host from ?host= or config).
    maybeAutoConnect() {
        if (this._autoTried) return; this._autoTried = true;
        const params = new URLSearchParams(location.search);
        const room = params.get('room');
        const host = params.get('host') || window.GAME_SERVER;
        if (room && host && this.gs.status === 'offline') this.gs.connect(host, room);
    }
    deactivate() {
        const h = document.getElementById('play-hud'); if (h) h.style.display = 'none';
        if (this.app.renderer) this.app.renderer.topInset = 0;   // no seat bar over the board outside Play
        const side = document.getElementById('play-sidebar'); if (side) side.style.display = 'none';
    }

    build() {
        const hud = document.getElementById('play-hud');
        // Board overlay: only the top bar, the log, the played-card banner, the
        // bottom hand tray and the popover live here now. The dice roller, roll
        // numbers, combat and decks all moved into the left sidebar trays.
        hud.innerHTML =
            '<div id="ph-roster"></div>' +
            '<div id="ph-log"></div>' +
            '<div id="ph-legend" class="ph-legend" style="display:none"></div>' +
            '<div id="ph-played"></div>' +
            '<div id="ph-hand" class="ph-hand"></div>' +
            '<div id="ph-viewctl" class="ph-viewctl"></div>' +
            '<button id="ph-offscreen" class="ph-offscreen" style="display:none" title="The monster is off-screen — tap to look"></button>' +
            '<div id="ph-pop" class="ph-pop" style="display:none;"></div>';
        // board view helpers: keep a fitted board fitted when the screen turns or the
        // hand opens; point at the monster when it is off-screen
        this.app.renderer.onAfterDraw = () => this.updateOffscreen();
        window.addEventListener('resize', () => {
            if (this.app.appMode !== 'play') return;
            const r = this.app.renderer, was = r.isFitted();
            setTimeout(() => { this.syncHandInset(); if (was) r.fitBoard(false); }, 120);
        });
        const hand = document.getElementById('ph-hand');
        hand.addEventListener('transitionend', () => {
            const r = this.app.renderer, was = r.isFitted();
            this.syncHandInset(); if (was) r.refit(true); else r.draw();
        });
        document.addEventListener('change', (e) => { if (e.target.matches && e.target.matches('.ph-atk-target')) this.atkTarget[e.target.dataset.by] = e.target.value; });
        hud.addEventListener('click', (e) => {
            if (e.target.id === 'ph-pop') return this.closePopover();
            // sheet reading aids: the toggles live on #ph-pop itself, so they
            // survive the sheet re-rendering on every state change
            const pop = document.getElementById('ph-pop');
            if (e.target.closest('.ph-lad-more')) pop.classList.toggle('lad-all');
            else if (e.target.closest('.ph-lad-note.long')) pop.classList.toggle('notes-open');
        });
    }

    // Build the persistent left-sidebar tray scaffold ONCE. It is never wiped by
    // render() (only its sub-sections are), so the 3D dice tray's WebGL canvas —
    // created lazily into #ph-tray — survives re-renders.
    ensureSidebar() {
        const wrap = document.getElementById('play-sidebar');
        if (!wrap || this.sidebarBuilt) return;
        const sec = (key, title, extra, body) =>
            `<section class="ph-tray-sec" data-sec="${key}">` +
                `<header class="ph-tray-head"><span>${title}</span><span class="ph-tray-head-r">${extra || ''}<button class="ph-tray-toggle" data-sec="${key}" title="Collapse">▾</button></span></header>` +
                `<div class="ph-tray-body" id="ph-sec-${key}-wrap">${body}</div>` +
            `</section>`;
        wrap.innerHTML =
            sec('dice', gi('roll') + ' Dice', '', '<div id="ph-sec-dice"></div>') +
            sec('rolls', gi('roll') + ' Rolls',
                '<button class="ph-tray-pop" id="ph-tray-pop" title="Pop the dice tray out over the board">⤢</button>',
                '<div id="ph-rolls-inner">' +
                    '<div id="ph-tray-host">' +
                        '<div id="ph-tray-move" class="ph-tray-move" title="Drag to move">⠿ dice tray</div>' +
                        '<button id="ph-tray-dock" class="ph-tray-dock" title="Dock back into the menu">⤢ dock</button>' +
                        '<div id="ph-tray" class="ph-tray"></div>' +
                        '<div id="ph-tray-resize" class="ph-tray-resize" title="Drag to resize">⤡</div>' +
                    '</div>' +
                    '<div id="ph-roll-nums" class="ph-roll-nums"></div>' +
                '</div>') +
            sec('combat', '⚔ Combat', '', '<div id="ph-sec-combat"></div>') +
            sec('decks', ICON_CARD + ' Decks', '', '<div id="ph-decks"></div>') +
            sec('table', gi('gear') + ' Table', '', '<div id="ph-sec-table"></div>');   // small screens only: the ⋯ menu's contents
        this.sidebarBuilt = true;

        // collapse/expand each tray section
        const collapsed = JSON.parse(localStorage.getItem('ph_sec_collapsed') || '{}');
        wrap.querySelectorAll('.ph-tray-sec').forEach(s => { if (collapsed[s.dataset.sec]) s.classList.add('collapsed'); });
        wrap.querySelectorAll('.ph-tray-toggle').forEach(btn => btn.onclick = () => {
            const s = btn.closest('.ph-tray-sec'); s.classList.toggle('collapsed');
            collapsed[s.dataset.sec] = s.classList.contains('collapsed');
            localStorage.setItem('ph_sec_collapsed', JSON.stringify(collapsed));
            if (s.dataset.sec === 'rolls' && window.DiceTray) window.DiceTray.resize();
        });
        const pop = document.getElementById('ph-tray-pop');
        if (pop) pop.onclick = () => this.toggleTrayPopout(true);
        const dock = document.getElementById('ph-tray-dock');
        if (dock) dock.onclick = () => { if (this._flash) return this.endTrayFlash(); const i = document.getElementById('ph-rolls-inner'); if (i) i.style.width = ''; this.toggleTrayPopout(false); };
        this.initTrayResize();
        this.initTrayDrag();
    }

    // Float the dice tray + roll numbers over the board (or dock back into the sidebar).
    // force===true → pop out, false → dock, undefined → toggle.
    toggleTrayPopout(force) {
        const inner = document.getElementById('ph-rolls-inner');
        if (!inner) return;
        const floating = force === undefined ? !inner.classList.contains('popped') : force;
        inner.classList.toggle('popped', floating);
        if (floating) {
            document.body.appendChild(inner);
            // land bottom-right on screen unless a previous position is remembered
            const pos = this._trayPos;
            inner.style.left = (pos ? pos.x : Math.max(8, window.innerWidth - 340)) + 'px';
            inner.style.top = (pos ? pos.y : Math.max(8, window.innerHeight - 300)) + 'px';
            inner.style.right = 'auto'; inner.style.bottom = 'auto';
        } else {
            inner.style.left = inner.style.top = inner.style.right = inner.style.bottom = '';
            const wrap = document.getElementById('ph-sec-rolls-wrap');
            if (wrap) wrap.insertBefore(inner, wrap.firstChild);
        }
        if (window.DiceTray) setTimeout(() => window.DiceTray.resize(), 30);
    }

    // Drag the popped-out tray around the screen by its move handle.
    initTrayDrag() {
        const inner = document.getElementById('ph-rolls-inner');
        const handle = document.getElementById('ph-tray-move');
        if (!inner || !handle) return;
        let start = null;
        const pt = e => (e.touches && e.touches[0]) || e;
        const move = e => {
            if (!start) return; const p = pt(e);
            const x = Math.max(0, Math.min(window.innerWidth - 60, start.x + (p.clientX - start.px)));
            const y = Math.max(0, Math.min(window.innerHeight - 40, start.y + (p.clientY - start.py)));
            inner.style.left = x + 'px'; inner.style.top = y + 'px'; inner.style.right = 'auto'; inner.style.bottom = 'auto';
            this._trayPos = { x, y };
            if (e.cancelable) e.preventDefault();
        };
        const up = () => {
            start = null;
            document.removeEventListener('mousemove', move); document.removeEventListener('mouseup', up);
            document.removeEventListener('touchmove', move); document.removeEventListener('touchend', up);
        };
        const down = e => {
            if (!inner.classList.contains('popped')) return;
            e.preventDefault(); e.stopPropagation(); const p = pt(e);
            const r = inner.getBoundingClientRect();
            start = { px: p.clientX, py: p.clientY, x: r.left, y: r.top };
            document.addEventListener('mousemove', move); document.addEventListener('mouseup', up);
            document.addEventListener('touchmove', move, { passive: false }); document.addEventListener('touchend', up);
        };
        handle.addEventListener('mousedown', down);
        handle.addEventListener('touchstart', down, { passive: false });
    }

    // Drag the corner handle to set the dice tray height (it spans the sidebar width).
    initTrayResize() {
        const host = document.getElementById('ph-tray-host');
        const handle = document.getElementById('ph-tray-resize');
        if (!host || !handle) return;
        try { const h = Number(localStorage.getItem('ph_tray_h')); if (h) host.style.height = h + 'px'; } catch (e) {}
        let start = null;
        const pt = e => (e.touches && e.touches[0]) || e;
        const move = e => {
            if (!start) return; const p = pt(e);
            const h = Math.max(120, Math.min(520, start.h + (p.clientY - start.y)));
            host.style.height = h + 'px';
            if (e.cancelable) e.preventDefault();
        };
        const up = () => {
            if (!start) return; start = null;
            localStorage.setItem('ph_tray_h', String(host.offsetHeight));
            if (window.DiceTray) window.DiceTray.resize();
            document.removeEventListener('mousemove', move); document.removeEventListener('mouseup', up);
            document.removeEventListener('touchmove', move); document.removeEventListener('touchend', up);
        };
        const down = e => {
            e.preventDefault(); e.stopPropagation(); const p = pt(e);
            start = { y: p.clientY, h: host.offsetHeight };
            document.addEventListener('mousemove', move); document.addEventListener('mouseup', up);
            document.addEventListener('touchmove', move, { passive: false }); document.addEventListener('touchend', up);
        };
        handle.addEventListener('mousedown', down);
        handle.addEventListener('touchstart', down, { passive: false });
    }

    render() {
        this.ensureSidebar();
        if (this.app.dock) this.app.dock.render();
        document.getElementById('play-sidebar').classList.toggle('idle', !this.gs.state.started);   // nothing to roll or draw before the deal
        this.renderTableSection();
        if (!this.gs.state.started) {
            this._fittedOnce = false; this._seatAsked = false; this._handIids = null;
            if (this.popKind) this.closePopover();
            this.renderWelcome(); this.syncBarInset(); return;
        }
        this.renderRoster();
        this.syncBarInset();
        this.renderDiceSection();
        this.renderCombatSection();
        this.renderDecks();
        this.renderRollNums();
        this.renderHand();
        this.syncHandInset();
        this.renderViewCtl();
        if (!this._fittedOnce) {            // a game just started (or the page loaded mid-game): show the whole board
            this._fittedOnce = true;
            requestAnimationFrame(() => this.app.renderer.fitBoard(false));
        }
        this.renderLog();
        this.renderPlayed();
        this.maybeAnimateDice();
        this.maybeAnimateCombat();
        this.maybeHighlightGrid();
        this.renderLegend();
        if (this.popKind === 'sheet') this.renderPopover();
        else if (this.popKind === 'card') this.renderCardView();
        else if (this.popKind === 'seats') this.renderSeatPicker();
        // a fresh table, and this device has no seat yet: ask once
        if (!this._seatAsked) { this._seatAsked = true; if (!this.gs.seat(this.gs.mySeatId)) this.openSeatPicker(); }
    }

    // The top seat bar's height changes with screen width (it wraps on phones).
    // Publish it as --ph-bar-h so the log / legend / played banner sit below it,
    // and tell the renderer so pinned board coordinates stay clear of it.
    syncBarInset() {
        const bar = document.querySelector('#ph-roster .ph-bar');
        const h = bar ? Math.ceil(bar.getBoundingClientRect().height) : 0;
        document.documentElement.style.setProperty('--ph-bar-h', h + 'px');
        const r = this.app.renderer;
        if (r.topInset !== h) {
            r.topInset = h;
            // first time the table is shown, nudge the untouched board down so
            // row A isn't hidden under the bar
            if ((h && r.panX === 50 && r.panY === 50) || r.isFitted()) r.fitBoard(false);
            else r.draw();
        }
        if (!this._barResizeHooked) {
            this._barResizeHooked = true;
            window.addEventListener('resize', () => { if (this.app.appMode === 'play') this.syncBarInset(); });
        }
    }

    // When the monster rolls a grid target, light up that column + row on the
    // board (same highlight as tapping a gutter), once per new synced roll.
    maybeHighlightGrid() {
        const lg = this.gs.state.lastGrid;
        if (!lg || lg.ts === this._gridTs) return;
        this._gridTs = lg.ts;
        if (Math.abs(Date.now() - lg.ts) < 60000) toast(`Grid roll: ${lg.col}-${lg.row}`, 4000);   // not for an old roll in a loaded game
        this.app.highlightedCol = (lg.col | 0) - 1;
        this.app.highlightedRow = String(lg.row).charCodeAt(0) - 65;
        const r = this.app.renderer, cx = this.app.highlightedCol, cy = this.app.highlightedRow;
        // on a small screen the landing square is often out of view: glide there so everyone sees it
        if (cx >= 0 && cy >= 0 && !r.cellOnScreen(cx, cy)) r.centerOn(cx, cy, 0, true);
        else r.draw();
    }

    // ---- board view: fit / find me / find the monster ------------------------
    // How much of the canvas bottom the hand tray covers (its handle when folded).
    boardBottomInset() {
        const hand = document.getElementById('ph-hand'), cv = this.app.canvas;
        if (!hand || !cv || hand.offsetParent === null) return 0;
        const hr = hand.getBoundingClientRect(), cr = cv.getBoundingClientRect();
        return Math.max(0, Math.round(cr.bottom - hr.top));
    }
    syncHandInset() {
        const hud = document.getElementById('play-hud');
        const inset = this.boardBottomInset();
        if (hud) {
            hud.style.setProperty('--ph-hand-h', inset + 'px');
            // an open hand filling most of a short screen: tuck the view buttons away until it folds
            const cv = this.app.canvas, room = cv ? cv.clientHeight - inset - (this.app.renderer.topInset || 0) : 999;
            hud.classList.toggle('ph-view-cramped', room < 190);
        }
    }
    renderViewCtl() {
        const el = document.getElementById('ph-viewctl'); if (!el) return;
        const s = this.gs.state, me = this.gs.seat(this.gs.mySeatId);
        const mon = s.seats.find(x => x.kind === 'monster' && x.x != null && !x.dead);
        const meOk = me && me.x != null && !me.dead && me.kind !== 'monster';
        const sig = [meOk ? me.id + me.characterId : '', mon ? mon.characterId : 0].join('|');
        if (sig === this._viewSig && el.innerHTML) return;
        this._viewSig = sig;
        el.innerHTML =
            `<button class="ph-vbtn" data-v="fit" title="Show the whole board" aria-label="Show the whole board">⤢</button>` +
            (meOk ? `<button class="ph-vbtn ph-vbtn-me" data-v="me" style="--c:${PH_COLOR[me.color] || '#888'}" title="Find my hero" aria-label="Find my hero">${this.seatFace(me)}</button>` : '') +
            (mon ? `<button class="ph-vbtn ph-vbtn-mon" data-v="mon" title="Find the monster" aria-label="Find the monster">${this.monsterFace(mon)}</button>` : '');
        el.onclick = (e) => {
            const b = e.target.closest('.ph-vbtn'); if (!b) return;
            const r = this.app.renderer, near = 34 / r.state.cellSize;   // close enough to tap squares
            if (b.dataset.v === 'fit') return r.fitBoard(true);
            const who = b.dataset.v === 'me' ? this.gs.seat(this.gs.mySeatId) : this.gs.state.seats.find(x => x.kind === 'monster');
            if (who && who.x != null) r.centerOn(who.x, who.y, near, true);
        };
    }
    // An arrow on the screen edge pointing at the monster whenever it is out of view.
    updateOffscreen() {
        const btn = document.getElementById('ph-offscreen'); if (!btn) return;
        const r = this.app.renderer, s = this.gs.state;
        const m = this.app.appMode === 'play' && s.started && s.seats.find(x => x.kind === 'monster' && x.x != null && !x.dead);
        if (!m || r.cellOnScreen(m.x, m.y)) { if (btn.style.display !== 'none') btn.style.display = 'none'; return; }
        const f = r.freeRect(), sz = r.state.cellSize * r.zoom;
        const x = r.panX + (m.x + 0.5) * sz, y = r.panY + (m.y + 0.5) * sz;
        const cx = (f.left + f.right) / 2, cy = (f.top + f.bottom) / 2, dx = x - cx, dy = y - cy;
        const k = Math.min(Math.max(10, (f.right - f.left) / 2 - 26) / Math.max(1e-6, Math.abs(dx)), Math.max(10, (f.bottom - f.top) / 2 - 26) / Math.max(1e-6, Math.abs(dy)));
        btn.style.left = Math.round(cx + dx * k) + 'px'; btn.style.top = Math.round(cy + dy * k) + 'px';
        const face = this.monsterFace(m);
        if (face !== this._offFace) { this._offFace = face; btn.innerHTML = `<span class="ph-off-arrow">➤</span>${face}`; }
        btn.firstElementChild.style.transform = `rotate(${Math.atan2(dy, dx).toFixed(3)}rad)`;
        btn.style.display = 'flex';
        if (!btn.onclick) btn.onclick = () => { const mm = this.gs.state.seats.find(q => q.kind === 'monster'); if (mm && mm.x != null) this.app.renderer.centerOn(mm.x, mm.y, 0, true); };
    }

    // HTML key for the board inspector overlay (shown while a piece is inspected).
    renderLegend() {
        const el = document.getElementById('ph-legend'); if (!el) return;
        const ent = this.app.inspectPieceId && this.gs.combatant(this.app.inspectPieceId);
        if (!ent || ent.dead || ent.x == null || this.app.appMode !== 'play') { el.style.display = 'none'; return; }
        const st = this.app.renderer.inspectStats(ent);
        const isMon = ent.kind === 'monster' || ent.clone;
        const rows = [['#e05a3c', `reach ${st.reach} — can attack`]];
        if (isMon) rows.push(['#e0a800', `sight ${st.sight} — sees heroes`]);
        if (st.blast > 0) rows.push(['#ff5a3c', `blast ${st.blast} on grid roll`]);
        rows.push(['#8a95a0', 'number on a piece = spaces away']);
        rows.push(['#00ccff', 'tap empty cell = walk distance']);
        el.innerHTML = `<div class="ph-legend-head"><span>${gi('sight')} ${esc(ent.label || '')}</span><button class="ph-legend-x" title="Hide">✕</button></div>` +
            rows.map(r => `<div class="ph-legend-row"><span class="ph-legend-sw" style="background:${r[0]}"></span>${esc(r[1])}</div>`).join('');
        el.style.display = 'block';
        const x = el.querySelector('.ph-legend-x');
        if (x) x.onclick = () => { this.app.clearInspect(); this.app.renderer.draw(); this.renderLegend(); };
    }

    // Small screens: seat, online play and reset, in the dock's Menu sheet (on desktop
    // they are in the bar's ⋯ menu).
    renderTableSection() {
        const el = document.getElementById('ph-sec-table'); if (!el) return;
        const me = this.gs.seat(this.gs.mySeatId), started = this.gs.state.started;
        el.innerHTML =
            (started ? `<button class="ph-btn ph-seat-btn">${me ? this.seatFace(me) : ''}<span>${me ? 'You are <b>' + esc(me.label) + '</b>' : 'No seat yet'}</span><em>${me ? 'Change' : 'Choose'}</em></button>` : '') +
            `<div class="ph-table-row">${this.onlineControl()}</div>` +
            (started ? `<button class="ph-btn ph-btn-warn ph-reset-btn">Reset table</button>` : '');
        const seat = el.querySelector('.ph-seat-btn'), reset = el.querySelector('.ph-reset-btn');
        if (seat) seat.onclick = () => { this.app.dock.close(); this.openSeatPicker(); };
        if (reset) reset.onclick = () => this.confirmReset();
        this.wireOnline(el);
    }
    confirmReset() { if (confirm('Reset the whole table?')) { if (this.app.dock) this.app.dock.close(); this.gs.resetGame(); } }

    _clearSidebarDynamic() {
        ['ph-sec-dice', 'ph-sec-combat', 'ph-decks', 'ph-roll-nums'].forEach(id => { const el = document.getElementById(id); if (el) el.innerHTML = ''; });
    }

    // Fire the 3D dice tray once per new (synced) roll, forced to the result.
    maybeAnimateDice() {
        const ld = this.gs.state.lastDice;
        if (!ld || ld.ts === this._diceTs) return;
        this._diceTs = ld.ts;
        if (!window.DiceTray) return;
        const seat = this.gs.seat(ld.seatId);
        // colored by the hero (seat color); monster uses its own red
        const colorKey = seat ? (seat.kind === 'monster' ? 'monster' : seat.color) : 'action';
        // each die keeps its own color; bonus dice (ba/bm) render marbled/special
        const specs = ld.rolls.filter(r => r.die).map(r => ({
            type: 'd' + r.die, value: r.value, colorKey, marble: r.key === 'ba' || r.key === 'bm',
        }));
        if (!specs.length) return;
        const done = this.showTrayForRoll();
        window.DiceTray.roll(specs, colorKey, done);
    }

    // The 3D tray lives in the menu. When a roll happens and the tray can't be seen
    // (always, on a phone with the menu shut), float it over the board for the roll,
    // then tuck it back a moment after the dice settle. Touching it keeps it out.
    trayVisible() {
        const inner = document.getElementById('ph-rolls-inner'), tray = document.getElementById('ph-tray');
        if (!inner || !tray) return false;
        if (inner.classList.contains('popped')) return true;
        const r = tray.getBoundingClientRect();
        return r.width > 60 && r.height > 60 && r.right > 0 && r.bottom > 0 && r.left < window.innerWidth && r.top < window.innerHeight;
    }
    showTrayForRoll() {
        const inner = document.getElementById('ph-rolls-inner');
        if (!inner || this.app.appMode !== 'play') return null;
        if (!this._flash && this.trayVisible()) return null;
        clearTimeout(this._flashT);
        if (!this._flash) {
            this._flash = true;
            document.body.appendChild(inner);
            inner.classList.add('popped', 'flash');
            const w = Math.min(window.innerWidth * 0.92, 380);
            const cv = this.app.canvas.getBoundingClientRect(), f = this.app.renderer.freeRect();
            const hostH = Math.min(window.innerHeight * 0.42, 260) + 60;      // tray + roll numbers
            const midY = cv.top + (f.top + f.bottom) / 2;
            inner.style.left = Math.round((window.innerWidth - w) / 2) + 'px';
            inner.style.top = Math.round(Math.max(8, Math.min(window.innerHeight - hostH - 8, midY - hostH / 2))) + 'px';
            inner.style.width = Math.round(w) + 'px'; inner.style.right = inner.style.bottom = 'auto';
            if (!inner._pinHooked) {
                inner._pinHooked = true;
                inner.addEventListener('pointerdown', () => {      // the player grabbed it: it stays until docked
                    if (!this._flash) return;
                    this._flash = false; clearTimeout(this._flashT); inner.classList.remove('flash');
                });
            }
        }
        if (window.DiceTray) window.DiceTray.resize();
        return () => { if (this._flash) { clearTimeout(this._flashT); this._flashT = setTimeout(() => this.endTrayFlash(), 2200); } };
    }
    endTrayFlash() {
        if (!this._flash) return;
        this._flash = false;
        const inner = document.getElementById('ph-rolls-inner');
        if (inner) { inner.classList.remove('flash'); inner.style.width = ''; }
        this.toggleTrayPopout(false);
    }

    // ---- sidebar: Dice tray -----------------------------------------------
    renderDiceSection() {
        const wrap = document.getElementById('ph-sec-dice'); if (!wrap) return;
        const seat = this.gs.seat(this.gs.mySeatId);
        if (!seat) { wrap.innerHTML = '<p class="ph-side-hint">Choose a seat to roll.</p>'; return; }
        const ch = this.gs.character(seat);
        let html = `<div class="ph-side-seat" style="--c:${PH_INK[seat.color] || '#888'}">${esc(seat.label)}</div>`;
        html += this.diceBar(seat, ch, false);
        if (seat.kind === 'monster') html += this.monsterMoveHint(ch, (this.gs.state.score && this.gs.state.score.collected) || 0) + this.gridControlHtml(seat, ch);
        html += this.modsBar(seat);
        wrap.innerHTML = html;
        this.wireDice(wrap, seat);
        this.wireMods(wrap, seat);
        this.wireGridControl(wrap, seat);
    }

    // Active roll/combat modifiers queued on a fighter (from played cards, etc.).
    // Each shows what it does, when it applies, and can be cancelled.
    modsBar(ent) {
        const mods = (ent && ent.mods) || [];
        if (!mods.length) return '';
        const dur = { once: 'next roll', turn: 'this turn', persist: 'permanent' };
        const chips = mods.map(m => {
            const label = describeModShort(m);
            return `<span class="ph-mod" title="${esc(m.source || '')} · ${dur[m.duration] || ''}">` +
                `<span class="ph-mod-scope">${esc(m.scope)}</span>${label}` +
                `<button class="ph-mod-x" data-mod="${m.id}" title="Cancel">✕</button></span>`;
        }).join('');
        return `<div class="ph-mods"><div class="ph-mods-head">Active effects</div><div class="ph-mods-row">${chips}</div></div>`;
    }
    wireMods(container, ent) {
        container.querySelectorAll('.ph-mod-x').forEach(b =>
            b.onclick = () => this.gs.clearMod(ent.id, b.dataset.mod));
    }

    // ---- sidebar: Combat --------------------------------------------------
    renderCombatSection() {
        const wrap = document.getElementById('ph-sec-combat'); if (!wrap) return;
        const seat = this.gs.seat(this.gs.mySeatId);
        if (!seat) { wrap.innerHTML = '<p class="ph-side-hint">Choose a seat to attack.</p>'; return; }
        const st = this.effectiveCombat(seat);
        const base = (st.baseAttack ? ` · +${st.baseAttack}☠` : '') + (st.baseShield ? ` · +${st.baseShield}🛡` : '');
        wrap.innerHTML =
            `<div class="ph-side-seat" style="--c:${PH_INK[seat.color] || '#888'}" title="Both sides roll; skulls beat shields. You strike back only if the attacker is within your reach.">⚔ ${st.attack} / 🛡 ${st.defense}${symbolize(base)} · reach ${st.reach}</div>` +
            this.strikeToggleHtml(seat) + this.attackRow(seat);
        this.wireStrikeToggle(wrap);
        const go = wrap.querySelector('.ph-atk-go');
        if (go) go.onclick = () => { const t = wrap.querySelector('.ph-atk-target'); if (t && t.value) this.attackWith(seat.id, t.value); };
    }

    // ---- dice bar (shared by sidebar + character sheet) -------------------
    // Action (a1/a2) left · Bonus (BA left, BM right) middle · Movement (m1/m2) right.
    // Bonus dice are locked until enough objectives: BM at 4, BA at 7.
    diceBar(seat, ch, vertical) {
        const dice = this.characterDice(seat, ch);
        const score = (this.gs.state.score && this.gs.state.score.collected) || 0;
        const find = k => dice.find(d => d.key === k);
        const dbtn = (d, locked, unlockAt) => {
            if (!d) return '<span class="ph-muted ph-die-none">—</span>';
            return `<button class="ph-die-btn${locked ? ' locked' : ''}" ${locked ? 'disabled' : ''} data-die="${d.die}" data-key="${d.key}"` +
                ` title="${locked ? 'Unlocks at ' + unlockAt + ' objectives' : 'Roll ' + d.key + ' (d' + d.die + ')'}">` +
                this.dieFace(d.die) + `<span class="ph-die-k">${icon(d.label)}${locked ? ' ' + gi('lock') : ''}</span></button>`;
        };
        const setA = dice.filter(d => d.grp === 'a').map(d => dbtn(d)).join('');
        const setM = dice.filter(d => d.grp === 'm').map(d => dbtn(d)).join('');
        const ba = find('ba'), bm = find('bm');
        const setB = (ba || bm) ? (dbtn(ba, score < 7, 7) + dbtn(bm, score < 4, 4)) : '';
        const head = (grp, label) => `<button class="ph-dhead" data-grp="${grp}">${icon(label)}</button>`;
        // a column with no dice (e.g. a monster's bonus/move) is left out, not shown as "—"
        return `<div class="ph-dicebar${vertical ? ' vert' : ''}">` +
            (setA ? `<div class="ph-dcol">${head('a', 'Action ☼')}<div class="ph-dset">${setA}</div></div>` : '') +
            (setB ? `<div class="ph-dcol ph-dcol-bonus"><div class="ph-dhead-s">Bonus</div><div class="ph-dset">${setB}</div></div>` : '') +
            (setM ? `<div class="ph-dcol">${head('m', 'Move ֍')}<div class="ph-dset">${setM}</div></div>` : '') +
        `</div>`;
    }
    // action/move classification drives which modifiers apply to a roll
    kindOfKey(key) { return /^(m|bm|move)/.test(key || '') ? 'move' : 'action'; }
    // Objective-scaled movement bonus baked into a monster's move roll (the Fog's
    // own +2 and its D4 ladder). Returns extra dice + a flat add for the tray.
    monsterMoveBonus(seat, ch, score) {
        const st = (ch && seat.kind === 'monster' && ch.stats) || {};
        const extra = (st.moveDiceLadder || []).filter(s => score >= (s.at || 0)).map(s => ({ key: 'bm', die: s.die }));
        return { extra, flat: st.moveFlat || 0, from: ch && ch.name };
    }
    // Roll a set of dice for a seat, folding in a monster's built-in move bonus
    // when the roll is a movement roll.
    rollFor(seat, list, kind, score) {
        let dieList = list.slice(), flat = 0, from = null;
        if (kind === 'move' && seat.kind === 'monster') {
            const mb = this.monsterMoveBonus(seat, this.gs.character(seat), score);
            dieList = dieList.concat(mb.extra); flat = mb.flat; from = mb.from;
        }
        this.gs.rollDice(seat.id, dieList, kind, flat, from);
    }
    wireDice(container, seat) {
        const dice = this.characterDice(seat, this.gs.character(seat));
        const score = (this.gs.state.score && this.gs.state.score.collected) || 0;
        container.querySelectorAll('.ph-die-btn:not(.locked)').forEach(b =>
            b.onclick = () => { const kind = this.kindOfKey(b.dataset.key); this.rollFor(seat, [{ key: b.dataset.key, die: Number(b.dataset.die) }], kind, score); });
        container.querySelectorAll('.ph-dhead[data-grp]').forEach(b =>
            b.onclick = () => {
                const grp = b.dataset.grp;
                let list = dice.filter(d => d.grp === grp);
                // once unlocked via objectives, the bonus die rolls together with its
                // group's action/move button (BM at 4◆, BA at 7◆).
                if (grp === 'a' && score >= 7) list = list.concat(dice.filter(d => d.key === 'ba'));
                if (grp === 'm' && score >= 4) list = list.concat(dice.filter(d => d.key === 'bm'));
                if (list.length) this.rollFor(seat, list.map(d => ({ key: d.key, die: d.die })), grp === 'm' ? 'move' : 'action', score);
            });
    }

    // ---- shared "last played card" (each player dismisses their own view) --
    renderPlayed() {
        const wrap = document.getElementById('ph-played');
        const lp = this.gs.state.lastPlayed;
        if (!lp || this.dismissedPlayedTs === lp.ts) { wrap.innerHTML = ''; return; }
        const c = this.gs.card(lp.cid); if (!c) { wrap.innerHTML = ''; return; }
        const seat = this.gs.seat(lp.seatId);
        const col = seat ? (PH_COLOR[seat.color] || '#888') : '#888';
        wrap.innerHTML =
            `<div class="ph-played-card" style="--c:${col}">` +
                `<div class="ph-played-head"><span style="color:${seat ? PH_INK[seat.color] || '#ccc' : '#ccc'}">${esc(seat ? seat.label : '')} played</span>` +
                    `<button class="ph-played-x" title="Dismiss for me" aria-label="Dismiss">✕</button></div>` +
                this.cardFace(c) +
            `</div>`;
        const dismiss = () => { this.dismissedPlayedTs = lp.ts; this.renderPlayed(); };
        wrap.querySelector('.ph-played-x').onclick = dismiss;
        wrap.firstElementChild.onclick = () => { if (this.smallScreen()) dismiss(); };   // small screens: tap anywhere on it
    }

    renderWelcome() {
        const online = this.gs.status === 'online';
        document.getElementById('ph-roster').innerHTML =
            `<div class="ph-bar"><div class="ph-seats"></div><div class="ph-bar-ctl">${this.onlineControl()}</div></div>` +
            `<div class="ph-welcome">${this.castStrip()}` +
            `<h1>Heroes <i>vs</i> Monster</h1>` +
            `<p>Five heroes work together against one monster. Collect the objectives before it takes three of you down.</p>` +
            `<button id="ph-new" class="ph-btn ph-btn-go ph-btn-big">Deal &amp; start</button>` +
            `<p class="ph-welcome-note">${online ? 'Connected. Anyone in this room can deal.' : 'Play on this screen, or use Go online so each player has their own.'}</p></div>`;
        ['ph-hand', 'ph-played', 'ph-log'].forEach(id => { const el = document.getElementById(id); if (el) el.innerHTML = ''; });
        this._clearSidebarDynamic();   // keep the sidebar scaffold (and dice tray) intact
        document.getElementById('ph-new').onclick = () => this.gs.newGame();
        this.wireOnline(document.getElementById('ph-roster'));
    }

    // The five heroes facing a monster, for the title card.
    castStrip() {
        const d = window.GAME_DATA; if (!d) return '';
        const heroes = ['RED', 'YELLOW', 'GREEN', 'BLUE', 'PURPLE'].map(c => d.heroes.find(h => h.color === c && h.cardFace === 'front') || d.heroes.find(h => h.color === c)).filter(Boolean);
        const mon = d.monsters[0];
        const face = (x, col, cls) => `<span class="ph-cast ${cls}" style="--c:${col}">${Art.img(x.art, '')}</span>`;
        return `<div class="ph-cast-row" aria-hidden="true"><span class="ph-cast-team">${heroes.map(h => face(h, PH_COLOR[h.color], '')).join('')}</span>` +
            `${mon ? face(mon, '#d0344a', 'mon') : ''}</div>`;
    }

    // The online buttons appear in the top bar and in the Menu sheet.
    wireOnline(root) {
        const each = (sel, fn) => root.querySelectorAll(sel).forEach(b => { b.onclick = fn; });
        each('.ph-online', () => (this.gs.status === 'offline' || this.gs.status === 'error') ? this.promptConnect() : this.gs.disconnect());
        each('.ph-invite', () => this.copyInvite());
    }

    // The universal objective-count rewards, in order — used for the "next unlock"
    // hint by the score so the escalation is legible.
    nextUnlock(n) {
        const ms = [{ at: 2, l: 'draw a card' }, { at: 4, l: '֍ bonus die' }, { at: 5, l: 'draw a card' }, { at: 6, l: 'draw a card' }, { at: 7, l: '☼ bonus die' }];
        return ms.find(m => m.at > (n || 0)) || null;
    }
    // ---- roster / seats ---------------------------------------------------
    renderRoster() {
        const s = this.gs.state;
        const heroesTurn = s.phase !== 'monster';
        // 1 vs 5: the hero team on the left, a VS divider, then the monster
        const chip = seat => {
            const active = ((seat.kind === 'monster') ? !heroesTurn : heroesTurn) ? ' active' : '';
            const mine = seat.id === this.gs.mySeatId ? ' mine' : '';
            const mon = seat.kind === 'monster';
            const col = mon ? '#d0344a' : (PH_COLOR[seat.color] || '#888');   // brighter red than the piece color so the chip reads
            return `<button class="ph-chip${active}${mine}${mon ? ' ph-chip-mon' : ''}" data-seat="${seat.id}" style="--c:${col}" aria-label="${esc(`${seat.label}${mine ? ' (you)' : ''}${mon ? '' : seat.dead ? ', down' : `, life ${seat.hp} of ${seat.maxHp}`}`)}">` +
                `<span class="ph-chip-pic${seat.dead ? ' dead' : ''}">${this.seatFace(seat)}</span>` +
                `<span class="ph-chip-name">${esc(seat.label)}</span>` +
                (mon ? '' : `<span class="ph-chip-hp${seat.dead ? ' dead' : seat.hp <= Math.ceil(seat.maxHp / 3) ? ' low' : ''}" title="${seat.dead ? 'Down' : `Life ${seat.hp} of ${seat.maxHp}`}">${seat.dead ? gi('grave') : gi('life') + seat.hp}</span>`) +
                `<span class="ph-chip-count" title="${seat.hand.length} card${seat.hand.length === 1 ? '' : 's'} in hand">${seat.hand.length}${ICON_CARD}</span></button>`;
        };
        const heroSeats = s.seats.filter(x => x.kind !== 'monster'), monSeats = s.seats.filter(x => x.kind === 'monster');
        const chips = `<span class="ph-team ph-team-hero${heroesTurn ? ' turn' : ''}" title="The heroes — ${heroSeats.length} working as a team">${heroSeats.map(chip).join('')}</span>` +
            (monSeats.length ? `<span class="ph-vs">VS</span><span class="ph-team ph-team-mon${heroesTurn ? '' : ' turn'}" title="The monster — one player against the heroes">${monSeats.map(chip).join('')}</span>` : '');
        const sc = s.score || { collected: 0, goal: 0 };
        const nu = this.nextUnlock(sc.collected);
        const schedule = 'Objective escalation — every hero: draw a card at 2, 5, 6 · ֍ bonus die at 4 · ☼ bonus die at 7. Monsters also grow (more grid rolls / moves / reach — see the monster sheet).';
        const nextChip = nu ? `<span class="ph-next-unlock" title="Next unlock. ${esc(schedule)}">${nu.at}${GAME_ICONS.obj} ▸ ${symbolize(esc(nu.l))}</span>` : '';
        const scoreChip =
            `<div class="ph-score" title="${esc(schedule)}">` +
                `<button class="ph-score-btn" id="ph-score-dn" aria-label="One objective fewer">−</button>` +
                `<span class="ph-score-val">${GAME_ICONS.obj} <b>${sc.collected}</b>${sc.goal ? ' / ' + sc.goal : ''}</span>` +
                `<button class="ph-score-btn" id="ph-score-up" aria-label="One more objective">+</button>` +
            `</div>${nextChip}`;
        // Objective score + turn button stay inline; the seat picker, online
        // control and Reset live in a compact ⋯ menu so the bar fits on phones.
        const old = document.querySelector('#ph-roster .ph-seats'), keepX = old ? old.scrollLeft : 0;
        document.getElementById('ph-roster').innerHTML =
            `<div class="ph-bar">` +
                `<div class="ph-seats">${chips}</div>` +
                `<div class="ph-bar-ctl">` +
                    scoreChip +
                    `<button id="ph-next" class="ph-btn ${heroesTurn ? 'ph-turn-hero' : 'ph-turn-mon'}" title="${esc(heroesTurn ? 'Heroes\' turn: every hero draws a card, then the heroes take their turns one at a time, in any order the team chooses — move & act with your dice (attack costs an action). If struck, every spare shield is a step to safety. Tap when every hero is done.' : 'Monster\'s turn: draw a card, then in any order — roll the grid to attack (sight), move to attack (reach), and use abilities. Tap to end the turn.')}"><span class="ph-next-who">${heroesTurn ? "Heroes'" : "Monster's"} turn</span><span class="ph-next-end">End ▸</span></button>` +
                    `<div class="ph-more-wrap">` +
                        `<button id="ph-more" class="ph-btn" title="Table options">⋯</button>` +
                        `<div id="ph-more-menu" class="ph-more-menu" style="display:none">` +
                            `<label class="ph-me">You: <select id="ph-myseat">` +
                                `<option value="">— pick seat —</option>` +
                                s.seats.map(seat => `<option value="${seat.id}"${seat.id === this.gs.mySeatId ? ' selected' : ''}>${esc(seat.label)}</option>`).join('') +
                            `</select></label>` +
                            this.onlineControl() +
                            `<button id="ph-reset" class="ph-btn ph-btn-warn">Reset table</button>` +
                        `</div>` +
                    `</div>` +
                `</div>` +
            `</div>`;
        document.querySelectorAll('#ph-roster .ph-chip').forEach(b =>
            b.onclick = () => this.openPopover(b.dataset.seat));
        document.getElementById('ph-myseat').onchange = (e) => this.gs.setMySeat(e.target.value || null);
        document.getElementById('ph-next').onclick = () => this.gs.togglePhase();
        document.getElementById('ph-score-up').onclick = () => this.gs.score(1, this.gs.mySeatId);
        document.getElementById('ph-score-dn').onclick = () => this.gs.score(-1, this.gs.mySeatId);
        document.getElementById('ph-reset').onclick = () => this.confirmReset();
        const more = document.getElementById('ph-more'), menu = document.getElementById('ph-more-menu');
        if (more && menu) {
            more.onclick = (e) => { e.stopPropagation(); menu.style.display = menu.style.display === 'none' ? 'flex' : 'none'; };
            menu.onclick = (e) => e.stopPropagation();   // interacting inside shouldn't close it
            if (!this._moreDocHooked) { this._moreDocHooked = true; document.addEventListener('click', () => { const m = document.getElementById('ph-more-menu'); if (m) m.style.display = 'none'; }); }
        }
        this.wireOnline(document.getElementById('ph-roster'));
        const row = document.querySelector('#ph-roster .ph-seats'); if (row) row.scrollLeft = keepX;
    }

    onlineControl() {
        const st = this.gs.status;
        if (st === 'online') {
            return `<button class="ph-btn ph-invite" title="Copy invite link">${gi('link')} Invite</button>` +
                `<button class="ph-btn ph-online ph-on-live" title="Disconnect">${gi('online')} ${esc(this.gs._room || 'online')} ✕</button>`;
        }
        const map = { offline: [gi('online') + ' Go online', ''], connecting: ['Connecting…', 'ph-on-wait'], error: [gi('warn') + ' Retry connect', 'ph-btn-warn'] };
        const [label, cls] = map[st] || map.offline;
        return `<button class="ph-btn ph-online ${cls}" title="Cross-device play">${label}</button>`;
    }
    promptConnect() {
        let host = window.GAME_SERVER;
        if (!host) {   // no server baked in — ask for one (local dev / self-host)
            host = prompt('Server host (e.g. 127.0.0.1:1999 for local dev):', this.gs._host || '127.0.0.1:1999');
            if (!host) return;
        }
        const room = prompt('Room code — everyone at the table enters the same code:', this.gs._room || window.GAME_DEFAULT_ROOM || 'table-1');
        if (!room) return;
        this.gs.connect(host, room);
    }
    copyInvite() {
        const url = `${location.origin}${location.pathname}?room=${encodeURIComponent(this.gs._room || '')}`;
        // phones: straight to the share sheet
        if (this.smallScreen() && navigator.share) { navigator.share({ title: 'Heroes vs Monster', text: 'Join our table', url }).catch(() => {}); return; }
        const done = () => toast('Invite link copied. Send it to your players.');
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).then(done, () => prompt('Copy this invite link:', url));
        else prompt('Copy this invite link:', url);
    }

    // ---- deck piles -------------------------------------------------------
    renderDecks() {
        const decks = this.gs.state.decks; if (!decks) return;
        const mySeat = this.gs.seat(this.gs.mySeatId);
        const pile = (name) => {
            const d = decks[name];
            const canDraw = mySeat && mySeat.deck === name;
            const topDiscard = d.discard.length ? this.gs.card(d.discard[d.discard.length - 1].cid) : null;
            return `<div class="ph-deck">` +
                `<div class="ph-pile ph-draw${canDraw ? ' can' : ''}" data-deck="${name}" title="${canDraw ? 'Draw a card' : name + ' draw pile'}">` +
                    Art.img(PH_BACKS[name]) +
                    `<span class="ph-pile-n">${d.draw.length}</span>` +
                `</div>` +
                `<div class="ph-pile ph-discard" data-discard="${name}" title="${name} discard (${d.discard.length})">` +
                    (topDiscard ? this.cardArt(topDiscard) : '<div class="ph-pile-empty">discard</div>') +
                    `<span class="ph-pile-n">${d.discard.length}</span>` +
                `</div>` +
                `<div class="ph-deck-lbl">${name === 'White' ? 'Hero' : 'Monster'}</div>` +
            `</div>`;
        };
        document.getElementById('ph-decks').innerHTML = `<div class="ph-decks-inner">${pile('White')}${pile('Black')}</div>` +
            (mySeat ? `<button class="ph-btn ph-btn-go ph-draw-btn">Draw a card</button>` : '<p class="ph-side-hint">Choose a seat to draw cards.</p>');
        const drawBtn = document.querySelector('#ph-decks .ph-draw-btn');
        if (drawBtn) drawBtn.onclick = () => this.gs.draw(this.gs.mySeatId, mySeat.deck);
        document.querySelectorAll('#ph-decks .ph-draw.can').forEach(el =>
            el.onclick = () => this.gs.draw(this.gs.mySeatId, el.dataset.deck));
        document.querySelectorAll('#ph-decks .ph-discard').forEach(el =>
            el.onclick = () => this.showDiscard(el.dataset.discard));
    }

    // ---- hand (private, bottom slide-in tray) -----------------------------
    renderHand() {
        const seat = this.gs.seat(this.gs.mySeatId);
        const wrap = document.getElementById('ph-hand');
        if (this.handOpen === undefined) this.handOpen = true;
        if (!seat) {
            this._handIids = null;
            wrap.className = 'ph-hand';
            wrap.innerHTML = `<button class="ph-hand-handle ph-hand-noseat" id="ph-hand-noseat"><span class="ph-hand-grip">▴</span> Choose your seat to see your hand</button>`;
            document.getElementById('ph-hand-noseat').onclick = () => this.openSeatPicker();
            return;
        }
        const hand = seat.hand.filter(Boolean);      // online, a seat you just took stays blanked until the server replies
        this.noteNewCards(seat, hand);
        const old = wrap.querySelector('.ph-cards'), keepX = old && this._handSeat === seat.id ? old.scrollLeft : 0;   // re-rendering must not scroll the hand back
        this._handSeat = seat.id;
        const cards = hand.map(inst => {
            const c = this.gs.card(inst.cid); if (!c) return '';
            return `<div class="ph-card" data-iid="${inst.iid}">` +
                `<button class="ph-card-open" data-view="${inst.iid}" aria-label="${esc(c.name)}: read, give or discard">${this.cardFace(c)}</button>` +
                `<div class="ph-card-actions">` +
                    `<button class="ph-play-btn" data-play="${inst.iid}" title="Play — trigger its effect, then discard">▶ Play</button>` +
                    `<button class="ph-disc-btn" data-disc="${inst.iid}" title="Discard without effect">Discard</button>` +   // (on small screens: in the card viewer)
                    `<button class="ph-more-btn" data-view="${inst.iid}" title="Read the card, give it to a teammate or discard it" aria-label="More for ${esc(c.name)}"><span class="ph-more-txt">${seat.kind === 'hero' ? 'Give' : 'View'}</span><span class="ph-more-dots">⋯</span></button>` +
                `</div></div>`;
        }).join('');
        const limit = window.GameLogic.handLimitOf ? window.GameLogic.handLimitOf(seat, window.GAME_DATA) : (seat.kind === 'hero' ? 5 : 10);
        const mini = inst => {
            const c = this.gs.card(inst.cid); if (!c) return '';
            return `<span class="ph-mini">${c.cost != null && c.cost !== '' ? `<i>${symbolize(esc(String(c.cost)))}</i> ` : ''}${esc(c.name)}</span>`;
        };
        wrap.className = 'ph-hand' + (this.handOpen ? ' open' : '');
        wrap.innerHTML =
            `<button class="ph-hand-handle" id="ph-hand-handle" aria-expanded="${!!this.handOpen}">` +
                `<span class="ph-hand-grip">${this.handOpen ? '▾' : '▴'}</span>` +
                `<span class="ph-hand-who"><b style="color:${PH_INK[seat.color]}">${esc(seat.label)}</b><span class="ph-hand-count"> · hand ${seat.hand.length}/${limit}</span></span>` +
                // folded: a peek at what's in hand (cost + name), so you know without opening it
                `<span class="ph-hand-mini">${hand.map(mini).join('')}</span>` +
            `</button>` +
            `<div class="ph-hand-body">` +
                `<div class="ph-cards">${cards || '<div class="ph-hand-empty">No cards. Draw from your deck.</div>'}</div>` +
            `</div>`;
        const row = wrap.querySelector('.ph-cards'); if (row) row.scrollLeft = keepX;
        document.getElementById('ph-hand-handle').onclick = () => this.setHandOpen(!this.handOpen);
        wrap.querySelectorAll('[data-play]').forEach(b =>
            b.onclick = () => this.gs.playCard(this.gs.mySeatId, b.dataset.play));
        wrap.querySelectorAll('[data-disc]').forEach(b =>
            b.onclick = () => this.gs.discard(this.gs.mySeatId, b.dataset.disc));
        wrap.querySelectorAll('[data-view]').forEach(b => b.onclick = () => this.openCardView(b.dataset.view));
    }
    setHandOpen(open) {
        open = !!open;
        if (open === !!this.handOpen) return;
        this.handOpen = open;
        const wrap = document.getElementById('ph-hand');
        if (wrap) {
            wrap.classList.toggle('open', open);
            const grip = wrap.querySelector('.ph-hand-grip'), handle = wrap.querySelector('.ph-hand-handle');
            if (grip) grip.textContent = open ? '▾' : '▴';
            if (handle) handle.setAttribute('aria-expanded', open);
        }
        if (this.app.dock) { if (open) this.app.dock.close(); this.app.dock.render(); }
    }
    // With the hand folded, say which card just arrived (a draw, a gift, the turn's card).
    noteNewCards(seat, hand) {
        if (hand.length < seat.hand.length) { this._handIids = null; return; }
        const ids = hand.map(i => i.iid), had = this._handIids;
        this._handIids = { seat: seat.id, ids };
        if (!had || had.seat !== seat.id || this.handOpen) return;
        const fresh = hand.filter(i => !had.ids.includes(i.iid)).map(i => this.gs.card(i.cid)).filter(Boolean);
        if (fresh.length) toast(`New card: ${fresh.map(c => c.name).join(', ')}`);
    }

    // ---- card viewer: one card, large, with everything you can do with it ----
    openCardView(iid) { this.popKind = 'card'; this.viewIid = iid; this.openSeatId = null; this.renderCardView(); }
    renderCardView() {
        const seat = this.gs.seat(this.gs.mySeatId), hand = seat ? seat.hand.filter(Boolean) : [];
        const at = hand.findIndex(i => i.iid === this.viewIid), c = at >= 0 && this.gs.card(hand[at].cid);
        if (!c) return this.closePopover();          // played, given away or discarded
        // teammates who can receive a card (same deck side, e.g. hero → ally hero)
        const mates = this.gs.state.seats.filter(o => o.id !== seat.id && o.deck === seat.deck && !o.dead);
        const pop = this.showPop('card',
            `<div class="ph-cardview">` +
                `<div class="ph-cv-head"><span>Card ${at + 1} of ${hand.length}</span><button class="ph-cc-close" aria-label="Close">✕</button></div>` +
                `<div class="ph-cv-main">${hand.length > 1 ? '<button class="ph-cv-nav" data-step="-1" aria-label="Previous card">‹</button>' : ''}` +
                    `<div class="ph-card">${this.cardFace(c, true)}</div>` +
                    `${hand.length > 1 ? '<button class="ph-cv-nav" data-step="1" aria-label="Next card">›</button>' : ''}</div>` +
                `<div class="ph-cv-acts"><button class="ph-btn ph-btn-go ph-btn-big ph-cv-play">▶ Play</button><button class="ph-btn ph-btn-big ph-cv-disc">Discard</button></div>` +
                (mates.length ? `<div class="ph-cv-give"><span>Give to</span>${mates.map(m => `<button class="ph-give-to" data-to="${m.id}" style="--c:${PH_COLOR[m.color] || '#888'}">${this.seatFace(m)}${esc(m.label)}</button>`).join('')}</div>` : '') +
            `</div>`);
        const iid = this.viewIid;
        pop.querySelectorAll('.ph-cv-nav').forEach(b => b.onclick = () => this.openCardView(hand[(at + Number(b.dataset.step) + hand.length) % hand.length].iid));
        pop.querySelector('.ph-cv-play').onclick = () => { this.closePopover(); this.gs.playCard(seat.id, iid); };
        pop.querySelector('.ph-cv-disc').onclick = () => { this.closePopover(); this.gs.discard(seat.id, iid); };
        pop.querySelectorAll('.ph-give-to').forEach(b => b.onclick = () => { this.closePopover(); this.gs.giveCard(seat.id, iid, b.dataset.to); });
    }

    // ---- seat picker ------------------------------------------------------
    openSeatPicker() { this.popKind = 'seats'; this.openSeatId = null; this.renderSeatPicker(); }
    renderSeatPicker() {
        const seats = this.gs.state.seats, me = this.gs.mySeatId;
        const btn = s => {
            const st = this.effectiveCombat(s), mon = s.kind === 'monster';
            return `<button class="ph-seat${mon ? ' mon' : ''}${s.id === me ? ' mine' : ''}" data-seat="${s.id}" style="--c:${mon ? '#d0344a' : PH_COLOR[s.color] || '#888'}">` +
                this.seatFace(s) + `<b>${esc(s.label)}</b>` +
                `<span>${gi('attack')}${st.attack} ${gi('defense')}${st.defense}${mon ? '' : ' ' + gi('life') + s.hp}</span></button>`;
        };
        const pop = this.showPop('seats',
            `<div class="ph-seatpick"><button class="ph-cc-close" aria-label="Close">✕</button>` +
                `<h3>Choose your seat</h3><p>Your hand shows only on this device. You can switch seats at any time.</p>` +
                `<div class="ph-seat-grid">${seats.map(btn).join('')}</div>` +
                `<button class="ph-btn ph-seat-none">${this.gs.seat(me) ? 'Leave my seat' : 'Just watch'}</button></div>`);
        pop.querySelectorAll('.ph-seat').forEach(b => b.onclick = () => { this.closePopover(); this.takeSeat(b.dataset.seat); });
        pop.querySelector('.ph-seat-none').onclick = () => { this.closePopover(); this.gs.setMySeat(null); };
    }
    takeSeat(id) {
        this.gs.setMySeat(id);
        // a phone shows the whole board very small: go to your own piece
        const s = this.gs.seat(id), r = this.app.renderer, close = 34 / r.state.cellSize;
        if (this.smallScreen() && s && s.x != null && !s.dead && r.zoom < close) setTimeout(() => r.centerOn(s.x, s.y, close, true), 60);
    }

    // A seat's portrait, small (its icon if it has no art).
    seatFace(seat) {
        const ch = this.gs.character(seat);
        return ch && ch.art ? Art.img(ch.art, 'ph-face') : `<span class="ph-face">${gi(seat.kind === 'monster' ? 'monster' : 'life')}</span>`;
    }

    // Resolve a combat color key (from GameLogic) to a CSS hex.
    keyHex(key) { return PH_COLOR[key] || (key === 'monster' ? PH_COLOR.MONSTER : key) || '#888'; }

    // ---- shared roll readout (sidebar, color-coded per owner, numbers only) --
    renderRollNums() {
        const el = document.getElementById('ph-roll-nums'); if (!el) return;
        const { lastDice, lastGrid, lastCombat } = this.gs.state;
        let html = '';
        if (lastDice) {
            const seat = this.gs.seat(lastDice.seatId);
            const col = seat ? (PH_COLOR[seat.color] || '#888') : '#888';
            const chips = lastDice.rolls.map(r => {
                const bonus = r.key === 'ba' || r.key === 'bm';
                const fromMod = !!r.from;
                return `<span class="ph-num${bonus ? ' bonus' : ''}${fromMod ? ' mod' : ''}" style="--c:${col}" title="d${r.die}${r.from ? ' · ' + esc(r.from) : (r.key ? ' · ' + r.key : '')}">${r.value}${bonus ? '★' : ''}</span>`;
            }).join('');
            // flat modifier bonus (e.g. SpellBook +1 ×2 → +2), shown as its own chip
            const flat = lastDice.flat || 0;
            const flatChip = flat ? `<span class="ph-num mod" style="--c:${col}" title="${(lastDice.modsApplied || []).map(m => esc(m.source)).join(', ')}">${flat >= 0 ? '+' : ''}${flat}</span>` : '';
            const showTotal = (lastDice.rolls.length > 1 || flat);
            html += `<div class="ph-nums-row"><span class="ph-nums-who" style="color:${seat ? PH_INK[seat.color] || '#888' : '#888'}">${esc(seat ? seat.label : '')}</span>` +
                `<span class="ph-nums-vals">${chips}${flatChip}</span>` +
                (showTotal ? `<span class="ph-nums-tot">=${lastDice.total}</span>` : '') + `</div>`;
        }
        if (lastGrid) {
            const col = PH_COLOR.MONSTER;
            html += `<div class="ph-nums-row"><span class="ph-nums-who" style="color:${PH_INK.MONSTER}">Grid</span>` +
                `<span class="ph-nums-vals"><span class="ph-num" style="--c:${col}">${lastGrid.col}</span>` +
                `<span class="ph-num" style="--c:${col}">${esc(lastGrid.row)}</span></span></div>`;
        }
        if (lastCombat) {
            const atk = this.gs.combatant(lastCombat.attackerId), def = this.gs.combatant(lastCombat.defenderId);
            const ac = this.keyHex(lastCombat.atkKey), dc = this.keyHex(lastCombat.defKey);
            const side = (label, colHex, skulls, shields, dmg) =>
                `<div class="ph-cb-side" style="--c:${colHex}"><span class="ph-cb-name">${esc(label)}</span>` +
                `<span class="ph-cb-nums"><span class="ph-cb-sk">${ICON_SKULL}${skulls}</span>` +
                `<span class="ph-cb-sh">${ICON_SHIELD}${shields}</span></span>` +
                `<span class="ph-cb-dmg">${dmg}</span></div>`;
            const dmgTxt = (target, wounds, repel) => !target ? '' : (target.kind === 'monster'
                ? (repel ? `→ push ${repel}` : 'held') : (wounds ? `→ −${wounds}❤` : 'no dmg'));
            html += `<div class="ph-nums-combat">` +
                side(atk ? atk.label : 'Attacker', ac, lastCombat.atkSkulls, lastCombat.atkShields, dmgTxt(def, lastCombat.woundsToDef, lastCombat.repelDef)) +
                `<span class="ph-cb-vs">vs</span>` +
                side(def ? def.label : 'Defender', dc, lastCombat.defSkulls, lastCombat.defShields, dmgTxt(atk, lastCombat.woundsToAtk, lastCombat.repelAtk)) +
                `</div>`;
            const f = lastCombat.flee;
            if (f) html += `<div class="ph-flee ${f.steps ? 'can' : 'cant'}" title="Each shield beyond what the hero needed to block = 1 step away, taken right now. Nimble (yellow) heroes get 1 step more.">${gi('flee')} Flee: ${f.steps ? `may step ${f.steps} space${f.steps !== 1 ? 's' : ''} away` : 'no spare shields — stuck'}${f.spare ? ` (${f.spare} spare 🛡${f.nimble ? ' +1 nimble' : ''})` : (f.nimble ? ' (nimble)' : '')}</div>`;
            if ((lastCombat.modsDef || []).some(m => /out of reach/.test(m))) html += `<div class="ph-flee cant">attacker out of reach — no blow back</div>`;
        }
        el.innerHTML = html || '';
    }

    // Fire the 3D combat dice once per new resolved exchange (attacker vs defender colors).
    maybeAnimateCombat() {
        const lc = this.gs.state.lastCombat;
        if (!lc || lc.ts === this._combatTs) return;
        this._combatTs = lc.ts;
        if (!window.DiceTray || !window.DiceTray.rollCombat) return;
        if (!(lc.atkFaces || []).length && !(lc.defFaces || []).length) return;
        const done = this.showTrayForRoll();
        window.DiceTray.rollCombat(lc.atkFaces || [], lc.defFaces || [], lc.atkKey || 'monster', lc.defKey || 'monster', done);
    }

    // ---- event log --------------------------------------------------------
    renderLog() {
        const wrap = document.getElementById('ph-log');
        if (this.logCollapsed) {
            // the newest event in one line; tap for the rest
            const last = (this.gs.state.log || []).slice(-1)[0], by = last && this.gs.seat(last.seatId);
            wrap.className = 'folded';
            wrap.innerHTML = `<button id="ph-log-toggle" class="ph-log-tab" title="Open the event log">${gi('log')}<span class="ph-log-last">${last ? `${by ? `<b style="color:${PH_INK[by.color] || '#8a95a0'}">${esc(by.label)}</b> ` : ''}${esc(last.text)}` : 'Log'}</span></button>`;
            document.getElementById('ph-log-toggle').onclick = () => { this.logCollapsed = false; this.renderLog(); };
            return;
        }
        wrap.className = '';
        const entries = (this.gs.state.log || []).slice(-40);
        const rows = entries.map(e => {
            const seat = this.gs.seat(e.seatId);
            const col = seat ? (PH_INK[seat.color] || '#8a95a0') : '#8a95a0';
            const who = seat ? `<b style="color:${col}">${esc(seat.label)}</b> ` : '';
            return `<div class="ph-log-row">${who}${esc(e.text)}</div>`;
        }).join('') || '<div class="ph-log-row ph-muted">No events yet.</div>';
        wrap.innerHTML =
            `<div class="ph-log-head"><span>${gi('log')} Event log</span><button id="ph-log-toggle" class="ph-log-min" aria-label="Fold the log">–</button></div>` +
            `<div class="ph-log-body" id="ph-log-body">${rows}</div>`;
        document.getElementById('ph-log-toggle').onclick = () => { this.logCollapsed = true; this.renderLog(); };
        const body = document.getElementById('ph-log-body'); if (body) body.scrollTop = body.scrollHeight;
    }

    // ---- character popover (art + shaded blocks + rollers) ----------------
    // #ph-pop holds one dialog at a time. Re-rendering the same one (every state change
    // does) keeps its scroll position, so tapping − on life doesn't jump back to the top.
    showPop(kind, html) {
        if (this.app.dock) this.app.dock.close();
        const pop = document.getElementById('ph-pop'), same = pop.dataset.key === kind + (this.openSeatId || '') && pop.style.display !== 'none';
        const scroller = () => pop.querySelector('.ph-sheet-info') || pop.firstElementChild;
        const keep = same && scroller() ? scroller().scrollTop : 0;
        pop.innerHTML = html;
        pop.dataset.key = kind + (this.openSeatId || ''); pop.dataset.kind = kind;
        pop.classList.toggle('again', !!same);       // no entrance animation on a re-render
        pop.style.display = 'flex';
        if (keep) scroller().scrollTop = keep;
        pop.querySelectorAll('.ph-cc-close').forEach(b => b.onclick = () => this.closePopover());
        return pop;
    }
    popOpen() { return !!this.popKind; }
    openPopover(seatId) { this.popKind = 'sheet'; this.openSeatId = seatId; this.renderPopover(); }
    closePopover() {
        this.popKind = null; this.openSeatId = null;
        const pop = document.getElementById('ph-pop'); if (pop) { pop.style.display = 'none'; pop.innerHTML = ''; }
    }

    renderPopover() {
        if (this.gs.minion(this.openSeatId)) return this.renderMinionSheet(this.gs.minion(this.openSeatId));
        const seat = this.gs.seat(this.openSeatId); if (!seat) return this.closePopover();
        const ch = this.gs.character(seat);
        const col = PH_COLOR[seat.color] || '#888';
        const chooser = window.GAME_DATA ? this.characterChooser(seat) : '';
        const score = (this.gs.state.score && this.gs.state.score.collected) || 0;
        const gridBtn = seat.kind === 'monster'
            ? this.monsterMoveHint(ch, score) + this.gridControlHtml(seat, ch) + this.monsterActions(seat, ch, score) : '';

        const pop = this.showPop('sheet',
            `<div class="ph-sheet" style="--c:${col}">` +
                `<button class="ph-cc-close" title="Close" aria-label="Close">✕</button>` +
                `<div class="ph-sheet-top">` +
                    `<div class="ph-sheet-head${chooser ? ' has-choose' : ''}"><h3>${esc(ch ? ch.name : seat.label)}</h3>` +
                        `<span>${esc(ch ? (ch.color || ch.element || '') : '')}</span>${chooser}${this.losBtn()}</div>` +
                    this.diceBar(seat, ch, false) +
                `</div>` +
                `<div class="ph-sheet-body">` +
                    `<div class="ph-sheet-art"${ch && ch.art ? ` style="background-image:url('${esc(ch.art)}')"` : ''}></div>` +
                    `<div class="ph-sheet-info">` +
                        `<div class="ph-sheet-scrim"></div>` +   // transparent spacer on mobile: art peeks through
                        `<div class="ph-sheet-panels">` +
                            this.attackTargetBtn(seat) +
                            gridBtn +
                            this.quirkBlock(seat) +
                            this.heroActions(seat, ch) +
                            this.pieceBlock(seat) +
                            this.combatBlock(seat) +
                            this.formsBlock(seat, ch) +
                            (ch && ch.abilities ? `<div class="ph-cc-block"><h4>Abilities</h4>${abilityLadder(ch.abilities, score)}</div>` : '') +
                            (ch && ch.objectiveAbilities ? `<div class="ph-cc-block"><h4>Objective ${icon('◆/◇')} ladder <span class="ph-lad-score">${score}${GAME_ICONS.obj}</span></h4>${abilityLadder(ch.objectiveAbilities, score)}</div>` : '') +
                        `</div>` +
                    `</div>` +
                `</div>` +
            `</div>`);

        this.wireAttackTarget(pop, seat.id);
        this.wireLosBtn(pop, seat.id);
        this.wireDice(pop, seat);
        this.wireGridControl(pop, seat);
        this.wireStrikeToggle(pop);
        this.wireMonsterActions(pop, seat, score);
        this.wireHeroActions(pop, seat);
        const sel = pop.querySelector('.ph-cc-choose');
        if (sel) sel.onchange = (e) => this.gs.setSeatCharacter(seat.id, e.target.value);

        // piece controls
        const on = (s, fn) => { const el = pop.querySelector(s); if (el) el.onclick = fn; };
        on('.ph-hp-dn', () => this.gs.adjustHp(seat.id, -1));
        on('.ph-hp-up', () => this.gs.adjustHp(seat.id, 1));
        on('.ph-hp-dmg', () => this.gs.adjustHp(seat.id, -(parseInt(pop.querySelector('.ph-hp-amt').value, 10) || 0)));
        on('.ph-kill', () => this.gs.kill(seat.id));
        on('.ph-rev-tick', () => this.gs.reviveTick(seat.id, 1));
        on('.ph-revive', () => this.gs.reviveTick(seat.id, 9999));
        // druid forms
        pop.querySelectorAll('.ph-form-btn').forEach(b => b.onclick = () => this.gs.setForm(seat.id, b.dataset.form || null, false));
        on('.ph-ally-go', () => {
            const who = pop.querySelector('.ph-ally-sel').value;
            const form = pop.querySelector('.ph-ally-form').value;
            if (who) this.gs.setForm(who, form, true);
        });
        on('.ph-atk-go', () => {
            const target = pop.querySelector('.ph-atk-target');
            if (target && target.value) this.attackWith(seat.id, target.value);
        });
    }

    // When you (mySeat) tap an enemy piece, offer to attack it — you are the
    // attacker, the tapped piece is the target (no dropdown needed on the board).
    attackTargetBtn(target) {
        const me = this.gs.seat(this.gs.mySeatId);
        if (!me || !target || me.id === target.id) return '';
        if (me.dead || target.dead || me.x == null || target.x == null) return '';
        if (!this.enemiesOf(me).some(e => e.id === target.id)) return '';
        if (this.walledOff(me, target)) return `<button class="ph-btn" disabled style="width:100%;margin-bottom:8px" title="Attacks can't cross a wall — go round, or through a door.">${gi('wall')} Wall in the way</button>`;
        const col = PH_COLOR[me.color] || '#888';
        return `<button class="ph-btn ph-btn-warn ph-attack-target" style="background:${col};border-color:${col};color:${me.color === 'YELLOW' || me.color === 'GREEN' ? '#14181b' : '#fff'}">` +
            `⚔ Attack with ${esc(me.label)}</button>`;
    }
    wireAttackTarget(pop, targetId) {
        const btn = pop.querySelector('.ph-attack-target');
        if (btn) btn.onclick = () => { this.attackWith(this.gs.mySeatId, targetId); this.closePopover(); };
    }
    // Button (in a piece sheet) that shows this piece's range + line of sight on the board.
    losBtn() { return `<button class="ph-btn ph-los-btn" title="Show this piece's reach (and, for a monster, its sight) on the board, with a distance on every enemy. Then tap an empty cell for walk distance.">${gi('sight')}<span class="ph-los-txt"> Range</span></button>`; }
    wireLosBtn(pop, id) {
        const b = pop.querySelector('.ph-los-btn');
        if (b) b.onclick = () => { this.app.inspectPieceId = id; this.app.pathTargetCell = null; this.closePopover(); this.app.renderer.draw(); this.renderLegend(); };
    }

    // Which side a piece fights on: heroes + their pets vs the monster + its
    // minions/clones/barriers.
    sideOf(ent) { return ent.kind === 'hero' ? 'hero' : ent.kind === 'monster' ? 'monster' : (ent.side || 'monster'); }
    // enemies = every placed, living piece on the opposing side
    enemiesOf(ent) {
        const mine = this.sideOf(ent);
        return this.gs.state.seats.concat(this.gs.state.minions || [])
            .filter(o => o.id !== ent.id && o.x != null && !o.dead && this.sideOf(o) !== mine);
    }
    // Attacks never cross a wall (doors are open). The monster's own strikes follow its
    // sheet (sight is already blocked by walls; The Fog's cloud and the meteor blast
    // ignore them), so only heroes, pets and minions are filtered here.
    walledOff(ent, o) {
        if (ent.kind === 'monster' || ent.clone) return false;
        return window.GameLogic.wallBetween(this.gs.state.board, ent.x, ent.y, o.x, o.y);
    }
    attackRow(ent) {
        // nearest first; the last pick is kept across re-renders while it is still a target
        const reach = this.effectiveCombat(ent).reach || 1, away = o => { const d = this.dist(ent, o); return d === '?' ? 99 : d; };
        const enemies = this.enemiesOf(ent).filter(o => !this.walledOff(ent, o)).sort((a, b) => away(a) - away(b));
        const last = this.atkTarget[ent.id];
        const opts = enemies.map(o => `<option value="${o.id}"${o.id === last ? ' selected' : ''}>${esc(o.label)} · ${this.dist(ent, o)} away${ent.kind !== 'monster' && !ent.clone && away(o) > reach ? ' (too far)' : ''}</option>`).join('')
            || '<option value="">no targets (walls block attacks)</option>';
        return `<div class="ph-atk-row"><select class="ph-atk-target" data-by="${ent.id}" aria-label="Target" title="Pick a target within your reach">${opts}</select>` +
            this.attackPreview(ent) +
            `<button class="ph-btn ph-btn-warn ph-atk-go" title="Resolve one exchange — both sides roll at once"${enemies.length ? '' : ' disabled'}>Attack ⚔</button></div>`;
    }
    // A tiny "this attack will roll ⚔N" preview so contextual dice (form, mods,
    // grid/move strike) are visible before you commit.
    attackPreview(ent) {
        const st = this.effectiveCombat(ent);
        const ch = this.gs.character(ent), c = (ch && ch.combat) || {};
        let dice = st.attack;
        if ((ent.kind === 'monster' || ent.clone) && this.strikeVia === 'move' && c.moveAttack != null) dice = c.moveAttack;
        const mods = (ent.mods || []).filter(m => (m.attackDice || m.skull) && (m.scope === 'attack' || m.scope === 'any'));
        dice += mods.reduce((n, m) => n + (m.attackDice || 0), 0);
        const skulls = (st.baseAttack || 0) + mods.reduce((n, m) => n + (m.skull || 0), 0);
        const tip = `The attack dice you'll roll (each ~50% skull)${skulls ? ' plus guaranteed skulls' : ''}. Skulls past the target's shields wound it; you only get hit back if it's within your reach.`;
        return `<span class="ph-atk-prev" title="${esc(tip)}">⚔${dice}${skulls ? `+${skulls}☠` : ''}</span>`;
    }
    // ⚔ attack: pick an enemy piece and resolve one exchange
    combatBlock(seat) {
        const ch = this.gs.character(seat);
        const c = (ch && ch.combat) || {};
        const st = this.effectiveCombat(seat);   // includes Druid form deltas
        const base = (st.baseAttack ? ` · +${st.baseAttack}☠` : '') + (st.baseShield ? ` · +${st.baseShield}🛡` : '');
        const perks = [];
        if (st.baseShield) perks.push([`+${st.baseShield}🛡 always`, 'You always block this many hits, before rolling — hard to put down.']);
        if (c.rangedAttack) perks.push([`+${c.rangedAttack}⚔ from ${(c.rangedFrom || 1) + 1}+ away`, 'Extra attack dice when you strike from that far — your reward for keeping range.']);
        // Druid form: show the roll bonuses/penalties the form applies
        const FD = window.GameLogic.FORM_COMBAT;
        if (seat.form && FD && FD[seat.form]) {
            const [da, dd] = FD[seat.form];
            perks.unshift([`${seat.form}: ${da >= 0 ? '+' : ''}${da}⚔ / ${dd >= 0 ? '+' : ''}${dd}🛡`, "Your current shape's change to your combat dice."]);
        }
        // Role: who wants to be the one swinging, and who wants to be swung at?
        if (seat.kind === 'hero' && c.attack != null && c.defense != null) {
            const gap = c.attack - c.defense;
            const role = gap >= 2 ? ['⚔ Striker', 'Rolls many attack dice but few defense dice — strike first, avoid being Struck.']
                : gap <= -2 ? ['🛡 Guardian', 'Rolls many defense dice but few attack dice — stand in front and soak the hits.']
                : ['⚖ Balanced', 'Even attack and defense dice.'];
            perks.unshift(role);
        }
        const perkRow = perks.length ? `<div class="ph-cc-perks">${perks.map(p => `<span class="ph-perk" title="${esc(p[1])}">${symbolize(esc(p[0]))}</span>`).join('')}</div>` : '';
        const hTip = '⚔ = attack dice · 🛡 = defense dice · reach = how far you can attack. Both sides roll; skulls beat shields to wound. You only strike back if the attacker is within your reach.';
        return `<div class="ph-cc-block"><h4 title="${esc(hTip)}">Combat — ⚔ ${st.attack} / 🛡 ${st.defense}${symbolize(base)} · reach ${st.reach}</h4>` +
            perkRow + this.strikeToggleHtml(seat) + this.attackRow(seat) + `</div>`;
    }
    // Effective combat stats (base + Druid form + ladders) via the shared reducer.
    effectiveCombat(ent) {
        const data = window.GAME_DATA, GL = window.GameLogic;
        const score = (this.gs.state.score && this.gs.state.score.collected) || 0;
        return GL.combatStats(ent, data, score, GL.monsterCharOf(this.gs.state, data));
    }
    dist(a, b) { return (a.x == null || b.x == null) ? '?' : Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)); }

    // a −/value/+ stepper row for tweaking a single minion stat
    minionStat(label, value, stat) {
        return `<div class="ph-stat-row"><span class="ph-stat-lbl">${label}</span>` +
            `<button class="ph-btn ph-stat-dn" data-stat="${stat}">−</button>` +
            `<span class="ph-stat-val">${value}</span>` +
            `<button class="ph-btn ph-stat-up" data-stat="${stat}">+</button></div>`;
    }
    renderMinionSheet(m) {
        const pop = this.showPop('sheet',
            `<div class="ph-sheet ph-sheet-minion" style="--c:#9b2d2d">` +
                `<button class="ph-cc-close" title="Close" aria-label="Close">✕</button>` +
                `<div class="ph-sheet-top"><div class="ph-sheet-head"><h3>${gi(m.pet ? 'pet' : m.barrier ? 'barrier' : 'minion')} ${esc(m.label)}</h3><span>${m.pet ? 'hawk' : m.barrier ? 'barrier' : 'minion'}</span>${this.losBtn()}</div></div>` +
                `<div class="ph-sheet-body" style="display:block"><div class="ph-sheet-info">` +
                    this.attackTargetBtn(m) +
                    `<div class="ph-cc-block"><h4 title="Drag on the board to move. HP is rolled (d4) on spawn.">Life · ${m.x + 1}-${String.fromCharCode(65 + m.y)}</h4>` +
                        `<div class="ph-hp-row"><button class="ph-btn ph-hp-dn">−</button>` +
                        `<span class="ph-hp-val">❤ ${m.hp}/${m.maxHp}</span>` +
                        `<button class="ph-btn ph-hp-up">+</button>` +
                        `<button class="ph-btn ph-btn-warn ph-min-remove">Remove</button></div>` +
                        `</div>` +
                    `<div class="ph-cc-block"><h4>Enhance</h4>` +
                        this.minionStat('Max ❤', m.maxHp, 'maxHp') +
                        this.minionStat('⚔ Attack', m.attack, 'attack') +
                        this.minionStat('🛡 Defense', m.defense, 'defense') +
                        this.minionStat('Reach', m.reach || 1, 'reach') +
                    `</div>` +
                    `<div class="ph-cc-block"><h4>Combat — ⚔ ${m.attack} / 🛡 ${m.defense}</h4>${this.attackRow(m)}</div>` +
                `</div></div>` +
            `</div>`);
        this.wireAttackTarget(pop, m.id);
        this.wireLosBtn(pop, m.id);
        pop.querySelector('.ph-hp-dn').onclick = () => this.gs.adjustHp(m.id, -1);
        pop.querySelector('.ph-hp-up').onclick = () => this.gs.adjustHp(m.id, 1);
        pop.querySelectorAll('.ph-stat-dn').forEach(b => b.onclick = () => this.gs.adjustMinion(m.id, b.dataset.stat, -1));
        pop.querySelectorAll('.ph-stat-up').forEach(b => b.onclick = () => this.gs.adjustMinion(m.id, b.dataset.stat, 1));
        pop.querySelector('.ph-min-remove').onclick = () => { this.gs.removeMinion(m.id); this.closePopover(); };
        const go = pop.querySelector('.ph-atk-go');
        if (go) go.onclick = () => { const t = pop.querySelector('.ph-atk-target'); if (t && t.value) this.attackWith(m.id, t.value); };
    }

    reviveStep() { const me = this.gs.seat(this.gs.mySeatId); return (window.GameLogic.quirkOf(window.GAME_DATA, me).reviveMult) || 1; }
    pieceBlock(seat) {
        if (seat.kind !== 'hero') return '';
        const cell = (seat.x != null) ? `${seat.x + 1}-${String.fromCharCode(65 + seat.y)}` : 'off board';
        let inner;
        if (seat.dead) {
            inner = `<div class="ph-hp-dead">${gi('grave')} Gravestone — revive counter <b>${seat.grave ? seat.grave.count : 0}</b>` +
                `<div class="ph-hp-row"><button class="ph-btn ph-rev-tick">Spend action −${this.reviveStep()}</button>` +
                `<button class="ph-btn ph-btn-go ph-revive">Revive now (life 4)</button></div></div>`;
        } else {
            inner = `<div class="ph-hp-row">` +
                `<button class="ph-btn ph-hp-dn">−</button>` +
                `<span class="ph-hp-val">❤ ${seat.hp}/${seat.maxHp}</span>` +
                `<button class="ph-btn ph-hp-up">+</button>` +
                `<span class="ph-hp-dmgset" title="Take this much damage at once"><input class="ph-hp-amt" type="number" value="5" min="1">` +
                `<button class="ph-btn ph-hp-dmg">damage</button></span>` +
                `<button class="ph-btn ph-btn-warn ph-kill">Down ${gi('grave')}</button></div>`;
        }
        return `<div class="ph-cc-block"><h4 title="Drag the piece on the board to move it.">Life · ${cell}</h4>${inner}</div>`;
    }

    formsBlock(seat, ch) {
        if (!ch || !/TURTLE|CHEETAH|BEAR|DEER/i.test(ch.abilities || '')) return '';
        const forms = ['TURTLE', 'CHEETAH', 'BEAR', 'DEER'];
        const btns = forms.map(f => `<button class="ph-form-btn${seat.form === f ? ' on' : ''}" data-form="${f}">${f}</button>`).join('') +
            `<button class="ph-form-btn${!seat.form ? ' on' : ''}" data-form="">Normal</button>`;
        const allies = this.gs.state.seats.filter(s => s.kind === 'hero' && s.id !== seat.id);
        const allyRow = allies.length ? `<div class="ph-ally-row">Transform ally: ` +
            `<select class="ph-ally-sel">${allies.map(a => `<option value="${a.id}">${esc(a.label)}</option>`).join('')}</select>` +
            `<select class="ph-ally-form">${forms.map(f => `<option>${f}</option>`).join('')}</select>` +
            `<button class="ph-btn ph-ally-go">Apply (this turn)</button></div>` : '';
        return `<div class="ph-cc-block"><h4>Druid forms</h4><div class="ph-forms">${btns}</div>${allyRow}</div>`;
    }

    // A one-line reminder of this monster's turn budget at the current objective
    // count: how many grid-roll attacks (and their sight/axis) and how many moves
    // (and their reach) it gets — the levers that make monsters feel different.
    monsterMoveHint(ch, score) {
        const st = (ch && ch.stats) || {}, c = (ch && ch.combat) || {};
        // growth track: +1 grid roll (The Fog: +1 move) at each listed objective count
        const grown = list => (list || []).filter(n => score >= n).length;
        const grids = (st.gridRolls || 0) + (st.gridRollsEvery ? Math.floor(score / st.gridRollsEvery) : 0) + grown(st.gridRollsAt);
        const moves = (st.moves || 0) + (st.movesEvery ? Math.floor(score / st.movesEvery) : 0) + grown(st.movesAt);
        const reach = window.GameLogic.ladderValue(c.reach || 1, c.reachLadder, score, 'reach');
        const bits = [];
        if (grids > 0) {
            const axis = st.steerFirst ? 'first one: pick row or column, rest random'
                : { x: 'you pick the column', y: 'you pick the row', choose: 'pick either axis' }[st.gridAxis] || 'fully random';
            bits.push(`${gi('grid')} <b>${grids}</b> grid roll${grids !== 1 ? 's' : ''} (sight ${st.sight || 6}, ${axis})`);
        }
        if (moves > 0) bits.push(`${gi('move')} <b>${moves}</b> move${moves !== 1 ? 's' : ''} (reach ${reach}${st.movementDie ? `, D${st.movementDie}` : ''})`);
        const tip = 'A grid roll drops the monster on a square and strikes every hero it SEES (sight). A move slides it and strikes a hero within REACH. Both grow as objectives are collected.';
        return bits.length ? `<div class="ph-move-hint" title="${esc(tip)}">${bits.join(' · ')}</div>` : '';
    }
    // Grid-roll control: monsters that roll fully random get a plain button;
    // axis-choosers get a value input for the axis they control (the other rolls).
    gridControlHtml(seat, ch) {
        const st = (ch && ch.stats) || {};
        if ((st.gridRolls || 0) <= 0) return '';   // no grid roll (The Fog / Ghathag)
        const axis = st.steerFirst ? 'choose' : st.gridAxis;
        const randBtn = `<button class="ph-btn ph-btn-go ph-grid-rand" style="width:100%;margin:6px 0 8px;">${gi('grid')} Roll grid ▸ random</button>`;
        if (!axis || axis === 'random')
            return randBtn;
        const chooseAxis = axis === 'choose';
        const axisCtl = chooseAxis
            ? `<select class="ph-grid-axis"><option value="x">Column</option><option value="y">Row</option></select>`
            : `<input type="hidden" class="ph-grid-axis" value="${axis}">`;
        const label = st.steerFirst ? 'FIRST grid roll this turn: pick a row or column; the other is rolled'
            : chooseAxis ? 'Pick an axis + value; the other is rolled'
            : (axis === 'x' ? 'You pick the Column; the Row is rolled' : 'You pick the Row; the Column is rolled');
        return `<div class="ph-grid-ctl"><div class="ph-muted" style="font-size:10px;margin-bottom:3px;">${gi('grid')} ${label}</div>` +
            `<div class="ph-atk-row">${axisCtl}<input class="ph-grid-val" type="number" min="1" value="1" style="width:54px">` +
            `<button class="ph-btn ph-btn-go ph-grid-go">Roll grid</button></div></div>` +
            (st.steerFirst ? `<div class="ph-muted" style="font-size:10px;margin-top:4px;">Every other grid roll:</div>` + randBtn : '');
    }
    wireGridControl(container, seat) {
        const rnd = container.querySelector('.ph-grid-rand');
        const roll = (axis, val) => {
            if (this.smallScreen()) { this.closePopover(); this.app.dock.close(); }   // the landing square lights up on the board
            this.gs.rollGrid(seat.id, this.app.board.cols, this.app.board.rows, axis, val);
        };
        if (rnd) rnd.onclick = () => roll();
        const go = container.querySelector('.ph-grid-go');
        if (go) go.onclick = () => {
            const axisEl = container.querySelector('.ph-grid-axis'), valEl = container.querySelector('.ph-grid-val');
            const axis = axisEl ? axisEl.value : 'x';
            const val = parseInt(valEl && valEl.value, 10) || 1;
            roll(axis, val);
        };
    }
    // Monster strike-type toggle (grid-roll attack vs the weaker/other move attack).
    strikeToggleHtml(seat) {
        const ch = this.gs.character(seat), c = (ch && ch.combat) || {};
        if (seat.kind !== 'monster' || c.moveAttack == null) return '';
        const via = this.strikeVia || 'grid', st = this.effectiveCombat(seat);
        return `<div class="ph-strike-row"><span class="ph-muted" style="font-size:10px">Strike as:</span> ` +
            `<button class="ph-strike${via === 'grid' ? ' on' : ''}" data-via="grid" title="A grid-roll attack (hits everyone in sight)">Grid ⚔${st.attack}</button>` +
            `<button class="ph-strike${via === 'move' ? ' on' : ''}" data-via="move" title="A move attack (hits a hero within reach)">Move ⚔${c.moveAttack}</button></div>`;
    }
    wireStrikeToggle(container) {
        container.querySelectorAll('.ph-strike').forEach(b => b.onclick = () => { this.strikeVia = b.dataset.via; this.render(); });
    }
    // Resolve an attack, tagging the monster's engagement (grid vs move) so the
    // right attack value is used.
    attackWith(attackerId, defenderId) {
        const a = this.gs.combatant(attackerId);
        const via = (a && (a.kind === 'monster' || a.clone)) ? (this.strikeVia || 'grid') : undefined;
        this.gs.attack(attackerId, defenderId, this.app.board.cols, this.app.board.rows, via);
    }

    // Per-monster board actions (spawn a clone, place a barrier). Rendered on the
    // monster sheet; the piece appears next to the monster and is then dragged.
    monsterActions(seat, ch, score) {
        if (!ch) return '';
        const id = ch.id, btns = [];
        if (id === 'maraurnzol' && score >= 6) btns.push(`<button class="ph-btn ph-mon-clone" style="width:100%;margin-bottom:6px;">${gi('clone')} Add clone (6◇)</button>`);
        if (id === 'ghathag' && score >= 3) {
            const hp = 2 + (score >= 4 ? 2 : 0) + (score >= 7 ? 2 : 0);
            btns.push(`<button class="ph-btn ph-mon-barrier" style="width:100%;margin-bottom:6px;">${gi('barrier')} Place barrier (❤${hp})</button>`);
        }
        return btns.join('');
    }
    // A free-ish cell next to a piece, to drop a spawned piece (clone/barrier/pet).
    nearCell(ent) {
        const cols = this.app.board.cols, rows = this.app.board.rows;
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1]]) {
            const x = (ent.x || 0) + dx, y = (ent.y || 0) + dy;
            if (x >= 0 && y >= 0 && x < cols && y < rows) return { x, y };
        }
        return { x: ent.x || 0, y: ent.y || 0 };
    }
    wireMonsterActions(pop, seat, score) {
        const clone = pop.querySelector('.ph-mon-clone');
        if (clone) clone.onclick = () => { const c = this.nearCell(seat); this.gs.addClone(c.x, c.y); this.closePopover(); };
        const bar = pop.querySelector('.ph-mon-barrier');
        if (bar) bar.onclick = () => {
            const hp = 2 + (score >= 4 ? 2 : 0) + (score >= 7 ? 2 : 0); const c = this.nearCell(seat);
            this.gs.addMinion({ x: c.x, y: c.y, hp, barrier: true, label: 'Barrier' });
            this.closePopover();
        };
    }

    // The monster's own portrait for "find the monster" buttons (icon fallback).
    monsterFace(mon) {
        const ch = mon && this.gs.character(mon);
        return ch && ch.art ? Art.img(ch.art, 'ph-mon-face') : gi('monster');
    }
    // The colour's shared quirk (both heroes of a colour have it).
    quirkBlock(seat) {
        const q = seat.kind === 'hero' && window.GameLogic.quirkOf(window.GAME_DATA, seat);
        if (!q || !q.quirk) return '';
        return `<div class="ph-quirk" title="Both ${esc(seat.color.toLowerCase())} heroes share this quirk">` +
            `<b>${esc(q.quirk)}</b> ${fmt(q.text)}</div>`;
    }
    // Per-hero board actions (Hunter's hawk). Rendered on the hero sheet.
    heroActions(seat, ch) {
        if (!ch || seat.kind !== 'hero' || ch.id !== 'hunter') return '';
        const hawk = (this.gs.state.minions || []).find(m => m.pet);
        return hawk ? `<div class="ph-pet-note">${gi('pet')} Hawk on the board (❤${hawk.hp}). It flies 5 free over obstacles (not walls); 1☼ to attack.</div>`
            : `<button class="ph-btn ph-hero-pet" style="width:100%;margin-bottom:6px;">${gi('pet')} Summon hawk (2☼)</button>`;
    }
    wireHeroActions(pop, seat) {
        const pet = pop.querySelector('.ph-hero-pet');
        if (pet) pet.onclick = () => {
            const c = this.nearCell(seat);
            const alpha = ((this.gs.state.score && this.gs.state.score.collected) || 0) >= 5;   // 5◆: great hawk
            this.gs.addMinion({ x: c.x, y: c.y, side: 'hero', pet: true, attack: alpha ? 3 : 2, defense: 1, hp: alpha ? 5 : 3,
                ownerColor: seat.color, label: alpha ? 'Great hawk' : 'Hawk' });
            this.closePopover();
        };
    }

    characterChooser(seat) {
        const d = window.GAME_DATA; if (!d) return '';
        const list = seat.kind === 'monster' ? d.monsters : d.heroes.filter(h => h.color === seat.color);
        if (list.length < 2) return '';
        return `<select class="ph-cc-choose" title="Swap character">` +
            list.map(c => `<option value="${c.id}"${c.id === seat.characterId ? ' selected' : ''}>${esc(c.name)}</option>`).join('') + `</select>`;
    }

    characterDice(seat, ch) {
        if (!ch || !ch.stats) return [];
        const s = ch.stats;
        if (seat.kind === 'monster') {
            const out = [];
            if (s.monsterDie) out.push({ key: 'die', label: 'Die', die: s.monsterDie, grp: 'a' });
            if (s.movementDie) out.push({ key: 'move', label: 'Move', die: s.movementDie, grp: 'm' });
            return out;
        }
        // bonus dice (ba/bm) get their own group so the action/movement group
        // rolls don't sweep them in — bonus dice may only be spent on their bonus.
        const defs = [['a1', 'a1 ☼', 'a'], ['a2', 'a2 ☼', 'a'], ['m1', 'M1 ֍', 'm'], ['m2', 'M2 ֍', 'm'], ['ba', 'BA ☼', 'ba'], ['bm', 'BM ֍', 'bm']];
        return defs.filter(([k]) => s[k]).map(([k, label, grp]) => ({ key: k, label, die: s[k], grp }));
    }

    // ---- discard viewer ---------------------------------------------------
    showDiscard(name) {
        const d = this.gs.state.decks[name]; if (!d || !d.discard.length) return;
        if (this.gs.mySeatId) this.gs.log(`looked at the ${name} discard`, this.gs.mySeatId);
        const cards = d.discard.slice().reverse().map(inst => {
            const c = this.gs.card(inst.cid); return c ? `<div class="ph-card">${this.cardFace(c)}</div>` : '';
        }).join('');
        this.popKind = 'discard'; this.openSeatId = null;
        this.showPop('discard', `<div class="ph-discard-view"><div class="ph-dv-head"><b>${name === 'White' ? 'Hero' : 'Monster'} discard (${d.discard.length})</b>` +
            `<button class="ph-cc-close" aria-label="Close">✕</button></div><div class="ph-cards">${cards}</div></div>`);
    }

    // ---- card + die rendering --------------------------------------------
    cardArt(c, large) { return c.art ? (large ? `<img class="ph-art" src="${esc(c.art)}" alt="">` : Art.img(c.art, 'ph-art')) : `<div class="ph-noart">${esc(c.name)}</div>`; }   // deck piles still use the name fallback
    cardFace(c, large) {
        const dark = c.deck === 'Black';
        return `<div class="ph-cardface ${dark ? 'blk' : 'wht'}${c.art ? '' : ' noart'}">` +
            (c.art ? `<div class="ph-cf-art">${this.cardArt(c, large)}</div>` : '') +
            `<div class="ph-cf-info"><div class="ph-cf-top"><span class="ph-cf-cost">${icon(c.cost || '0')}</span>` +
                `<span class="ph-cf-name">${esc(c.name)}</span></div>` +
                this.cardTiming(c) +
                `<div class="ph-cf-text">${fmt(c.text || '')}</div></div></div>`;
    }
    // WHEN can it be played? ☼-cost cards: only on your own turn (you spend action
    // points). Free cards: any time, on either side's turn — even mid-fight.
    cardTiming(c) {
        let tag;
        if (c.timing === 'draw') tag = `<span class="ph-cf-when draw">${gi('draw')} Resolves when drawn</span>`;
        else if (/^\s*0\s*$/.test(String(c.cost || '0'))) tag = `<span class="ph-cf-when any">${gi('anytime')} Any time</span>`;
        else tag = `<span class="ph-cf-when turn">${gi('action')} Your turn</span>`;
        let sig = '';
        if (c.monster) {
            const m = ((window.GAME_DATA && window.GAME_DATA.monsters) || []).find(x => x.id === c.monster);
            sig = `<span class="ph-cf-sig">${gi('claw')} ${esc(m ? m.name : c.monster)}</span>`;
        }
        return `<div class="ph-cf-tags">${tag}${sig}</div>`;
    }
    dieFace(n) {
        return PH_DICE.includes(Number(n))
            ? `<img class="ph-die-img" src="dice/d${n}.png" alt="d${n}">`
            : `<span class="ph-die-img ph-die-num">d${n}</span>`;
    }
    dieResult(n, value, key) {
        return `<div class="ph-die-res">${this.dieFace(n)}<span class="ph-die-val">${value}</span>` +
            (key ? `<span class="ph-die-tag">${icon(key === 'die' ? '◆' : key)}</span>` : '') + `</div>`;
    }
}

// small shared formatting helpers (reuse GAME_ICONS from designer.js)
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c])); }
function symbolize(html) {
    if (typeof GAME_ICONS === 'undefined') return html;
    return html.replace(/☼/g, GAME_ICONS.action).replace(/֍/g, GAME_ICONS.move)
               .replace(/◆/g, GAME_ICONS.obj).replace(/◇/g, GAME_ICONS.objOutline);
}
function icon(s) { return symbolize(esc(s)); }
// A game icon by meaning (js/icons.js), e.g. gi('attack'), gi('roll'), gi('flee').
function gi(key) { return window.GameIcons ? window.GameIcons.svg(key) : ''; }
function fmt(s) { return symbolize(esc(s).replace(/\n/g, '<br>')); }
// Render an ability block as an objective LADDER: lines like "2◆: ...", "6◇: ..."
// or "x◆: ..." become rows that light up once the live objective count reaches
// their threshold (◆ = repeatable each turn, ◇ = one-time trigger). Every other
// line is kept as a plain note so flavour/rules text still shows.
function abilityLadder(text, score) {
    score = score || 0;
    const LINE = /^\s*(x|\d+(?:\s*,\s*\d+)*)\s*([◆◇])\s*:?\s*(.*)$/i;
    // Locked rungs past the NEXT unlock fold away behind a "+N locked" toggle,
    // so a sheet shows what you have and what's coming next, not the whole road.
    let nextNeed = Infinity;
    String(text || '').split('\n').forEach(raw => {
        const m = raw.trim().match(LINE); if (!m || /^x$/i.test(m[1])) return;
        const need = Math.min(...m[1].split(',').map(n => parseInt(n, 10)).filter(n => !isNaN(n)));
        if (need > score && need < nextNeed) nextNeed = need;
    });
    let hidden = 0;
    const rows = String(text || '').split('\n').map(raw => {
        const line = raw.trim();
        if (!line) return '';
        const m = line.match(LINE);
        if (!m) return `<div class="ph-lad-note${line.length > 150 ? ' long' : ''}"${line.length > 150 ? ' title="Tap to read all"' : ''}>${fmt(line)}</div>`;
        const token = m[1], type = m[2], body = m[3];
        const scaling = /^x$/i.test(token);
        const nums = scaling ? [] : token.split(',').map(n => parseInt(n, 10)).filter(n => !isNaN(n));
        const need = nums.length ? Math.min(...nums) : 0;
        const on = scaling || score >= need;
        const far = !on && need > nextNeed;
        if (far) hidden++;
        const cls = `ph-lad ${on ? 'on' : 'off'} ${type === '◇' ? 'once' : 'rep'}${far ? ' far' : ''}`;
        const tip = scaling ? 'scales with objectives (each turn)'
            : (type === '◇' ? `one-time trigger at ${token}` : `active each turn from ${token}`) + (on ? '' : ` — locked (need ${need})`);
        return `<div class="${cls}" title="${esc(tip)}">` +
            `<span class="ph-lad-th">${esc(scaling ? 'x' : token)}${icon(type)}${on ? '' : ' ' + gi('lock')}</span>` +
            `<span class="ph-lad-body">${fmt(body)}</span></div>`;
    }).join('');
    const more = hidden ? `<button class="ph-lad-more" type="button"><span class="ph-lm-more">+${hidden} more locked ▾</span><span class="ph-lm-less">hide locked ▴</span></button>` : '';
    return `<div class="ph-ladder">${rows}${more}</div>`;
}
// compact label for a queued modifier chip
function describeModShort(m) {
    const b = [];
    if (m.flat) b.push((m.flat >= 0 ? '+' : '') + m.flat);
    (m.dice || []).forEach(d => b.push('+d' + d.die));
    if (m.attackDice) b.push('+' + m.attackDice + '⚔');
    if (m.defenseDice) b.push('+' + m.defenseDice + '🛡');
    if (m.skull) b.push('+' + m.skull + '☠');
    if (m.shield) b.push('+' + m.shield + '🛡');
    return esc(b.join(' ') || '·');
}
