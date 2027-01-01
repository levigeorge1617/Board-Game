const PET_ART = 'players/hawk.jpg';   // the Hunter's hawk token

class Renderer {
    constructor(canvas, boardState) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.state = boardState;
        this.panX = 50; this.panY = 50; this.zoom = 1.0;
        this.minZoom = 0.1; this.maxZoom = 3.0;
        this.imgCache = {};
    }

    // Draw a painted icon (js/icons.js) centred at cx,cy, `w` wide. False until it has loaded.
    drawIcon(ctx, key, cx, cy, w, color) {
        const img = window.GameIcons && window.GameIcons.image(key, color);
        if (!img) return false;
        if (!img.complete || !img.naturalWidth) { if (!img._hooked) { img._hooked = true; img.addEventListener('load', () => this.draw()); } return false; }
        ctx.drawImage(img, cx - w / 2, cy - w / 2, w, w);
        return true;
    }

    getImg(src) {
        if (!src) return null;
        if (this.imgCache[src]) return this.imgCache[src];
        const img = new Image(), small = window.Art ? window.Art.small(src) : src;
        img.onload = () => this.draw();
        img.onerror = () => { img.onerror = null; if (small !== src) img.src = src; };   // no small copy of this art
        img.src = small;
        this.imgCache[src] = img;
        return img;
    }

    // The canvas is sized in DEVICE pixels (sharp on phones' 2–3x screens) but every
    // coordinate the app uses — pan, zoom, pointer positions — stays in CSS pixels.
    resizeCanvas() {
        const el = this.canvas.parentElement;
        this.cssW = el.clientWidth; this.cssH = el.clientHeight;
        this.dpr = Math.min(window.devicePixelRatio || 1, 2.5);
        this.canvas.width = Math.round(this.cssW * this.dpr);
        this.canvas.height = Math.round(this.cssH * this.dpr);
        this.canvas.style.width = this.cssW + 'px'; this.canvas.style.height = this.cssH + 'px';
        this.draw();
    }

    // ---- view: fit / centre / glide ------------------------------------------
    // The part of the canvas not covered by the play bar, coordinate strips or the
    // hand tray (window.app.play supplies the overlays' edges).
    freeRect() {
        const W = this.cssW || this.canvas.width, H = this.cssH || this.canvas.height;
        const play = window.app && window.app.appMode === 'play' && window.app.play;
        const r = { left: 30, top: (this.topInset || 0) + 30, right: W - 8, bottom: H - 8 };
        if (play && play.boardBottomInset) r.bottom = H - Math.max(8, play.boardBottomInset());
        if (window.app && window.app.dock) {             // small screens: the open sheet
            const c = window.app.dock.covers();
            r.bottom = Math.min(r.bottom, H - c.bottom - 8); r.left += c.left;
        }
        if (r.bottom - r.top < 80) r.bottom = Math.min(H, r.top + 80);
        return r;
    }
    // Whole board in view.
    fitBoard(animate) {
        const f = this.freeRect(), s = this.state.cellSize, bw = this.state.cols * s, bh = this.state.rows * s;
        const z = Math.max(this.minZoom, Math.min(this.maxZoom, Math.min((f.right - f.left) / bw, (f.bottom - f.top) / bh)));
        const px = f.left + ((f.right - f.left) - bw * z) / 2, py = f.top + ((f.bottom - f.top) - bh * z) / 2;
        this.viewTo(z, px, py, animate);
        this._fitView = { z, px, py };
    }
    // Is the view where the last fit left it, or gliding there (the user hasn't panned/zoomed)?
    isFitted() {
        const v = this._fitView, at = this._glide ? this._goal : { z: this.zoom, px: this.panX, py: this.panY };
        return !!v && Math.abs(v.z - at.z) < 1e-6 && Math.abs(v.px - at.px) < 0.5 && Math.abs(v.py - at.py) < 0.5;
    }
    // Fit again after a panel opened or closed over the board. If that would shrink the board
    // to a thumbnail (short screens), leave it where it is, under the panel, until it closes.
    refit(animate) {
        const f = this.freeRect(), s = this.state.cellSize, now = this._fitView ? this._fitView.z : this.zoom;
        if (Math.min((f.right - f.left) / (this.state.cols * s), (f.bottom - f.top) / (this.state.rows * s)) < now * 0.65) return this.draw();
        this.fitBoard(animate);
    }
    // Centre a square in the free area, zooming in to at least `minZoom`.
    centerOn(cx, cy, minZoom, animate) {
        const f = this.freeRect(), s = this.state.cellSize;
        const z = Math.max(this.zoom, Math.min(this.maxZoom, minZoom || 0));
        // near the board's edge, stop at the edge instead of showing empty space beyond it
        const place = (lo, hi, c, n) => { const len = n * s * z, p = (lo + hi) / 2 - (c + 0.5) * s * z; return len > hi - lo ? Math.min(lo, Math.max(hi - len, p)) : p; };
        this.viewTo(z, place(f.left, f.right, cx, this.state.cols), place(f.top, f.bottom, cy, this.state.rows), animate);
    }
    // Is a square's centre inside the free area?
    cellOnScreen(cx, cy) {
        const f = this.freeRect(), s = this.state.cellSize * this.zoom;
        const x = this.panX + (cx + 0.5) * s, y = this.panY + (cy + 0.5) * s;
        return x >= f.left && x <= f.right && y >= f.top && y <= f.bottom;
    }
    // Glide to a view. A pan/pinch from the player mid-glide wins: the glide stops.
    viewTo(z, px, py, animate) {
        if (this._glide) cancelAnimationFrame(this._glide);
        this._glide = null;
        if (!animate) { this.zoom = z; this.panX = px; this.panY = py; this.draw(); return; }
        this._goal = { z, px, py };
        const z0 = this.zoom, x0 = this.panX, y0 = this.panY, t0 = performance.now(), dur = 280;
        let last = { z: z0, x: x0, y: y0 };
        const step = (now) => {
            if (this.zoom !== last.z || this.panX !== last.x || this.panY !== last.y) { this._glide = null; return; }   // player took over
            const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
            this.zoom = z0 + (z - z0) * e; this.panX = x0 + (px - x0) * e; this.panY = y0 + (py - y0) * e;
            last = { z: this.zoom, x: this.panX, y: this.panY };
            this.draw();
            this._glide = k < 1 ? requestAnimationFrame(step) : null;
            if (k >= 1) { this.zoom = z; this.panX = px; this.panY = py; if (this._fitView && this._fitView.z === z) this._fitView = { z, px, py }; }
        };
        this._glide = requestAnimationFrame(step);
    }

    screenToWorld(screenX, screenY) {
        const worldX = (screenX - this.panX) / this.zoom;
        const worldY = (screenY - this.panY) / this.zoom;
        return {
            cellX: Math.floor(worldX / this.state.cellSize),
            cellY: Math.floor(worldY / this.state.cellSize),
            localX: worldX % this.state.cellSize,
            localY: worldY % this.state.cellSize
        };
    }

    // One redraw per frame, however fast touch events arrive.
    drawSoon(selectionBox) {
        this._soonBox = selectionBox || null;
        if (!this._soon) this._soon = requestAnimationFrame(() => { this._soon = null; this.draw(null, 0, 0, this._soonBox); });
    }

    draw(stampTemplate = null, stampX = 0, stampY = 0, selectionBox = null) {
        const ctx = this.ctx;
        const dpr = this.dpr || 1;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        ctx.clearRect(0, 0, this.cssW || this.canvas.width, this.cssH || this.canvas.height);
        ctx.save();
        ctx.translate(this.panX, this.panY);
        ctx.scale(this.zoom, this.zoom);

        const size = this.state.cellSize;

        // 1. Floors — flat color plus a light pattern per material so indoor
        //    floors read as tile / planks / flagstone (matches the printed look)
        const tilesetColors = (typeof FLOOR_COLORS !== 'undefined') ? FLOOR_COLORS : {
            'grass': '#345e37', 'mud': '#5c4033', 'path': '#7a6b58',
            'tile': '#94442a', 'wood': '#9a5a32', 'stone': '#5b5e62'
        };

        // only the squares in view: zoomed in on a phone that is a small part of the board
        const cell = size * this.zoom, clampTo = (v, hi) => Math.max(0, Math.min(hi, v));
        const c0 = clampTo(Math.floor(-this.panX / cell), this.state.cols), c1 = clampTo(Math.ceil(((this.cssW || this.canvas.width) - this.panX) / cell), this.state.cols);
        const r0 = clampTo(Math.floor(-this.panY / cell), this.state.rows), r1 = clampTo(Math.ceil(((this.cssH || this.canvas.height) - this.panY) / cell), this.state.rows);
        for (let r = r0; r < r1; r++) {
            for (let c = c0; c < c1; c++) {
                const terrainType = this.state.floors[`${c},${r}`];
                const x = c * size, y = r * size;
                if (terrainType && tilesetColors[terrainType]) {
                    ctx.fillStyle = tilesetColors[terrainType];
                    ctx.fillRect(x, y, size, size);
                    this.floorPattern(ctx, terrainType, x, y, size, c, r);
                } else {
                    ctx.fillStyle = '#161a1d';
                    ctx.fillRect(x, y, size, size);
                }
            }
        }

        // 1.5 Render Selected Column & Row Highlights 
        if (window.app && window.app.appMode === 'play') {
            ctx.fillStyle = 'rgba(0, 204, 255, 0.15)';
            if (window.app.highlightedCol !== null && window.app.highlightedCol < this.state.cols) {
                ctx.fillRect(window.app.highlightedCol * size, 0, size, this.state.rows * size);
            }
            if (window.app.highlightedRow !== null && window.app.highlightedRow < this.state.rows) {
                ctx.fillRect(0, window.app.highlightedRow * size, this.state.cols * size, size);
            }
        }

        // 2. Active Template Stamp Preview Layer
        if (stampTemplate) {
            ctx.fillStyle = 'rgba(0, 122, 204, 0.2)';
            Object.keys(stampTemplate.floors || {}).forEach(k => {
                const [cx, cy] = k.split(',').map(Number);
                ctx.fillRect((stampX + cx) * size, (stampY + cy) * size, size, size);
            });
        }

        // 3. Render Grid System Lines
        ctx.strokeStyle = 'rgba(255,255,255,0.04)'; ctx.lineWidth = 1; ctx.beginPath();
        for (let c = 0; c <= this.state.cols; c++) { ctx.moveTo(c * size, 0); ctx.lineTo(c * size, this.state.rows * size); }
        for (let r = 0; r <= this.state.rows; r++) { ctx.moveTo(0, r * size); ctx.lineTo(this.state.cols * size, r * size); }
        ctx.stroke();

        // 4. Grid coordinate labels are drawn last, in screen space (drawLabels),
        //    so they stay pinned to the edges of the view while the board pans.

        // 5. Draw Structural Walls & Doors
        const drawEdgeLayer = (edgesMap, ox = 0, oy = 0, isPreview = false) => {
            Object.keys(edgesMap).forEach(key => {
                const [x, y] = key.split(',').map(Number);
                const edge = edgesMap[key]; const cx = (x + ox) * size; const cy = (y + oy) * size;
                if (edge.top > 0) {
                    ctx.strokeStyle = edge.top === 1 ? (isPreview ? '#00ccff' : '#9aa7b5') : '#ffcc00';
                    ctx.lineWidth = edge.top === 1 ? 5 : 7;
                    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + size, cy); ctx.stroke();
                }
                if (edge.left > 0) {
                    ctx.strokeStyle = edge.left === 1 ? (isPreview ? '#00ccff' : '#9aa7b5') : '#ffcc00';
                    ctx.lineWidth = edge.left === 1 ? 5 : 7;
                    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx, cy + size); ctx.stroke();
                }
            });
        };
        drawEdgeLayer(this.state.edges);
        if (stampTemplate && stampTemplate.edges) drawEdgeLayer(stampTemplate.edges, stampX, stampY, true);

        // 6. Token Layer (Perfectly centered bold values, specialty renders for objectives/locks/keys)
        this.state.tokens.forEach(t => {
            const tx = t.x * size + size / 2;
            const ty = t.y * size + size / 2;
            const radius = size * 0.38;
            
            ctx.save();
            ctx.beginPath(); ctx.arc(tx, ty, radius, 0, Math.PI * 2);
            ctx.fillStyle = t.color; ctx.fill();
            ctx.lineWidth = 2; ctx.strokeStyle = '#ffffff'; ctx.stroke();

            // Unique visual identifier ring setups for corresponding Locks and Keys
            if ((t.type === 'lock' || t.type === 'key') && t.matchPattern) {
                ctx.beginPath(); ctx.arc(tx, ty, radius - 4, 0, Math.PI * 2);
                ctx.strokeStyle = t.matchPattern; ctx.lineWidth = 3; ctx.stroke();
            }
            // Objective glow ring indicators
            if (t.type === 'objective') {
                ctx.beginPath(); ctx.arc(tx, ty, radius - 3, 0, Math.PI * 2);
                ctx.strokeStyle = '#000000'; ctx.lineWidth = 1; ctx.stroke();
            }

            // Print counter value directly in the vertical/horizontal center anchor
            const val = (t.hp !== undefined) ? t.hp : 10;
            ctx.fillStyle = (t.color === '#ffff33' || t.type === 'objective') ? '#000000' : '#ffffff';
            ctx.font = 'bold 15px sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(val, tx, ty);
            ctx.restore();
        });

        // 6.4 LoS / range inspector overlay (under the pieces so tokens stay readable)
        if (window.app && window.app.appMode === 'play' && window.app.inspectPieceId &&
            window.app.play && window.app.play.gs.state.started) {
            this.drawInspect(ctx, size);
        }

        // 6.5 Game pieces (heroes/monster/minions) from the synced play state.
        // Shown in play AND design mode (so wired pieces can be pre-placed on a map).
        if (window.app && (window.app.appMode === 'play' || window.app.appMode === 'design') &&
            window.app.play && window.app.play.gs.state.started) {
            this.drawPieces(ctx, size);
        }

        // 7. Render Active Structural Region Template Selection Outlines
        if (selectionBox) {
            ctx.strokeStyle = '#e0a800'; ctx.lineWidth = 2; ctx.setLineDash([6, 4]);
            ctx.strokeRect(selectionBox.x * size, selectionBox.y * size, selectionBox.w * size, selectionBox.h * size);
            ctx.fillStyle = 'rgba(224, 168, 0, 0.15)'; ctx.fillRect(selectionBox.x * size, selectionBox.y * size, selectionBox.w * size, selectionBox.h * size);
            ctx.setLineDash([]);
        }
        ctx.restore();

        this.drawLabels();
        this.drawDragReadout();
        if (this.onAfterDraw) this.onAfterDraw();
    }

    // While a piece is held: where it is ("7-G") and how many steps that is from where it
    // started, in a bubble above it, clear of the finger.
    drawDragReadout() {
        const play = window.app && window.app.play, d = play && play.dragPiece;
        if (!d || (d.x === d.sx && d.y === d.sy)) return;
        const ent = play.gs.combatant(d.seatId); if (!ent) return;
        const key = [d.seatId, d.x, d.y].join();
        if (this._dragKey !== key) { this._dragKey = key; this._dragSteps = this.pathDistance(ent, d.x, d.y).dist; }
        const n = this._dragSteps, text = `${d.x + 1}-${String.fromCharCode(65 + d.y)}  ·  ${n == null ? 'no way through' : n + (n === 1 ? ' step' : ' steps')}`;
        const ctx = this.ctx, s = this.state.cellSize * this.zoom, W = this.cssW || this.canvas.width;
        ctx.save();
        ctx.font = 'bold 14px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
        const w = ctx.measureText(text).width + 22, h = 28;
        const x = Math.max(w / 2 + 6, Math.min(W - w / 2 - 6, this.panX + (d.x + 0.5) * s));
        const y = Math.max((this.topInset || 0) + h, this.panY + d.y * s - Math.max(26, 54 - s));
        ctx.fillStyle = n == null ? '#7a2c2c' : '#0f1214'; ctx.strokeStyle = n == null ? '#ff8a8a' : '#00ccff'; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, 14); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, x, y + 0.5);
        ctx.restore();
    }

    // Light surface detail drawn over a floor square's base color.
    floorPattern(ctx, type, x, y, size, c, r) {
        ctx.save();
        if (type === 'tile') {                       // 2x2 checker of square tiles
            ctx.fillStyle = 'rgba(0,0,0,0.13)';
            const h = size / 2;
            if ((c + r) % 2 === 0) { ctx.fillRect(x, y, h, h); ctx.fillRect(x + h, y + h, h, h); }
            else { ctx.fillRect(x + h, y, h, h); ctx.fillRect(x, y + h, h, h); }
            ctx.strokeStyle = 'rgba(255,230,200,0.10)'; ctx.lineWidth = 1;
            ctx.strokeRect(x + 0.5, y + 0.5, size - 1, size - 1);
        } else if (type === 'wood') {                // planks with staggered butt joints
            ctx.strokeStyle = 'rgba(40,20,5,0.35)'; ctx.lineWidth = 1; ctx.beginPath();
            for (let i = 1; i < 4; i++) { const py = y + Math.round(i * size / 4) + 0.5; ctx.moveTo(x, py); ctx.lineTo(x + size, py); }
            for (let i = 0; i < 4; i++) {
                const jx = x + ((c * 3 + r * 5 + i * 7) % 4 + 0.5) * size / 4;
                ctx.moveTo(jx, y + i * size / 4); ctx.lineTo(jx, y + (i + 1) * size / 4);
            }
            ctx.stroke();
        } else if (type === 'stone') {               // offset flagstones
            ctx.strokeStyle = 'rgba(0,0,0,0.30)'; ctx.lineWidth = 1.5; ctx.beginPath();
            const h = size / 2, off = (r % 2) ? h / 2 : 0;
            ctx.moveTo(x, y + h); ctx.lineTo(x + size, y + h);
            ctx.moveTo(x + h - off, y); ctx.lineTo(x + h - off, y + h);
            ctx.moveTo(x + h / 2 + off, y + h); ctx.lineTo(x + h / 2 + off, y + size);
            ctx.stroke();
        }
        ctx.restore();
    }

    // Where the column numbers / row letters sit on screen. Each set follows the
    // board, but sticks to the top / left edge of the view (below the play bar,
    // if any) once the board is panned past it, so coordinates never scroll away.
    labelLayout() {
        const size = this.state.cellSize, z = this.zoom;
        const top = this.topInset || 0;
        const font = Math.max(10, Math.min(16, Math.round(16 * Math.min(1, z * 1.15))));
        const colNat = this.panY - Math.max(16 * z, 12), rowNat = this.panX - Math.max(18 * z, 12);
        const colY = Math.max(colNat, top + 14), rowX = Math.max(rowNat, 16);
        return { size, z, top, font, colY, rowX, colStuck: colY > colNat + 0.5, rowStuck: rowX > rowNat + 0.5 };
    }

    drawLabels() {
        const ctx = this.ctx, L = this.labelLayout(), { size, z } = L;
        const W = this.cssW || this.canvas.width, H = this.cssH || this.canvas.height;
        const app = window.app, play = app && app.appMode === 'play';
        const c0 = Math.max(0, Math.floor(-this.panX / (size * z))), c1 = Math.min(this.state.cols - 1, Math.ceil((W - this.panX) / (size * z)));
        const r0 = Math.max(0, Math.floor(-this.panY / (size * z))), r1 = Math.min(this.state.rows - 1, Math.ceil((H - this.panY) / (size * z)));
        ctx.save();
        // a soft band behind a label strip once it is pinned over the board
        ctx.fillStyle = 'rgba(12, 14, 16, 0.78)';
        if (L.colStuck) ctx.fillRect(Math.max(0, this.panX), L.colY - 12, Math.min(W, this.panX + this.state.cols * size * z) - Math.max(0, this.panX), 24);
        if (L.rowStuck) ctx.fillRect(L.rowX - 13, Math.max(L.top, this.panY), 26, Math.min(H, this.panY + this.state.rows * size * z) - Math.max(L.top, this.panY));
        ctx.font = `bold ${L.font}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.shadowColor = 'rgba(0, 0, 0, 0.85)'; ctx.shadowBlur = 4; ctx.shadowOffsetX = 1; ctx.shadowOffsetY = 1;
        // zoomed far out (a phone showing the whole board): label every 2nd / 5th line so numbers don't run together
        const px = size * z, cStep = px >= 22 ? 1 : px >= 11 ? 2 : 5, rStep = px >= 15 ? 1 : px >= 8 ? 2 : 4;
        for (let c = c0; c <= c1; c++) {
            const hl = play && app.highlightedCol === c;
            if (!hl && c !== 0 && (c + 1) % cStep) continue;
            ctx.fillStyle = hl ? '#00ccff' : '#b0b6bd';
            ctx.fillText(c + 1, this.panX + (c + 0.5) * size * z, L.colY);
        }
        for (let r = r0; r <= r1; r++) {
            const y = this.panY + (r + 0.5) * size * z;
            if (y < L.colY + 10) continue;            // don't collide with the column strip
            const hlr = play && app.highlightedRow === r;
            if (!hlr && r % rStep) continue;
            ctx.fillStyle = hlr ? '#00ccff' : '#b0b6bd';
            ctx.fillText(String.fromCharCode(65 + r), L.rowX, y);
        }
        ctx.restore();
    }

    // Screen point → { col } / { row } if it lands on a coordinate label strip.
    labelAt(sx, sy) {
        const L = this.labelLayout(), cell = L.size * L.z;
        const bx = sx - this.panX, by = sy - this.panY;
        if (Math.abs(sy - L.colY) <= 14 && bx >= 0 && bx < this.state.cols * cell) return { col: Math.floor(bx / cell) };
        if (Math.abs(sx - L.rowX) <= 16 && by >= 0 && by < this.state.rows * cell) return { row: Math.floor(by / cell) };
        return null;
    }

    drawPieces(ctx, size) {
        const play = window.app.play;
        const gs = play.gs;
        const drag = play.dragPiece;
        const FORM_ART = { DEER: 'players/druid1.jpg', BEAR: 'players/druid2.jpg', TURTLE: 'players/druid3.jpg', CHEETAH: 'players/druid4.jpg' };
        const colorOf = (typeof PH_COLOR !== 'undefined') ? PH_COLOR : {};

        // origin marker: while a piece is held, ring where it came from so it can be
        // put back if the move is cancelled.
        if (drag && drag.sx != null && (drag.x !== drag.sx || drag.y !== drag.sy)) {
            const ox = drag.sx * size + size / 2, oy = drag.sy * size + size / 2, r = size * 0.4;
            ctx.save();
            ctx.setLineDash([5, 4]); ctx.lineWidth = 2.5; ctx.strokeStyle = 'rgba(224,168,0,0.9)';
            ctx.beginPath(); ctx.arc(ox, oy, r, 0, Math.PI * 2); ctx.stroke();
            ctx.setLineDash([]); ctx.fillStyle = 'rgba(224,168,0,0.12)';
            ctx.beginPath(); ctx.arc(ox, oy, r, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = 'rgba(224,168,0,0.95)'; ctx.font = `${size * 0.3}px sans-serif`;
            ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('↩', ox, oy);
            ctx.restore();
        }

        gs.state.seats.forEach(seat => {
            if (seat.x == null || seat.y == null) return;
            let px = seat.x, py = seat.y;
            if (drag && drag.seatId === seat.id) { px = drag.x; py = drag.y; }
            const cx = px * size + size / 2, cy = py * size + size / 2, r = size * 0.42;
            const color = colorOf[seat.color] || '#888';

            ctx.save();
            if (seat.dead) {
                // gravestone
                ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
                ctx.fillStyle = '#3a3f43'; ctx.fill();
                ctx.lineWidth = 3; ctx.strokeStyle = color; ctx.stroke();
                if (!this.drawIcon(ctx, 'grave', cx, cy - size * 0.02, r * 1.25, '#cfd6db')) {
                    ctx.fillStyle = '#cfd6db'; ctx.font = `bold ${size * 0.5}px sans-serif`;
                    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                    ctx.fillText('☠', cx, cy - size * 0.05);
                }
                this.badge(ctx, cx + r * 0.7, cy + r * 0.7, size, seat.grave ? seat.grave.count : 0, '#111', '#e0a800');
            } else {
                const ch = gs.character(seat);
                let art = ch && ch.art;
                if (seat.form && FORM_ART[seat.form]) art = FORM_ART[seat.form];
                const img = art ? this.getImg(art) : null;
                ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
                ctx.fillStyle = color; ctx.fill();
                if (img && img.complete && img.naturalWidth) {
                    ctx.save(); ctx.clip();
                    const s = Math.max((r * 2) / img.naturalWidth, (r * 2) / img.naturalHeight);
                    const w = img.naturalWidth * s, h = img.naturalHeight * s;
                    ctx.drawImage(img, cx - w / 2, cy - h / 2 - r * 0.15, w, h);
                    ctx.restore();
                }
                ctx.lineWidth = 3.5; ctx.strokeStyle = color; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
                ctx.lineWidth = 1.5; ctx.strokeStyle = '#0d0f11'; ctx.beginPath(); ctx.arc(cx, cy, r + 1.8, 0, Math.PI * 2); ctx.stroke();
                if (seat.kind === 'hero') this.badge(ctx, cx + r * 0.72, cy + r * 0.72, size, seat.hp, '#111', color, '#fff');
                if (seat.form) {
                    ctx.fillStyle = '#0d0f11cc'; ctx.strokeStyle = color; ctx.lineWidth = 1;
                    const fw = size * 0.62;
                    ctx.beginPath(); ctx.roundRect(cx - fw / 2, cy - r - size * 0.28, fw, size * 0.26, 3); ctx.fill(); ctx.stroke();
                    ctx.fillStyle = '#fff'; ctx.font = `bold ${size * 0.17}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                    ctx.fillText(seat.form, cx, cy - r - size * 0.15);
                }
            }
            // name label
            ctx.fillStyle = '#e8ecef'; ctx.font = `${size * 0.2}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
            ctx.shadowColor = '#000'; ctx.shadowBlur = 3;
            ctx.fillText(seat.label, cx, cy + r + 2);
            ctx.restore();
        });

        // minions (monster-side combat pieces)
        (gs.state.minions || []).forEach(m => {
            if (m.x == null || m.y == null) return;
            let px = m.x, py = m.y;
            if (drag && drag.seatId === m.id) { px = drag.x; py = drag.y; }
            const cx = px * size + size / 2, cy = py * size + size / 2;

            if (m.barrier) {   // Ghathag's obstacle: a gray blocking block, not a fighter
                const bw = size * 0.86, bh = size * 0.86;
                ctx.save();
                ctx.fillStyle = '#6b6f74'; ctx.strokeStyle = '#3a3d41'; ctx.lineWidth = 2;
                ctx.beginPath(); ctx.roundRect(cx - bw / 2, cy - bh / 2, bw, bh, 4); ctx.fill(); ctx.stroke();
                ctx.strokeStyle = '#4a4e52'; ctx.lineWidth = 1.5;
                ctx.beginPath(); ctx.moveTo(cx - bw / 2, cy); ctx.lineTo(cx + bw / 2, cy);
                ctx.moveTo(cx, cy - bh / 2); ctx.lineTo(cx, cy + bh / 2); ctx.stroke();
                this.badge(ctx, cx + bw * 0.42, cy - bh * 0.42, size, m.hp, '#111', '#c8552f', '#fff');
                ctx.restore();
                return;
            }

            const r = size * (m.clone ? 0.42 : 0.34);
            ctx.save();
            ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
            ctx.fillStyle = m.color || '#9b2d2d'; ctx.fill();
            if (m.clone) {   // render the clone with the monster's art, ringed to read as a copy
                const ch = window.GAME_DATA && (window.GAME_DATA.monsters || []).find(x => x.id === m.characterId);
                const img = ch && ch.art ? this.getImg(ch.art) : null;
                if (img && img.complete && img.naturalWidth) {
                    ctx.save(); ctx.clip();
                    const sc = Math.max((r * 2) / img.naturalWidth, (r * 2) / img.naturalHeight);
                    ctx.drawImage(img, cx - img.naturalWidth * sc / 2, cy - img.naturalHeight * sc / 2 - r * 0.15, img.naturalWidth * sc, img.naturalHeight * sc);
                    ctx.restore();
                }
                ctx.lineWidth = 3; ctx.strokeStyle = '#ff6b6b'; ctx.setLineDash([4, 3]);
                ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
                ctx.fillStyle = '#ffd7d7'; ctx.font = `${size * 0.18}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
                ctx.fillText('clone', cx, cy + r + 1);
            } else if (m.pet) {   // the Hunter's hawk: portrait token, gold ring, name below
                const pet = this.getImg(PET_ART);
                if (pet && pet.complete && pet.naturalWidth) {
                    ctx.save(); ctx.clip();
                    const sc = Math.max((r * 2) / pet.naturalWidth, (r * 2) / pet.naturalHeight);
                    ctx.drawImage(pet, cx - pet.naturalWidth * sc / 2, cy - pet.naturalHeight * sc / 2, pet.naturalWidth * sc, pet.naturalHeight * sc);
                    ctx.restore();
                } else this.drawIcon(ctx, 'pet', cx, cy, r * 1.25, '#3a2e08');
                ctx.lineWidth = 2.5; ctx.strokeStyle = '#d9a520'; ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
                this.badge(ctx, cx + r * 0.7, cy + r * 0.7, size, m.hp, '#111', '#d9a520', '#fff');
                ctx.fillStyle = '#e8ecef'; ctx.font = `${size * 0.18}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
                ctx.shadowColor = '#000'; ctx.shadowBlur = 3; ctx.fillText(m.label || 'Pet', cx, cy + r + 1);
            } else {
                ctx.lineWidth = 2.5; ctx.strokeStyle = '#3a0d0d'; ctx.stroke();
                if (!this.drawIcon(ctx, 'minion', cx, cy - size * 0.01, r * 1.3, '#f2e6e6')) {
                    ctx.fillStyle = '#f2e6e6'; ctx.font = `${size * 0.34}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
                    ctx.fillText('☠', cx, cy - size * 0.02);
                }
                this.badge(ctx, cx + r * 0.7, cy + r * 0.7, size, m.hp, '#111', '#9b2d2d', '#fff');
            }
            ctx.restore();
        });
    }

    // Is line-of-sight from cell (x0,y0) to (x1,y1) blocked? A ray between the two
    // cell centers is traced. It is blocked by a wall OR a door edge (value >= 1),
    // or by any object/token or piece sitting in an intermediate cell.
    losBlocked(x0, y0, x1, y1, ignoreCover) {
        if (x0 === x1 && y0 === y1) return false;
        if (ignoreCover) return false;   // Maraurn'Zol's meteor burns through walls & objects
        const edges = this.state.edges;
        const blockEdge = (key, side) => { const e = edges[key]; return !!(e && e[side] >= 1); };  // wall(1) or door(2)
        const ax = x0 + 0.5, ay = y0 + 0.5, bx = x1 + 0.5, by = y1 + 0.5;
        const dx = bx - ax, dy = by - ay;
        // vertical grid-line crossings → the "left" edge of the entered column
        if (dx !== 0) {
            const lo = Math.min(ax, bx), hi = Math.max(ax, bx);
            for (let gx = Math.ceil(lo); gx <= Math.floor(hi); gx++) {
                if (gx <= lo || gx >= hi) continue;
                const t = (gx - ax) / dx, row = Math.floor(ay + dy * t);
                if (blockEdge(`${gx},${row}`, 'left')) return true;
            }
        }
        // horizontal grid-line crossings → the "top" edge of the entered row
        if (dy !== 0) {
            const lo = Math.min(ay, by), hi = Math.max(ay, by);
            for (let gy = Math.ceil(lo); gy <= Math.floor(hi); gy++) {
                if (gy <= lo || gy >= hi) continue;
                const t = (gy - ay) / dy, col = Math.floor(ax + dx * t);
                if (blockEdge(`${col},${gy}`, 'top')) return true;
            }
        }
        // objects/tokens (barriers, locks, objectives…) and pieces in an intermediate
        // cell break line of sight — endpoints (the looker and the target) don't.
        const gs = window.app && window.app.play && window.app.play.gs;
        const occupied = (cx, cy) => {
            if ((cx === x0 && cy === y0) || (cx === x1 && cy === y1)) return false;
            if (this.state.tokens.some(t => t.x === cx && t.y === cy)) return true;
            if (gs && gs.state.seats.some(s => s.x === cx && s.y === cy && !s.dead)) return true;
            if (gs && (gs.state.minions || []).some(m => m.x === cx && m.y === cy)) return true;
            return false;
        };
        const n = Math.ceil(Math.hypot(dx, dy) * 3) + 1;
        for (let i = 1; i < n; i++) {
            const t = i / n, cx = Math.floor(ax + dx * t), cy = Math.floor(ay + dy * t);
            if (occupied(cx, cy)) return true;
        }
        return false;
    }
    // Resolve a piece's live SIGHT (how far it can see) and REACH (how far it can
    // attack), both objective-scaled, via the shared reducer helpers.
    inspectStats(ent) {
        const play = window.app.play, data = window.GAME_DATA, GL = window.GameLogic;
        const score = GL.scoreOf(play.gs.state), monChar = GL.monsterCharOf(play.gs.state, data);
        const ch = GL.charSheetOf(ent, data);
        const reach = GL.effectiveReach(ent, data, score, monChar);
        // Only the MONSTER's sight/line-of-sight matter (for its grid-roll attacks).
        // A hero just has reach — no sight limit, and walls don't gate its strikes.
        const isHero = ent.kind === 'hero';
        return {
            sight: isHero ? reach : GL.effectiveSight(ent, data, score, monChar),
            reach,
            blast: GL.effectiveBlast(ent, data, score),
            ignoreCover: isHero || !!(ch && ch.combat && ch.combat.ignoreCover),
            diagonal: GL.canDiagonal(ent),
        };
    }
    reachOf(ent) { return ent ? this.inspectStats(ent).reach : 1; }

    // Can this piece's ATTACK reach that square? Attacks only stop at walls (doors are
    // open; pieces don't block). The monster's strike uses its sight line, unless it
    // ignores cover (the Fog's cloud, the meteor).
    canHit(ent, x, y, ignoreCover) {
        if (ignoreCover) return true;
        if (ent.kind === 'monster' || ent.clone) return !this.losBlocked(ent.x, ent.y, x, y, false);
        return !window.GameLogic.wallBetween(this.state, ent.x, ent.y, x, y);
    }

    // Draw the SIGHT area (what it can see) + REACH area (what it can attack) +
    // line-of-sight rays with a distance label on every enemy — even out of sight.
    // SEEN = within sight + clear line; IN RANGE = within reach + clear line.
    drawInspect(ctx, size) {
        const play = window.app.play;
        const ent = play.gs.combatant(window.app.inspectPieceId);
        if (!ent || ent.x == null || ent.dead) return;
        const { sight, reach, blast, ignoreCover } = this.inspectStats(ent);
        const green = window.GameLogic.canDiagonal(ent);   // GREEN also moves diagonally
        const cx = ent.x * size + size / 2, cy = ent.y * size + size / 2;
        const cols = this.state.cols, rows = this.state.rows;
        const span = Math.max(sight, reach, blast);
        // range/sight/reach are measured as a SQUARE (a space in any direction,
        // diagonals included) — Chebyshev distance — for every piece.
        const rangeDist = (x, y) => Math.max(Math.abs(ent.x - x), Math.abs(ent.y - y));

        ctx.save();
        // shade every cell by how the piece relates to it: in reach (attack) >
        // in sight (seen) > (blast hazard for a meteor monster). LoS-blocked cells
        // within sight are shown faint so cover reads at a glance.
        for (let yy = Math.max(0, ent.y - span); yy <= Math.min(rows - 1, ent.y + span); yy++) {
            for (let xx = Math.max(0, ent.x - span); xx <= Math.min(cols - 1, ent.x + span); xx++) {
                if (xx === ent.x && yy === ent.y) continue;
                const d = rangeDist(xx, yy);
                const clear = !this.losBlocked(ent.x, ent.y, xx, yy, ignoreCover);
                const hittable = this.canHit(ent, xx, yy, ignoreCover);   // attacks: only walls block
                let fill = null;
                if (hittable && d <= reach) fill = 'rgba(224,90,60,0.30)';          // in range / can be hit
                else if (clear && d <= sight) fill = 'rgba(224,168,0,0.16)';     // seen (not in range)
                else if (d <= sight) fill = 'rgba(120,130,140,0.10)';           // in sight distance but cover blocks
                if (fill) { ctx.fillStyle = fill; ctx.fillRect(xx * size, yy * size, size, size); }
            }
        }
        // meteor blast hazard ring around the piece (Maraurn'Zol)
        if (blast > 0) {
            ctx.strokeStyle = 'rgba(255,90,60,0.9)'; ctx.lineWidth = 2.5; ctx.setLineDash([3, 3]);
            this.strokeRange(ctx, ent.x, ent.y, blast, size, green); ctx.setLineDash([]);
        }
        // sight + reach boundary outlines — a SQUARE for everyone; the GREEN piece
        // also gets a diamond (its diagonal move) drawn over the square.
        ctx.strokeStyle = 'rgba(224,168,0,0.7)'; ctx.lineWidth = 1.5; ctx.setLineDash([5, 4]);
        this.strokeRange(ctx, ent.x, ent.y, sight, size, green);
        ctx.strokeStyle = 'rgba(224,90,60,0.9)'; ctx.setLineDash([]);
        this.strokeRange(ctx, ent.x, ent.y, reach, size, green);

        // rays + distance badge to every enemy (seen/in-range/out-of-sight colored)
        (play.enemiesOf(ent) || []).forEach(e => {
            const ex = e.x * size + size / 2, ey = e.y * size + size / 2;
            const blocked = this.losBlocked(ent.x, ent.y, e.x, e.y, ignoreCover);
            const d = rangeDist(e.x, e.y);
            const inRange = this.canHit(ent, e.x, e.y, ignoreCover) && d <= reach;
            const seen = !blocked && d <= sight;
            let col = 'rgba(150,160,170,0.5)';                 // out of sight / behind cover
            if (inRange) col = 'rgba(224,90,60,0.95)';
            else if (seen) col = 'rgba(224,168,0,0.95)';
            ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(ex, ey);
            ctx.lineWidth = 2.5; ctx.strokeStyle = col; ctx.setLineDash(seen ? [] : [6, 5]);
            ctx.stroke(); ctx.setLineDash([]);
            if (inRange) { ctx.beginPath(); ctx.arc(ex, ey, size * 0.5, 0, Math.PI * 2); ctx.strokeStyle = '#e05a3c'; ctx.lineWidth = 3; ctx.stroke(); }
            // distance number on the enemy (top-left) — shows even when out of sight
            const bg = inRange ? '#e05a3c' : (seen ? '#e0a800' : '#5b636b');
            this.badge(ctx, ex - size * 0.42, ey - size * 0.42, size, d, '#0d0f11', bg, '#fff');
        });
        // second-pick: shortest-path step count to a chosen empty cell
        if (window.app.pathTargetCell) this.drawPathTo(ctx, size, ent);
        ctx.restore();
    }

    // ---- movement pathing (for the "count of spaces" second-pick) ---------
    // A wall edge (value 1) blocks a step; a door (2) is passable. Orthogonal for
    // everyone; the GREEN hero may also cut diagonally.
    edgeOpen(x0, y0, x1, y1) {
        const e = this.state.edges, w = (k, s) => e[k] && e[k][s] === 1;
        if (x1 === x0 + 1) return !w(`${x1},${y0}`, 'left');
        if (x1 === x0 - 1) return !w(`${x0},${y0}`, 'left');
        if (y1 === y0 + 1) return !w(`${x0},${y1}`, 'top');
        if (y1 === y0 - 1) return !w(`${x0},${y0}`, 'top');
        return true;
    }
    movePassableStep(x, y, nx, ny) {
        if (nx !== x && ny !== y)   // diagonal: pass if either L-route around the corner is wall-free
            return (this.edgeOpen(x, y, nx, y) && this.edgeOpen(nx, y, nx, ny)) ||
                   (this.edgeOpen(x, y, x, ny) && this.edgeOpen(x, ny, nx, ny));
        return this.edgeOpen(x, y, nx, ny);
    }
    moveBlockedSet(sx, sy, tx, ty) {   // cells you can't walk through (pieces/tokens), minus origin/target
        const gs = window.app.play.gs, set = new Set();
        const add = (x, y) => { if (x == null || (x === sx && y === sy) || (x === tx && y === ty)) return; set.add(x + ',' + y); };
        this.state.tokens.forEach(t => add(t.x, t.y));
        gs.state.seats.forEach(s => { if (!s.dead) add(s.x, s.y); });
        (gs.state.minions || []).forEach(m => add(m.x, m.y));
        return set;
    }
    pathDistance(ent, tx, ty) {
        const cols = this.state.cols, rows = this.state.rows, sx = ent.x, sy = ent.y;
        if (sx === tx && sy === ty) return { dist: 0, path: [[sx, sy]] };
        const diagonal = window.GameLogic.canDiagonal(ent);
        const dirs = diagonal ? [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] : [[1, 0], [-1, 0], [0, 1], [0, -1]];
        const blocked = this.moveBlockedSet(sx, sy, tx, ty), key = (x, y) => x + ',' + y;
        const prev = {}, seen = new Set([key(sx, sy)]), q = [[sx, sy]];
        let head = 0;
        while (head < q.length) {
            const [x, y] = q[head++];
            for (const [dx, dy] of dirs) {
                const nx = x + dx, ny = y + dy, k = key(nx, ny);
                if (nx < 0 || ny < 0 || nx >= cols || ny >= rows || seen.has(k)) continue;
                if (!this.movePassableStep(x, y, nx, ny)) continue;
                if (blocked.has(k) && !(nx === tx && ny === ty)) continue;
                seen.add(k); prev[k] = key(x, y);
                if (nx === tx && ny === ty) {
                    const path = []; let cur = k;
                    while (cur) { path.push(cur.split(',').map(Number)); cur = prev[cur]; }
                    return { dist: path.length - 1, path: path.reverse() };
                }
                q.push([nx, ny]);
            }
        }
        return { dist: null, path: null };   // walled off / unreachable
    }
    drawPathTo(ctx, size, ent) {
        const tc = window.app.pathTargetCell; if (!tc) return;
        const { dist, path } = this.pathDistance(ent, tc.x, tc.y);
        if (path && path.length > 1) {
            ctx.save(); ctx.strokeStyle = 'rgba(0,204,255,0.85)'; ctx.lineWidth = 3; ctx.setLineDash([2, 5]); ctx.lineCap = 'round';
            ctx.beginPath();
            path.forEach(([x, y], i) => { const px = (x + 0.5) * size, py = (y + 0.5) * size; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); });
            ctx.stroke(); ctx.restore();
        }
        const cx = (tc.x + 0.5) * size, cy = (tc.y + 0.5) * size;
        ctx.save();
        ctx.fillStyle = dist == null ? 'rgba(200,70,70,0.22)' : 'rgba(0,204,255,0.20)';
        ctx.fillRect(tc.x * size, tc.y * size, size, size);
        ctx.strokeStyle = dist == null ? '#c84646' : '#00ccff'; ctx.lineWidth = 2.5;
        ctx.strokeRect(tc.x * size + 2, tc.y * size + 2, size - 4, size - 4);
        const label = dist == null ? '✕' : String(dist);
        ctx.font = `bold ${size * 0.5}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.lineWidth = 4; ctx.strokeStyle = '#04121a'; ctx.strokeText(label, cx, cy);
        ctx.fillStyle = '#fff'; ctx.fillText(label, cx, cy);
        ctx.restore();
    }

    // Outline the range as a SQUARE (a space in any direction). The GREEN piece,
    // which also moves diagonally, additionally gets a diamond drawn over the box.
    strokeRange(ctx, gx, gy, range, size, green) {
        if (range <= 0) return;
        const cx = (gx + 0.5) * size, cy = (gy + 0.5) * size, e = (range + 0.5) * size;
        ctx.beginPath(); ctx.rect(cx - e, cy - e, e * 2, e * 2); ctx.stroke();
        if (green) {
            ctx.beginPath();
            ctx.moveTo(cx, cy - e); ctx.lineTo(cx + e, cy); ctx.lineTo(cx, cy + e); ctx.lineTo(cx - e, cy); ctx.closePath();
            ctx.stroke();
        }
    }

    badge(ctx, x, y, size, text, textColor, bg, ring) {
        const br = size * 0.2;
        ctx.beginPath(); ctx.arc(x, y, br, 0, Math.PI * 2);
        ctx.fillStyle = bg; ctx.fill();
        if (ring) { ctx.lineWidth = 1.5; ctx.strokeStyle = ring; ctx.stroke(); }
        ctx.fillStyle = textColor === '#111' ? '#fff' : textColor;
        ctx.font = `bold ${size * 0.22}px sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(text, x, y);
    }
}