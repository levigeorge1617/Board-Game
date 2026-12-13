/*
 * Heroes vs Monster — procedural card painter.
 *
 * Paints a 1000x611 card illustration from a small scene spec:
 *   { palette, setting, subject: [elements], fx: [...], seed }
 * Layers: dark atmospheric backdrop → flow-field brush strokes (painted
 * texture) → silhouetted setting (city / dungeon / forest / sky / ruins) →
 * fog and god-rays → the lit subject (each shape painted inside its own
 * silhouette with a light-side gradient, brush texture, rim light and a soft
 * ink edge) → particles → colour grade, vignette and grain.
 *
 * Runs in a browser canvas (tools/art/render.js drives it with Playwright).
 */
(function (g) {
    'use strict';
    let W = 1000, H = 611;

    // ---------- seeded randomness + noise ----------
    function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
    function hash(str) { let h = 2166136261; for (const c of str) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
    function makeNoise(R) {
        const P = new Uint8Array(512), G = [];
        for (let i = 0; i < 256; i++) { P[i] = i; const a = R() * Math.PI * 2; G.push([Math.cos(a), Math.sin(a)]); }
        for (let i = 255; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [P[i], P[j]] = [P[j], P[i]]; }
        for (let i = 0; i < 256; i++) P[i + 256] = P[i];
        const fade = t => t * t * t * (t * (t * 6 - 15) + 10);
        return (x, y) => {
            const X = Math.floor(x) & 255, Y = Math.floor(y) & 255, xf = x - Math.floor(x), yf = y - Math.floor(y);
            const d = (h, dx, dy) => { const gg = G[P[h] & 255]; return gg[0] * dx + gg[1] * dy; };
            const u = fade(xf), v = fade(yf);
            const a = d(X + P[Y], xf, yf), b = d(X + 1 + P[Y], xf - 1, yf), c = d(X + P[Y + 1], xf, yf - 1), e = d(X + 1 + P[Y + 1], xf - 1, yf - 1);
            return (a + u * (b - a)) + v * ((c + u * (e - c)) - (a + u * (b - a)));
        };
    }

    // ---------- colour helpers ----------
    const hex = h => { h = h.replace('#', ''); return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)]; };
    const mix = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
    const rgba = (h, a) => { const [r, gg, b] = hex(h); return `rgba(${r},${gg},${b},${a})`; };
    const shade = (h, t) => t >= 0 ? mix(h, '#ffffff', t) : mix(h, '#000000', -t);

    const PALETTES = {
        heroic: { top: '#22344a', bot: '#0a0f15', accent: '#ffcf7a', fog: '#6a87a0', tint: '#ffd9a0' },
        arcane: { top: '#211c48', bot: '#07060f', accent: '#8fd3ff', fog: '#5e55a8', tint: '#9fb8ff' },
        nature: { top: '#1c3a26', bot: '#070f09', accent: '#c8f58a', fog: '#55856a', tint: '#d6ffb0' },
        holy: { top: '#383220', bot: '#0d0b06', accent: '#fff0b0', fog: '#9a8a5a', tint: '#fff2c0' },
        dusk: { top: '#4a2c1a', bot: '#0f0805', accent: '#ffb070', fog: '#8a6448', tint: '#ffc890' },
        frost: { top: '#21343c', bot: '#070b0e', accent: '#c4f2ff', fog: '#7fa2b0', tint: '#d0f4ff' },
        blood: { top: '#44101a', bot: '#0d0304', accent: '#ff4a3a', fog: '#7a1f22', tint: '#ff8a7a' },
        fire: { top: '#4a1a08', bot: '#0c0402', accent: '#ffa040', fog: '#8a4018', tint: '#ffb070' },
        poison: { top: '#1f3214', bot: '#050a04', accent: '#a6ff4a', fog: '#3f6a2a', tint: '#c8ff8a' },
        void: { top: '#26123a', bot: '#06030a', accent: '#c070ff', fog: '#55307a', tint: '#d0a0ff' },
        mist: { top: '#2a3236', bot: '#08090a', accent: '#d8e6ea', fog: '#8d9ea4', tint: '#e0eef2' },
    };
    const MATERIALS = {
        steel: ['#f2f6fa', '#9aa8b6', '#2a323c'], gold: ['#fff2b8', '#d9a336', '#5a3608'], wood: ['#c99060', '#7a4a24', '#2e1a0a'],
        leather: ['#b98558', '#6e4222', '#26150a'], bone: ['#fbf3df', '#cdbd98', '#5e5038'], stone: ['#b3b6b8', '#6b6f73', '#25282b'],
        fur: ['#9a8c7c', '#4f463d', '#16120f'], greyfur: ['#c9cdd2', '#7c838c', '#22262b'], ooze: ['#d6ff8a', '#5aa62a', '#123a0a'],
        shadow: ['#4a4458', '#1c1824', '#050408'], flesh: ['#e0a080', '#8a5034', '#2a120a'], paper: ['#f8ebc8', '#c9a86a', '#5e4420'],
        cloth: ['#c84a3a', '#7a1f1a', '#2a0806'], blue: ['#9cc8ff', '#2f63b0', '#0a1a3a'], green: ['#b8f0a0', '#3c8a3a', '#0c2a0e'],
        purple: ['#e0b8ff', '#7a3fb8', '#220a3a'], red: ['#ff9a8a', '#c0282a', '#3a0606'], crystal: ['#e8fbff', '#58c8e8', '#0c3a52'],
        ember: ['#fff4c0', '#ff9a30', '#6a1a04'], dark: ['#5a5050', '#241e1e', '#060404'], iron: ['#b8bec4', '#5c646c', '#1a1e22'],
        glass: ['#f0fbff', '#9fc8d8', '#2c4a58'], potionR: ['#ff9a9a', '#d02a3a', '#4a0610'], potionG: ['#c8ffa8', '#3cc04a', '#0c3a10'],
        moon: ['#fffbe8', '#d8d0b0', '#6a6450'], feather: ['#c8955a', '#6e4220', '#1e1006'],
    };

    // ---------- the painter ----------
    function paint(canvas, spec) {
        W = spec.width || 1000; H = spec.height || 611;
        canvas.width = W; canvas.height = H;
        const ctx = canvas.getContext('2d');
        const R = rng(spec.seed || hash(spec.name || 'card'));
        const noise = makeNoise(R);
        const pal = Object.assign({}, PALETTES[spec.palette || 'heroic'], spec.pal || {});
        const light = spec.light || { x: 500 + (R() - .5) * 300, y: 170 + R() * 80 };
        const env = { ctx, R, noise, pal, light, spec };

        backdrop(env);
        brushField(env, 2600, 1);
        if (spec.setting && SETTINGS[spec.setting]) { ctx.save(); ctx.filter = 'blur(2.5px)'; SETTINGS[spec.setting](env); ctx.restore(); }
        fogBands(env, 0.38);
        lightGlow(env, light, 520, .55);
        if (spec.rays !== false) godRays(env, light);
        // ground plane shadow for the subject
        const sub = spec.subject || [];
        const box = Object.assign({ cx: 500, cy: 300, s: 4.1 }, spec.box || {});
        if (sub.length) groundShadow(env, box);
        sub.forEach(el => drawElement(env, el, box));
        (spec.fx || []).forEach(f => FX[f.type] && FX[f.type](env, f, box));
        fogBands(env, 0.14, true);
        brushField(env, 5000, .55, .28);
        grade(env);
        return canvas;
    }

    function backdrop({ ctx, pal, light, R }) {
        const gr = ctx.createLinearGradient(0, 0, 0, H);
        gr.addColorStop(0, mix(pal.top, pal.bot, .25)); gr.addColorStop(.55, mix(pal.top, pal.bot, .78)); gr.addColorStop(1, pal.bot);
        ctx.fillStyle = gr; ctx.fillRect(0, 0, W, H);
        // big soft light pool
        const rg = ctx.createRadialGradient(light.x, light.y, 10, light.x, light.y, 700);
        rg.addColorStop(0, rgba(pal.accent, .3)); rg.addColorStop(.3, rgba(mix(pal.accent, pal.fog, .5), .1)); rg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
    }

    // painterly texture: strokes following a noise flow field, coloured from the scene
    function brushField({ ctx, R, noise, pal, light }, n, strength, lenK) {
        lenK = lenK || 1;
        const img = ctx.getImageData(0, 0, W, H).data;
        ctx.save(); ctx.lineCap = 'round';
        for (let i = 0; i < n; i++) {
            const x = R() * W, y = R() * H;
            const idx = ((Math.floor(y) * W + Math.floor(x)) * 4);
            let col = '#' + [img[idx], img[idx + 1], img[idx + 2]].map(v => v.toString(16).padStart(2, '0')).join('');
            const dl = Math.hypot(x - light.x, y - light.y);
            col = shade(col, (R() - .45) * .28);
            if (dl < 300 && R() < .35) col = mix(col, pal.accent, .25 * (1 - dl / 300));
            const ang = noise(x / 260, y / 260) * Math.PI * 2.2 + .4;
            const len = (18 + R() * 70) * lenK, w = (2 + R() * 9) * Math.sqrt(lenK);
            ctx.strokeStyle = rgba(col, (.06 + R() * .12) * strength); ctx.lineWidth = w;
            ctx.beginPath(); ctx.moveTo(x, y);
            ctx.quadraticCurveTo(x + Math.cos(ang) * len * .5 + (R() - .5) * 10, y + Math.sin(ang) * len * .5 + (R() - .5) * 10, x + Math.cos(ang) * len, y + Math.sin(ang) * len);
            ctx.stroke();
        }
        ctx.restore();
    }

    function fogBands({ ctx, R, noise, pal }, amount, front) {
        ctx.save();
        const bands = front ? 2 : 4;
        for (let b = 0; b < bands; b++) {
            const y0 = front ? H * (.78 + b * .1) : H * (.42 + b * .13);
            for (let i = 0; i < 70; i++) {
                const x = R() * W, y = y0 + (R() - .5) * 70 + noise(x / 200, b) * 40;
                const r = 60 + R() * 140;
                const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
                rg.addColorStop(0, rgba(pal.fog, (.05 + R() * .05) * amount)); rg.addColorStop(1, 'rgba(0,0,0,0)');
                ctx.fillStyle = rg; ctx.beginPath(); ctx.ellipse(x, y, r * 1.8, r * .55, 0, 0, Math.PI * 2); ctx.fill();
            }
        }
        ctx.restore();
    }
    function lightGlow({ ctx, pal }, p, r, a) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        const rg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
        rg.addColorStop(0, rgba(pal.accent, a * .55)); rg.addColorStop(.25, rgba(pal.accent, a * .18)); rg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H); ctx.restore();
    }
    function godRays({ ctx, R, pal }, p) {
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 9; i++) {
            const a = Math.PI * (.25 + R() * .5), w = .03 + R() * .06, len = 900;
            const gr = ctx.createLinearGradient(p.x, p.y, p.x + Math.cos(a) * len, p.y + Math.sin(a) * len);
            gr.addColorStop(0, rgba(pal.accent, .09)); gr.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(p.x, p.y);
            ctx.lineTo(p.x + Math.cos(a - w) * len, p.y + Math.sin(a - w) * len); ctx.lineTo(p.x + Math.cos(a + w) * len, p.y + Math.sin(a + w) * len); ctx.fill();
        }
        ctx.restore();
    }
    function groundShadow({ ctx }, box) {
        ctx.save();
        const y = box.cy + 50 * box.s * .92;
        const rg = ctx.createRadialGradient(box.cx, y, 0, box.cx, y, 46 * box.s);
        rg.addColorStop(0, 'rgba(0,0,0,.55)'); rg.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = rg; ctx.beginPath(); ctx.ellipse(box.cx, y, 46 * box.s, 9 * box.s, 0, 0, Math.PI * 2); ctx.fill();
        ctx.restore();
    }

    // ---------- settings (silhouetted environments) ----------
    function layerColor(pal, depth) { return mix(mix(pal.top, pal.fog, .3), pal.bot, Math.min(1, depth * 1.12)); }
    const SETTINGS = {
        city({ ctx, R, pal }) {
            for (let layer = 0; layer < 3; layer++) {
                const base = H * (.5 + layer * .1), col = layerColor(pal, .35 + layer * .28);
                ctx.fillStyle = col; let x = -20;
                while (x < W + 20) {
                    const w = 50 + R() * 90, h = 60 + R() * (170 - layer * 30);
                    ctx.beginPath(); ctx.moveTo(x, H); ctx.lineTo(x, base - h);
                    if (R() < .55) { ctx.lineTo(x + w / 2, base - h - 30 - R() * 60); }   // gable / spire
                    ctx.lineTo(x + w, base - h); ctx.lineTo(x + w, H); ctx.fill();
                    if (R() < .3) { ctx.fillRect(x + w * .4, base - h - 90 - R() * 60, 6, 90); }   // chimney / spire
                    if (layer < 2) for (let k = 0; k < 5; k++) if (R() < .4) {   // lit windows
                        ctx.fillStyle = rgba(pal.accent, .25 + R() * .35);
                        ctx.fillRect(x + 8 + R() * (w - 18), base - h + 14 + R() * (h - 30), 5, 8); ctx.fillStyle = col;
                    }
                    x += w + R() * 8;
                }
            }
        },
        dungeon({ ctx, R, pal }) {
            const col = layerColor(pal, .55), col2 = layerColor(pal, .85);
            // far arches
            for (let i = 0; i < 5; i++) {
                const x = i * 230 - 40 + R() * 30, w = 180, top = H * .22;
                ctx.fillStyle = col; ctx.fillRect(x, top, 34, H); ctx.fillRect(x + w, top, 34, H);
                ctx.beginPath(); ctx.moveTo(x, top + 60); ctx.quadraticCurveTo(x + w / 2 + 17, top - 90, x + w + 34, top + 60); ctx.lineTo(x + w + 34, top + 20);
                ctx.quadraticCurveTo(x + w / 2 + 17, top - 130, x, top + 20); ctx.fill();
            }
            // near pillars at the edges with brick hints
            [[-30, 140], [W - 110, 140]].forEach(([x, w]) => {
                ctx.fillStyle = col2; ctx.fillRect(x, 0, w, H);
                ctx.strokeStyle = rgba('#000000', .35); ctx.lineWidth = 2;
                for (let y = 10; y < H; y += 38) { ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + w, y); ctx.stroke(); }
            });
            // floor
            const fl = ctx.createLinearGradient(0, H * .72, 0, H); fl.addColorStop(0, rgba(col2, 0)); fl.addColorStop(1, col2);
            ctx.fillStyle = fl; ctx.fillRect(0, H * .72, W, H);
        },
        forest({ ctx, R, pal }) {
            for (let layer = 0; layer < 3; layer++) {
                const col = layerColor(pal, .35 + layer * .3);
                for (let i = 0; i < 9 - layer * 2; i++) {
                    const x = R() * W, w = 14 + layer * 16 + R() * 14;
                    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x - w / 2, H); ctx.lineTo(x - w * .3, -10); ctx.lineTo(x + w * .3, -10); ctx.lineTo(x + w / 2, H); ctx.fill();
                    ctx.strokeStyle = col; ctx.lineWidth = 4 + layer * 2;
                    for (let k = 0; k < 3; k++) { const y = 60 + R() * H * .5, d = R() < .5 ? -1 : 1; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + d * 60, y - 30, x + d * (90 + R() * 60), y - 70 - R() * 40); ctx.stroke(); }
                }
                // foliage canopy blobs
                for (let i = 0; i < 18; i++) { ctx.fillStyle = rgba(col, .8); ctx.beginPath(); ctx.ellipse(R() * W, R() * H * .25, 60 + R() * 90, 30 + R() * 40, 0, 0, Math.PI * 2); ctx.fill(); }
            }
            const fl = ctx.createLinearGradient(0, H * .75, 0, H); fl.addColorStop(0, 'rgba(0,0,0,0)'); fl.addColorStop(1, layerColor(pal, .9));
            ctx.fillStyle = fl; ctx.fillRect(0, H * .75, W, H);
        },
        sky({ ctx, R, pal }) {
            for (let i = 0; i < 26; i++) {
                const x = R() * W, y = R() * H * .5, r = 60 + R() * 120;
                const rg = ctx.createRadialGradient(x, y - r * .3, 0, x, y, r);
                rg.addColorStop(0, rgba(mix(pal.fog, pal.accent, .25), .32)); rg.addColorStop(1, 'rgba(0,0,0,0)');
                ctx.fillStyle = rg; ctx.beginPath(); ctx.ellipse(x, y, r * 1.6, r * .6, 0, 0, Math.PI * 2); ctx.fill();
            }
            // distant ridge
            ctx.fillStyle = layerColor(pal, .75); ctx.beginPath(); ctx.moveTo(0, H);
            for (let x = 0; x <= W; x += 40) ctx.lineTo(x, H * .78 - Math.abs(Math.sin(x / 150 + R())) * 50 - R() * 20);
            ctx.lineTo(W, H); ctx.fill();
        },
        ruins({ ctx, R, pal }) {
            const col = layerColor(pal, .5), col2 = layerColor(pal, .82);
            for (let i = 0; i < 7; i++) {
                const x = R() * W, w = 26 + R() * 30, h = 80 + R() * 220, base = H * .8;
                ctx.fillStyle = R() < .5 ? col : col2;
                ctx.beginPath(); ctx.moveTo(x, base); ctx.lineTo(x, base - h); ctx.lineTo(x + w * .4, base - h - 18 * R()); ctx.lineTo(x + w * .7, base - h + 14); ctx.lineTo(x + w, base - h + 4); ctx.lineTo(x + w, base); ctx.fill();
            }
            ctx.fillStyle = col2; ctx.beginPath(); ctx.moveTo(0, H);
            for (let x = 0; x <= W; x += 30) ctx.lineTo(x, H * .8 + R() * 18); ctx.lineTo(W, H); ctx.fill();
        },
        void({ ctx, R, pal, noise }) {
            ctx.save(); ctx.globalCompositeOperation = 'lighter';
            for (let i = 0; i < 6; i++) {
                ctx.strokeStyle = rgba(pal.accent, .05 + R() * .06); ctx.lineWidth = 20 + R() * 40;
                ctx.beginPath(); const cx = W / 2, cy = H / 2, r = 200 + i * 60;
                ctx.arc(cx, cy, r, R() * 6, R() * 6 + 2 + R() * 2); ctx.stroke();
            }
            ctx.restore();
        },
    };

    // ---------- the subject: painted shapes ----------
    // An element: { shape: name (from SHAPES) or path:'svg d', mat: material, x,y (box units, default 0),
    //   s (scale), rot (deg), flip, alpha, glow:color, rim:color, blur }
    function drawElement(env, el, box) {
        const { ctx, R, pal } = env;
        const def = el.path ? { d: el.path } : SHAPES[el.shape];
        if (!def) return;
        const parts = def.parts || [{ d: def.d, mat: def.mat }];
        ctx.save();
        ctx.translate(box.cx + (el.x || 0) * box.s, box.cy + (el.y || 0) * box.s);
        ctx.rotate((el.rot || 0) * Math.PI / 180);
        const sc = box.s * (el.s || 1);
        ctx.scale(sc * (el.flip ? -1 : 1), sc);
        ctx.translate(-50, -50);
        ctx.globalAlpha = el.alpha == null ? 1 : el.alpha;
        parts.forEach(part => {
            const p = new Path2D();
            p.addPath(new Path2D(part.d), part.rot ? new DOMMatrix().translate(50, 50).rotate(part.rot).translate(-50, -50) : new DOMMatrix());
            ctx.save(); if (part.alpha != null) ctx.globalAlpha *= part.alpha;
            const mat = MATERIALS[part.mat || el.mat || def.mat || 'steel'] || MATERIALS.steel;
            const glow = part.glow || el.glow;
            // outer glow / backlight
            ctx.save();
            ctx.shadowColor = glow || rgba('#000000', .7); ctx.shadowBlur = (glow ? 60 : 30) * (box.s / 4);
            ctx.fillStyle = mat[2]; ctx.fill(p, part.rule || 'nonzero');
            ctx.restore();
            if (part.flat) { ctx.fillStyle = part.flat; ctx.fill(p, part.rule || 'nonzero'); ctx.restore(); return; }
            // inside: light-side gradient
            ctx.save(); ctx.clip(p, part.rule || 'nonzero');
            const lx = (env.light.x - box.cx) / sc + 50, ly = (env.light.y - box.cy) / sc + 50;
            const ang = Math.atan2(ly - 50, lx - 50);
            const gx = Math.cos(ang) * 60, gy = Math.sin(ang) * 60;
            const gr = ctx.createLinearGradient(50 + gx, 50 + gy, 50 - gx, 50 - gy);
            gr.addColorStop(0, mat[0]); gr.addColorStop(.45, mat[1]); gr.addColorStop(1, mat[2]);
            ctx.fillStyle = gr; ctx.fillRect(-50, -50, 200, 200);
            // brush texture inside the shape
            ctx.lineCap = 'round';
            for (let i = 0; i < (part.strokes || 160); i++) {
                const x = R() * 100, y = R() * 100, a = (part.grain != null ? part.grain : (el.grain != null ? el.grain : R() * 3.2)) + (R() - .5) * .6;
                const t = R();
                ctx.strokeStyle = rgba(t < .33 ? mat[0] : t < .66 ? mat[1] : mat[2], .1 + R() * .14);
                ctx.lineWidth = .6 + R() * 2.4; const l = 3 + R() * 10;
                ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); ctx.stroke();
            }
            // form: core shadow on the far side, rim light on the lit side
            const k = 3.2 * (part.rimW || el.rimW || 1);
            const dx = Math.cos(ang) * k, dy = Math.sin(ang) * k;
            const band = (sx, sy) => { const q = new Path2D(); q.addPath(p); q.addPath(p, new DOMMatrix().translate(sx, sy)); return q; };
            ctx.filter = `blur(${Math.max(1, sc * .9)}px)`;
            ctx.fillStyle = 'rgba(0,0,0,.42)'; ctx.fill(band(dx * 2.2, dy * 2.2), 'evenodd');
            ctx.globalCompositeOperation = 'lighter';
            ctx.fillStyle = rgba(el.rim || pal.accent, part.rimA || el.rimA || .5); ctx.fill(band(-dx, -dy), 'evenodd');
            ctx.filter = 'none';
            ctx.restore();
            // soft ink edge
            ctx.save(); ctx.strokeStyle = rgba('#000000', .45); ctx.lineWidth = .7; ctx.stroke(p); ctx.restore();
            if (part.shine) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 1; ctx.filter = 'blur(1px)'; ctx.stroke(new Path2D(part.shine)); ctx.restore(); }
            ctx.restore();
        });
        ctx.restore();
    }

    // ---------- effects ----------
    const FX = {
        // embers / sparks / motes drifting
        particles({ ctx, R, pal }, f, box) {
            ctx.save(); ctx.globalCompositeOperation = 'lighter';
            const n = f.n || 120, col = f.color || pal.accent;
            for (let i = 0; i < n; i++) {
                const a = R() * Math.PI * 2, d = (f.spread || 260) * Math.sqrt(R());
                const x = box.cx + Math.cos(a) * d * 1.4 + (f.dx || 0), y = box.cy + Math.sin(a) * d * .8 + (f.dy || 0);
                const r = (f.size || 2.2) * (.4 + R());
                ctx.shadowColor = col; ctx.shadowBlur = 10; ctx.fillStyle = rgba(mix(col, '#ffffff', .4), .5 + R() * .5);
                ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
                if (f.streak) { ctx.strokeStyle = rgba(col, .35); ctx.lineWidth = r; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - f.streak[0] * (6 + R() * 18), y - f.streak[1] * (6 + R() * 18)); ctx.stroke(); }
            }
            ctx.restore();
        },
        // glowing magic arcs swirling around the subject
        swirl({ ctx, R, pal }, f, box) {
            ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
            const col = f.color || pal.accent;
            for (let i = 0; i < (f.n || 7); i++) {
                const r = (f.r || 150) * (.6 + R() * .7), a0 = R() * Math.PI * 2, span = 1.2 + R() * 2;
                ctx.strokeStyle = rgba(col, .25 + R() * .3); ctx.lineWidth = 1.5 + R() * 4; ctx.shadowColor = col; ctx.shadowBlur = 18;
                ctx.beginPath(); ctx.ellipse(box.cx + (f.dx || 0), box.cy + (f.dy || 0), r * 1.25, r * .55, (f.tilt || -.25), a0, a0 + span); ctx.stroke();
            }
            ctx.restore();
        },
        // radial shockwave rings (impacts)
        shock({ ctx, R, pal }, f, box) {
            ctx.save(); ctx.globalCompositeOperation = 'lighter';
            const x = box.cx + (f.dx || 0), y = box.cy + (f.dy || 0), col = f.color || pal.accent;
            for (let i = 0; i < 4; i++) {
                ctx.strokeStyle = rgba(col, .4 - i * .08); ctx.lineWidth = 10 - i * 2; ctx.shadowColor = col; ctx.shadowBlur = 20;
                ctx.beginPath(); ctx.ellipse(x, y, 60 + i * 55, (60 + i * 55) * (f.flat || .45), 0, 0, Math.PI * 2); ctx.stroke();
            }
            for (let i = 0; i < 22; i++) {   // debris streaks
                const a = R() * Math.PI * 2, r0 = 50 + R() * 40, r1 = r0 + 60 + R() * 140;
                ctx.strokeStyle = rgba(col, .3 + R() * .3); ctx.lineWidth = 1 + R() * 3;
                ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0 * .6); ctx.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1 * .6); ctx.stroke();
            }
            ctx.restore();
        },
        // slash arcs (weapon swings, claws)
        slash({ ctx, R, pal }, f, box) {
            ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
            const col = f.color || pal.accent, n = f.n || 1;
            for (let i = 0; i < n; i++) {
                const ox = (f.dx || 0) + (i - (n - 1) / 2) * (f.gap || 46), oy = (f.dy || 0);
                for (let k = 0; k < 6; k++) {
                    ctx.strokeStyle = rgba(k === 0 ? '#ffffff' : col, k === 0 ? .9 : .35 - k * .05); ctx.lineWidth = (f.w || 14) - k * 2; ctx.shadowColor = col; ctx.shadowBlur = 24;
                    ctx.beginPath();
                    ctx.moveTo(box.cx + ox - 150, box.cy + oy - 170);
                    ctx.quadraticCurveTo(box.cx + ox + (f.bend || 90), box.cy + oy - 20, box.cx + ox - 40, box.cy + oy + 200);
                    ctx.stroke();
                }
            }
            ctx.restore();
        },
        // creeping smoke / mist
        smoke({ ctx, R, pal }, f, box) {
            ctx.save();
            const col = f.color || pal.fog;
            for (let i = 0; i < (f.n || 90); i++) {
                const x = box.cx + (R() - .5) * (f.w || 800) + (f.dx || 0), y = box.cy + (f.dy || 120) + (R() - .5) * (f.h || 160);
                const r = 40 + R() * 110;
                const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
                rg.addColorStop(0, rgba(col, (f.a || .14) * (.5 + R()))); rg.addColorStop(1, 'rgba(0,0,0,0)');
                ctx.fillStyle = rg; ctx.beginPath(); ctx.ellipse(x, y, r * 1.5, r * .8, R(), 0, Math.PI * 2); ctx.fill();
            }
            ctx.restore();
        },
        // flames licking up from the ground
        flames({ ctx: main, R, pal }, f, box) {
            const off = document.createElement('canvas'); off.width = W; off.height = H;
            const ctx = off.getContext('2d');
            ctx.globalCompositeOperation = 'lighter'; ctx.filter = 'blur(2px)';
            const n = f.n || 60, span = f.w || 700, by = box.cy + (f.dy || 180);
            for (let i = 0; i < n; i++) {
                const u = R() - .5, x = box.cx + u * span + (f.dx || 0);
                const edge = 1 - Math.abs(u) * 1.6;                       // taller in the middle, dying out at the sides
                const base = by + R() * 40, h = (30 + R() * (f.h || 160)) * Math.max(.25, edge), w = 18 + R() * 40;
                const lean = (R() - .5) * w * 1.4;
                const gr = ctx.createLinearGradient(x, base, x + lean, base - h);
                gr.addColorStop(0, 'rgba(255,120,30,.12)'); gr.addColorStop(.3, 'rgba(255,200,120,.22)'); gr.addColorStop(.6, 'rgba(255,110,30,.2)'); gr.addColorStop(1, 'rgba(140,20,0,0)');
                ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(x - w / 2, base + 30);
                ctx.bezierCurveTo(x - w * .7, base - h * .4, x + lean - w * .3, base - h * .7, x + lean, base - h);
                ctx.bezierCurveTo(x + lean + w * .1, base - h * .6, x + w * .7, base - h * .35, x + w / 2, base + 30); ctx.fill();
            }
            ctx.filter = 'none';
            const gy = by + 20;
            ctx.save(); ctx.translate(box.cx, gy); ctx.scale(span * .55 / 90, 1);
            const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 90);
            glow.addColorStop(0, 'rgba(255,90,20,.28)'); glow.addColorStop(1, 'rgba(255,90,20,0)');
            ctx.fillStyle = glow; ctx.fillRect(-90, -90, 180, 180); ctx.restore();
            // fade the flame bases into the ground so there is no hard edge
            ctx.globalCompositeOperation = 'destination-in';
            const m = ctx.createLinearGradient(0, by - 10, 0, by + 70);
            m.addColorStop(0, 'rgba(0,0,0,1)'); m.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = m; ctx.fillRect(0, 0, W, H);
            main.save(); main.globalCompositeOperation = 'lighter'; main.drawImage(off, 0, 0); main.restore();
        },
        // ground cracks glowing
        cracks({ ctx, R, pal }, f, box) {
            ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
            const col = f.color || pal.accent;
            const cx = box.cx + (f.dx || 0), cy = box.cy + (f.dy || 170);
            for (let i = 0; i < (f.n || 9); i++) {
                let x = cx, y = cy, a = R() * Math.PI * 2;
                ctx.strokeStyle = rgba(col, .7); ctx.shadowColor = col; ctx.shadowBlur = 16; ctx.lineWidth = 5;
                ctx.beginPath(); ctx.moveTo(x, y);
                for (let k = 0; k < 7; k++) { a += (R() - .5) * 1.1; x += Math.cos(a) * (30 + R() * 30); y += Math.sin(a) * (10 + R() * 14); ctx.lineTo(x, y); ctx.lineWidth = 5 - k * .6; }
                ctx.stroke();
            }
            ctx.restore();
        },
        // lightning bolt
        bolt({ ctx, R, pal }, f, box) {
            ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineJoin = 'round';
            const col = f.color || pal.accent;
            for (let b = 0; b < (f.n || 2); b++) {
                let x = box.cx + (f.dx || 0) + (R() - .5) * 200, y = 0;
                ctx.beginPath(); ctx.moveTo(x, y);
                while (y < box.cy + (f.dy || 0)) { x += (R() - .5) * 60; y += 25 + R() * 30; ctx.lineTo(x, y); }
                ctx.strokeStyle = rgba('#ffffff', .9); ctx.lineWidth = 3; ctx.shadowColor = col; ctx.shadowBlur = 30; ctx.stroke();
                ctx.strokeStyle = rgba(col, .4); ctx.lineWidth = 9; ctx.stroke();
            }
            ctx.restore();
        },
        // a ring of runes / summoning circle on the floor
        runes({ ctx, R, pal }, f, box) {
            ctx.save(); ctx.globalCompositeOperation = 'lighter';
            const col = f.color || pal.accent, cx = box.cx + (f.dx || 0), cy = box.cy + (f.dy || 150), rx = f.r || 300, ry = rx * .3;
            ctx.strokeStyle = rgba(col, .75); ctx.shadowColor = col; ctx.shadowBlur = 24; ctx.lineWidth = 4;
            [1, .8, .55].forEach(k => { ctx.beginPath(); ctx.ellipse(cx, cy, rx * k, ry * k, 0, 0, Math.PI * 2); ctx.stroke(); });
            ctx.lineWidth = 3;
            for (let i = 0; i < 24; i++) {   // rune glyph ticks between the rings
                const a = i / 24 * Math.PI * 2, x = cx + Math.cos(a) * rx * .9, y = cy + Math.sin(a) * ry * .9;
                ctx.beginPath(); ctx.moveTo(x - 6, y - 5); ctx.lineTo(x + (R() - .5) * 10, y + 5); ctx.lineTo(x + 6, y - 3); ctx.stroke();
            }
            for (let i = 0; i < 5; i++) {   // star lines inside
                const a0 = i / 5 * Math.PI * 2 - Math.PI / 2, a1 = ((i + 2) % 5) / 5 * Math.PI * 2 - Math.PI / 2;
                ctx.beginPath(); ctx.moveTo(cx + Math.cos(a0) * rx * .55, cy + Math.sin(a0) * ry * .55); ctx.lineTo(cx + Math.cos(a1) * rx * .55, cy + Math.sin(a1) * ry * .55); ctx.stroke();
            }
            ctx.restore();
        },
        // glowing eyes in the dark
        eyes({ ctx, R, pal }, f, box) {
            ctx.save(); ctx.globalCompositeOperation = 'lighter';
            const col = f.color || pal.accent;
            for (let i = 0; i < (f.n || 8); i++) {
                const x = 80 + R() * (W - 160), y = 120 + R() * (H * .55), s = 4 + R() * 7;
                [-1, 1].forEach(d => {
                    ctx.shadowColor = col; ctx.shadowBlur = 18; ctx.fillStyle = rgba(mix(col, '#ffffff', .3), .9);
                    ctx.beginPath(); ctx.ellipse(x + d * s * 1.8, y, s, s * .45, d * .25, 0, Math.PI * 2); ctx.fill();
                });
            }
            ctx.restore();
        },
        // falling meteors
        meteors({ ctx, R, pal }, f, box) {
            ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
            for (let i = 0; i < (f.n || 5); i++) {
                const x = 120 + R() * (W - 240), y = 60 + R() * 330, r = 10 + R() * 22, len = 160 + R() * 220;
                const gr = ctx.createLinearGradient(x, y, x - len * .7, y - len * .7);
                gr.addColorStop(0, 'rgba(255,230,160,.9)'); gr.addColorStop(.3, 'rgba(255,120,30,.5)'); gr.addColorStop(1, 'rgba(120,20,0,0)');
                ctx.strokeStyle = gr; ctx.lineWidth = r * 1.6; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - len * .7, y - len * .7); ctx.stroke();
                ctx.shadowColor = '#ffb050'; ctx.shadowBlur = 40; ctx.fillStyle = '#fff2c8'; ctx.beginPath(); ctx.arc(x, y, r * .8, 0, Math.PI * 2); ctx.fill();
            }
            ctx.restore();
        },
        // bubbles rising (ooze)
        bubbles({ ctx, R, pal }, f, box) {
            ctx.save();
            const col = f.color || pal.accent;
            for (let i = 0; i < (f.n || 40); i++) {
                const x = box.cx + (R() - .5) * (f.w || 500), y = box.cy + (f.dy || 0) + (R() - .5) * (f.h || 260), r = 3 + R() * 14;
                ctx.strokeStyle = rgba(col, .55); ctx.lineWidth = 1.5; ctx.fillStyle = rgba(col, .12);
                ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
                ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.arc(x - r * .35, y - r * .35, r * .22, 0, Math.PI * 2); ctx.fill();
            }
            ctx.restore();
        },
        // radiating burst lines (flare, war cry)
        burst({ ctx, R, pal }, f, box) {
            ctx.save(); ctx.globalCompositeOperation = 'lighter';
            const col = f.color || pal.accent, x = box.cx + (f.dx || 0), y = box.cy + (f.dy || 0);
            for (let i = 0; i < (f.n || 40); i++) {
                const a = R() * Math.PI * 2, r0 = f.r0 || 60, r1 = r0 + 120 + R() * (f.len || 320);
                const gr = ctx.createLinearGradient(x + Math.cos(a) * r0, y + Math.sin(a) * r0, x + Math.cos(a) * r1, y + Math.sin(a) * r1);
                gr.addColorStop(0, rgba(col, .6)); gr.addColorStop(1, 'rgba(0,0,0,0)');
                ctx.strokeStyle = gr; ctx.lineWidth = 2 + R() * 6;
                ctx.beginPath(); ctx.moveTo(x + Math.cos(a) * r0, y + Math.sin(a) * r0); ctx.lineTo(x + Math.cos(a) * r1, y + Math.sin(a) * r1); ctx.stroke();
            }
            const rg = ctx.createRadialGradient(x, y, 0, x, y, (f.r0 || 60) * 2.2);
            rg.addColorStop(0, 'rgba(255,255,255,.85)'); rg.addColorStop(.4, rgba(col, .5)); rg.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(x, y, (f.r0 || 60) * 2.2, 0, Math.PI * 2); ctx.fill();
            ctx.restore();
        },
        // speed lines (motion)
        motion({ ctx, R, pal }, f, box) {
            ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
            const col = f.color || pal.accent, a = f.angle || 0;
            for (let i = 0; i < (f.n || 26); i++) {
                const x = box.cx + (f.dx || -120) + (R() - .5) * 300, y = box.cy + (R() - .5) * (f.h || 300), l = 60 + R() * 200;
                ctx.strokeStyle = rgba(col, .15 + R() * .3); ctx.lineWidth = 1 + R() * 4;
                ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - Math.cos(a) * l, y - Math.sin(a) * l); ctx.stroke();
            }
            ctx.restore();
        },
        // a glowing point light (lantern, gem, orb)
        light(env, f, box) { lightGlow(env, { x: box.cx + (f.dx || 0) * box.s, y: box.cy + (f.dy || 0) * box.s }, f.r || 260, f.a || .9); },
        // drips / blood drops
        drops({ ctx, R, pal }, f, box) {
            ctx.save();
            const col = f.color || '#a01018';
            for (let i = 0; i < (f.n || 14); i++) {
                const x = box.cx + (f.dx || 0) + (R() - .5) * (f.w || 500), y = box.cy + (f.dy || 0) + (R() - .5) * (f.h || 260), s = 4 + R() * 10;
                ctx.fillStyle = rgba(col, .85); ctx.shadowColor = 'rgba(0,0,0,.6)'; ctx.shadowBlur = 6;
                ctx.beginPath(); ctx.moveTo(x, y - s * 1.8); ctx.quadraticCurveTo(x + s, y - s * .2, x + s * .8, y + s * .4);
                ctx.arc(x, y + s * .4, s * .8, 0, Math.PI); ctx.quadraticCurveTo(x - s, y - s * .2, x, y - s * 1.8); ctx.fill();
            }
            ctx.restore();
        },
    };

    // ---------- grade: tint, vignette, grain ----------
    function grade({ ctx, R, pal }) {
        ctx.save();
        ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = rgba(pal.tint, .22); ctx.fillRect(0, 0, W, H);
        ctx.globalCompositeOperation = 'source-over';
        const vg = ctx.createRadialGradient(W / 2, H * .45, H * .22, W / 2, H * .5, Math.max(W, H) * .7);
        vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.82)');
        ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
        ctx.restore();
        const id = ctx.getImageData(0, 0, W, H), d = id.data;
        for (let i = 0; i < d.length; i += 4) { const n = (R() - .5) * 16; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
        ctx.putImageData(id, 0, 0);
    }

    // ---------- shape library (100x100 box, centred at 50,50) ----------
    const SHAPES = {};
    g.CardPainter = { paint, PALETTES, MATERIALS, SHAPES, W, H, hash };
})(typeof window !== 'undefined' ? window : globalThis);
