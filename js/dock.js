/*
 * Dock — the action bar on small screens (bottom edge in portrait, left edge when
 * the phone is held sideways). Each tab opens one group of the sidebar's sections
 * as a sheet, so on a phone the dice, the attack picker and the decks are one tap
 * away and the board stays visible, and usable, above them.
 *
 * On desktop the dock is hidden and the sidebar is the usual fixed panel: the
 * sections are the same DOM nodes in both layouts (css/mobile.css shows a group
 * by #sidebar[data-panel]), so nothing is wired twice.
 */
const DOCK_TABS = {
    play: [
        { id: 'dice', icon: 'roll', label: 'Dice', title: 'Roll dice' },
        { id: 'combat', icon: 'attack', label: 'Attack', title: 'Attack' },
        { id: 'hand', icon: 'cards', label: 'Hand' },
        { id: 'decks', icon: 'draw', label: 'Decks', title: 'Decks' },
        { id: 'menu', icon: 'gear', label: 'Menu', title: 'Table' },
    ],
    design: [
        { id: 'go-play', icon: 'play', label: 'Play' },
        { id: 'tools', icon: 'wall', label: 'Tools', title: 'Board tools' },
        { id: 'undo', glyph: '↶', label: 'Undo' },
        { id: 'redo', glyph: '↷', label: 'Redo' },
        { id: 'fit', glyph: '⤢', label: 'Fit' },
    ],
    designer: [
        { id: 'go-play', icon: 'play', label: 'Play' },
        { id: 'go-design', icon: 'board', label: 'Board' },
        { id: 'data', icon: 'gear', label: 'Files', title: 'Import and export' },
    ],
};

class Dock {
    constructor(app) {
        this.app = app;
        this.el = document.getElementById('dock');
        this.sheet = document.getElementById('sidebar');
        this.panel = null;                   // the open panel's id, or null
        this.query = window.matchMedia('(max-width: 820px), (max-height: 520px)');   // keep in step with css/mobile.css
        this.sideways = window.matchMedia('(max-height: 520px) and (orientation: landscape)');       // dock on the left edge
        this.query.addEventListener('change', () => this.close());
        this.sideways.addEventListener('change', () => this.close());
        this.el.addEventListener('click', e => { const b = e.target.closest('[data-tab]'); if (b) this.tap(b.dataset.tab); });
        document.getElementById('sheet-close').addEventListener('click', () => this.close());
        this.sheet.addEventListener('transitionend', e => { if (e.target === this.sheet && e.propertyName === 'transform') this.settled(); });
        this.initSwipe();
        document.addEventListener('keydown', e => {
            if (e.key !== 'Escape') return;
            if (this.app.play && this.app.play.popOpen()) this.app.play.closePopover(); else this.close();
        });
        this.render();
    }
    get compact() { return this.query.matches; }
    tabs() { return DOCK_TABS[this.app.appMode] || DOCK_TABS.play; }

    tap(id) {
        const app = this.app, play = app.play;
        if (id === 'go-play') return app.ui.switchSystemMode('play');
        if (id === 'go-design') return app.ui.switchSystemMode('design');
        if (id === 'undo') return app.handleUndo();
        if (id === 'redo') return app.handleRedo();
        if (id === 'fit') return app.renderer.fitBoard(true);
        if (play) play.closePopover();
        if (id === 'hand') {
            this.close();
            if (!play.gs.state.started) return toast('Tap Deal & start first.');
            if (!play.gs.seat(play.gs.mySeatId)) return play.openSeatPicker();
            return play.setHandOpen(!play.handOpen);
        }
        if (this.panel === id) return this.close();
        if (['dice', 'combat', 'decks'].includes(id) && !play.gs.state.started) return toast('Tap Deal & start first.');
        this.open(id);
    }
    open(id) {
        const tab = this.tabs().find(t => t.id === id); if (!tab || !this.compact) return;
        this.noteFit();
        if (this.app.play) this.app.play.setHandOpen(false);
        this.panel = id;
        this.sheet.dataset.panel = id;
        document.getElementById('sheet-title').textContent = tab.title || tab.label;
        document.getElementById('sheet-body').scrollTop = 0;
        this.sheet.classList.add('open');
        this.render();
        if (window.DiceTray) window.DiceTray.resize();
    }
    close() {
        if (!this.panel) return;
        this.noteFit();
        this.panel = null;
        this.sheet.classList.remove('open');
        this.render();
    }
    // A board that fills the free space keeps filling it as a sheet comes and goes.
    noteFit() { this._wasFitted = this._wasFitted || this.app.renderer.isFitted(); }
    settled() {
        if (this._wasFitted) this.app.renderer.refit(true); else this.app.renderer.draw();
        this._wasFitted = false;
        if (window.DiceTray) window.DiceTray.resize();
    }
    // How much of the board area the open sheet covers, in px.
    covers() {
        if (!this.panel || !this.compact) return { bottom: 0, left: 0 };
        const s = this.sheet, c = this.app.canvas.getBoundingClientRect();
        if (this.sideways.matches) return { bottom: 0, left: Math.max(0, s.offsetLeft + s.offsetWidth - c.left) };
        return { bottom: Math.max(0, c.bottom - (this.el.getBoundingClientRect().top - s.offsetHeight)), left: 0 };
    }

    render() {
        const play = this.app.play, seat = play && play.gs.seat(play.gs.mySeatId), started = play && play.gs.state.started;
        const handOn = this.app.appMode === 'play' && play && play.handOpen && seat;
        const html = this.tabs().map(t => {
            const on = this.panel === t.id || (t.id === 'hand' && handOn);
            const n = t.id === 'hand' && started && seat ? seat.hand.length : null;
            return `<button class="dock-tab${on ? ' on' : ''}${t.id === 'hand' ? ' dock-hand' : ''}" data-tab="${t.id}"${/^(go-|undo|redo|fit)/.test(t.id) ? '' : ` aria-expanded="${on}"`}>` +
                `<span class="dock-ic">${t.glyph || gi(t.icon)}${n != null ? `<b class="dock-n">${n}</b>` : ''}</span><span class="dock-lbl">${t.label}</span></button>`;
        }).join('');
        if (html !== this._html) { this._html = html; this.el.innerHTML = html; }
    }

    // Drag the sheet's header down (sideways when the phone is held sideways) to close it.
    initSwipe() {
        const head = document.getElementById('sheet-head');
        let start = null;
        const sideways = () => this.sideways.matches;
        head.addEventListener('touchstart', e => { const t = e.touches[0]; start = { x: t.clientX, y: t.clientY, d: 0 }; }, { passive: true });
        head.addEventListener('touchmove', e => {
            if (!start) return;
            const t = e.touches[0];
            start.d = Math.max(0, sideways() ? start.x - t.clientX : t.clientY - start.y);
            this.sheet.style.transition = 'none';
            this.sheet.style.transform = sideways() ? `translateX(${-start.d}px)` : `translateY(${start.d}px)`;
            if (e.cancelable) e.preventDefault();
        }, { passive: false });
        const end = () => {
            if (!start) return;
            const d = start.d; start = null;
            this.sheet.style.transition = ''; this.sheet.style.transform = '';
            if (d > 60) this.close();
        };
        head.addEventListener('touchend', end); head.addEventListener('touchcancel', end);
    }
}

// A short message near the top of the screen that goes away by itself.
function toast(text, ms) {
    const el = document.getElementById('toast'); if (!el) return;
    el.textContent = text;
    el.classList.add('show');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove('show'), ms || 2600);
}
