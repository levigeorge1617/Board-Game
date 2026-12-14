/*
 * Heroes vs Monster — card illustration kit.
 *
 * Clean, detailed vector illustrations built from SVG: crisp dark outlines,
 * cel shading (base gradient + shadow side + highlight), rim light from the
 * scene, layered flat-colour backgrounds with atmospheric depth, and clean
 * effects (fire, sparks, magic, smoke). Every card scene in scenes.js is
 * composed from these parts; render.js turns each into a 1000x611 JPEG.
 */
(function (root) {
    'use strict';
    const W = 1000, H = 611;
    const OL = '#1c1411';                       // ink outline
    let _id = 0; const uid = p => `${p}${++_id}`;

    // ---------- random ----------
    function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
    const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };

    // ---------- tiny svg helpers ----------
    const attrs = o => Object.entries(o || {}).filter(([, v]) => v != null && v !== false).map(([k, v]) => `${k.replace(/[A-Z]/g, m => '-' + m.toLowerCase())}="${v}"`).join(' ');
    const P = (d, a) => `<path d="${d}" ${attrs(a)}/>`;
    const C = (cx, cy, r, a) => `<circle cx="${cx}" cy="${cy}" r="${r}" ${attrs(a)}/>`;
    const E = (cx, cy, rx, ry, a) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" ${attrs(a)}/>`;
    const R = (x, y, w, h, a) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" ${attrs(a)}/>`;
    const G = (inner, a) => `<g ${attrs(a)}>${inner}</g>`;
    const T = (x = 0, y = 0, r = 0, s = 1, flip = false) => `translate(${x} ${y}) rotate(${r}) scale(${flip ? -s : s} ${s})`;
    const ink = (fill, extra) => Object.assign({ fill, class: 'o' }, extra || {});
    const shade = (d, o = .28) => P(d, { fill: '#000', opacity: o });
    const hi = (d, o = .35) => P(d, { fill: '#fff', opacity: o });
    const line = (d, color, w, o = 1) => P(d, { fill: 'none', stroke: color, strokeWidth: w, strokeLinecap: 'round', strokeLinejoin: 'round', opacity: o });

    // ---------- materials (gradient ids in <defs>) ----------
    const LIN = {
        steel: ['#f6f9fc', '#c3ccd6', '#8592a1', '#4b5662'], steelDark: ['#a7b1bd', '#6c7784', '#3f4852', '#262c33'],
        gold: ['#fff6c2', '#f5c95a', '#c88a22', '#7a4a0e'], bronze: ['#f2c58e', '#c27c3e', '#874b1c', '#4d2a0e'],
        wood: ['#d39a5f', '#a86b37', '#7a4720', '#4c2a10'], woodDark: ['#8a5a34', '#66401f', '#462a12', '#2b180a'],
        leather: ['#b77845', '#8c5529', '#653a19', '#3e220c'], bone: ['#fffcf2', '#efe4c8', '#cdbb92', '#988561'],
        stone: ['#c3c6c9', '#979ca1', '#6c7176', '#45494d'], iron: ['#8b96a1', '#5f6973', '#3e464f', '#22282e'],
        red: ['#ff8f7a', '#e0402f', '#a8201a', '#5e0c0a'], blue: ['#8cc2ff', '#3f7fd8', '#22509e', '#112a5a'],
        green: ['#c7f59a', '#6cc04a', '#3a8a2c', '#1b4a16'], purple: ['#e2b6ff', '#a35ee0', '#6a2aa8', '#371261'],
        paper: ['#fffaf0', '#f3e4c2', '#dcc391', '#b08d55'], fur: ['#a8917a', '#7a6552', '#523f30', '#2e2219'],
        darkfur: ['#6c5f58', '#4a3f3a', '#2e2624', '#171211'], feather: ['#d49a5a', '#a86a32', '#73441a', '#43260c'],
        skin: ['#f6caa0', '#e0a575', '#b97a4c', '#7a4a28'], imp: ['#a3656a', '#7a3d44', '#53232a', '#2c0f13'],
        ooze: ['#e2ff9e', '#9be04a', '#4f9e24', '#1f520c'], tentacle: ['#c79cff', '#8a55d6', '#5a2c9e', '#2c1259'],
        shell: ['#9aa08a', '#6e7560', '#4a503e', '#2a2e22'], cloak: ['#5a5470', '#3d384f', '#272335', '#14121c'],
        wax: ['#fff7e0', '#f2deb0', '#d6b877', '#9e7f45'], ghost: ['#ffffff', '#dfeaf0', '#a9bcc6', '#6d828e'], rope: ['#d9b77a', '#b08a4e', '#7e5f2e', '#4d3918'],
    };
    const RAD = {
        iron: ['#a3adb8', '#5d6670', '#2b3137', '#14181c'], glassR: ['#ffc2c2', '#ff4a5a', '#b3122a', '#4a0410'],
        glassG: ['#d8ffc2', '#5ee06a', '#1f9a34', '#06401a'], heart: ['#ffb3a8', '#ff4a4a', '#c0122a', '#5a0410'],
        ooze: ['#f0ffc0', '#a8f04a', '#4fa024', '#164a08'], orb: ['#ffffff', '#bff0ff', '#4cb8f0', '#123a6a'],
        ember: ['#ffffe0', '#ffd25a', '#ff7a1a', '#a02a04'], void: ['#f0d0ff', '#9a4ae0', '#3c1270', '#0e0420'],
        rock: ['#a1857a', '#6a4e44', '#3e2a24', '#1e120e'], sclera: ['#fffaf0', '#f0dcc8', '#c89a86', '#7a3a30'],
        iris: ['#fff2a0', '#ffb31a', '#d0460a', '#5a0a04'], moon: ['#ffffff', '#fff6d8', '#e8d8a8', '#b8a674'],
    };
    function defs() {
        let s = '';
        for (const [k, c] of Object.entries(LIN))
            s += `<linearGradient id="g-${k}" x1=".2" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="${c[0]}"/><stop offset=".35" stop-color="${c[1]}"/><stop offset=".75" stop-color="${c[2]}"/><stop offset="1" stop-color="${c[3]}"/></linearGradient>`;
        for (const [k, c] of Object.entries(RAD))
            s += `<radialGradient id="r-${k}" cx=".36" cy=".3" r=".75"><stop offset="0" stop-color="${c[0]}"/><stop offset=".3" stop-color="${c[1]}"/><stop offset=".72" stop-color="${c[2]}"/><stop offset="1" stop-color="${c[3]}"/></radialGradient>`;
        s += `<filter id="f-shadow" x="-30%" y="-30%" width="160%" height="170%"><feDropShadow dx="0" dy="10" stdDeviation="9" flood-color="#000" flood-opacity=".55"/></filter>
<filter id="f-glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<filter id="f-glow2" x="-80%" y="-80%" width="260%" height="260%"><feGaussianBlur stdDeviation="14" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
<filter id="f-blur3"><feGaussianBlur stdDeviation="3"/></filter>
<filter id="f-blur8" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="8"/></filter>
<filter id="f-blur20" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="20"/></filter>
<radialGradient id="r-vignette" cx=".5" cy=".46" r=".72"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".62"/></radialGradient>
<pattern id="p-brick" width="80" height="40" patternUnits="userSpaceOnUse"><rect width="80" height="40" fill="none"/><path d="M0 .5H80M0 20.5H80M20 .5V20.5M60 .5V20.5M0 20.5V40M40 20.5V40" stroke="#000" stroke-opacity=".35" stroke-width="2.4" fill="none"/><path d="M2 2.5H18M22 2.5H58M62 2.5H78M2 22.5H38M42 22.5H78" stroke="#fff" stroke-opacity=".08" stroke-width="2" fill="none"/></pattern>
<pattern id="p-cobble" width="60" height="30" patternUnits="userSpaceOnUse"><path d="M0 .5H60M0 15.5H60M15 .5V15.5M45 .5V15.5M0 15.5V30M30 15.5V30" stroke="#000" stroke-opacity=".38" stroke-width="2" fill="none"/></pattern>
<pattern id="p-planks" width="200" height="34" patternUnits="userSpaceOnUse"><path d="M0 .5H200M120 .5V34M30 17V34" stroke="#000" stroke-opacity=".35" stroke-width="2" fill="none"/><path d="M10 8Q60 5 110 9M140 24Q170 21 195 25" stroke="#000" stroke-opacity=".12" stroke-width="1.5" fill="none"/></pattern>`;
        return `<defs>${s}</defs>`;
    }
    const lin = k => `url(#g-${k})`, rad = k => `url(#r-${k})`;
    // a one-off linear gradient (returns [defs, url])
    function grad(stops, x1 = 0, y1 = 0, x2 = 0, y2 = 1, radial = false) {
        const id = uid('gr');
        const st = stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a == null ? 1 : a}"/>`).join('');
        const tag = radial ? `<radialGradient id="${id}" cx="${x1}" cy="${y1}" r="${x2}">${st}</radialGradient>` : `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${st}</linearGradient>`;
        return [`<defs>${tag}</defs>`, `url(#${id})`];
    }

    // ---------- palettes ----------
    const PAL = {
        night: { sky: ['#0b1424', '#1d3050', '#3a5478'], far: '#2a3c58', mid: '#1b2940', near: '#0f1828', ground: '#232a36', light: '#ffd27a', accent: '#a9d0ff', rim: '#bfe0ff' },
        dusk: { sky: ['#1e0f22', '#6a2a3a', '#e9884a'], far: '#7a3c46', mid: '#4a2030', near: '#250f18', ground: '#3a2228', light: '#ffcf80', accent: '#ffb35a', rim: '#ffcf8a' },
        forge: { sky: ['#1a0c06', '#3a1c10', '#6a3318'], far: '#4a2614', mid: '#33190c', near: '#1e0e06', ground: '#2e1a10', light: '#ffb04a', accent: '#ff9a3c', rim: '#ffc27a' },
        forest: { sky: ['#07161a', '#123a3a', '#2f6a5c'], far: '#1d4a44', mid: '#123631', near: '#08201c', ground: '#16302a', light: '#fff2c0', accent: '#d8ff9a', rim: '#d8ffcf' },
        holy: { sky: ['#1a1a34', '#5a4a6a', '#f2d08a'], far: '#6a5a6e', mid: '#433a52', near: '#221d2e', ground: '#3a3240', light: '#fff2c0', accent: '#fff0b0', rim: '#fff3c4' },
        arcane: { sky: ['#0b0820', '#22195a', '#4a3a9a'], far: '#2e2468', mid: '#1e1848', near: '#110d2a', ground: '#1e1a3a', light: '#9fe8ff', accent: '#8fd8ff', rim: '#b8ecff' },
        blood: { sky: ['#120406', '#3a0a10', '#7a1a1a'], far: '#4a1418', mid: '#300c10', near: '#1a0608', ground: '#2a0e10', light: '#ff8a6a', accent: '#ff4a3a', rim: '#ff9a80' },
        poison: { sky: ['#050d06', '#122a10', '#2a5a1e'], far: '#1e4018', mid: '#142c10', near: '#0a1808', ground: '#16260f', light: '#d8ff7a', accent: '#b5ff4a', rim: '#d0ff9a' },
        void: { sky: ['#07040e', '#1e0e3a', '#4a1a78'], far: '#2c1450', mid: '#1c0c36', near: '#0e061c', ground: '#1a0e2c', light: '#e2b0ff', accent: '#c87bff', rim: '#e0b8ff' },
        mist: { sky: ['#11171a', '#33424a', '#7a8c92'], far: '#4a5a60', mid: '#323e44', near: '#1a2226', ground: '#2a3236', light: '#f0f6f8', accent: '#e6f0f2', rim: '#f0f8ff' },
        fire: { sky: ['#120604', '#4a1808', '#b0400c'], far: '#5a200c', mid: '#3a1408', near: '#1c0904', ground: '#2e1208', light: '#ffd070', accent: '#ffa040', rim: '#ffc070' },
        dawn: { sky: ['#1a2a4a', '#5a7ab0', '#f6d6a0'], far: '#5a6a8e', mid: '#3e4a6a', near: '#1f2840', ground: '#3a4458', light: '#fff4d0', accent: '#ffe6a0', rim: '#fff0c8' },
    };

    // ---------- backgrounds ----------
    function sky(pal, glow) {
        const [d, u] = grad([[0, pal.sky[0]], [.55, pal.sky[1]], [1, pal.sky[2]]]);
        let s = d + R(0, 0, W, H, { fill: u });
        if (glow) {
            const [d2, u2] = grad([[0, pal.light, .55], [.4, pal.accent, .18], [1, pal.accent, 0]], .5, .5, .5, 0, true);
            s += d2 + E(glow.x, glow.y, glow.r || 420, (glow.r || 420) * .75, { fill: u2 });
        }
        return s;
    }
    function stars(r, n, color = '#fff') { let s = ''; for (let i = 0; i < n; i++) s += C((r() * W).toFixed(1), (r() * H * .55).toFixed(1), (r() * 1.6 + .4).toFixed(2), { fill: color, opacity: (.3 + r() * .6).toFixed(2) }); return s; }
    function moon(x, y, r, pal) {
        return G(C(x, y, r * 2.4, { fill: pal.light, opacity: .12, filter: 'url(#f-blur20)' }) + C(x, y, r, { fill: rad('moon') }) +
            C(x - r * .3, y + r * .2, r * .18, { fill: '#c8b88a', opacity: .5 }) + C(x + r * .25, y - r * .3, r * .12, { fill: '#c8b88a', opacity: .45 }) + C(x + r * .35, y + r * .35, r * .1, { fill: '#c8b88a', opacity: .4 }));
    }
    function cloudShape(x, y, w, h, fill, r) {
        let s = ''; const n = 5;
        for (let i = 0; i < n; i++) { const cx = x - w / 2 + (i + .5) * w / n, rr = h * (.45 + r() * .45) * (1 - Math.abs(i - (n - 1) / 2) / n); s += C(cx.toFixed(1), (y - rr * .4).toFixed(1), rr.toFixed(1), { fill }); }
        return s + R(x - w / 2, y - h * .3, w, h * .3, { fill, rx: h * .15 });
    }
    function clouds(r, pal, n = 5, yMax = .45) {
        let s = '';
        for (let i = 0; i < n; i++) { const x = r() * W, y = 60 + r() * H * yMax, w = 160 + r() * 220, h = 40 + r() * 50; s += G(cloudShape(x, y, w, h, pal.far, r), { opacity: (.35 + r() * .35).toFixed(2) }); }
        return s;
    }
    function skyline(r, color, base, minH, maxH, opts = {}) {
        let s = '', x = -30;
        while (x < W + 30) {
            const w = 50 + r() * 80, h = minH + r() * (maxH - minH), top = base - h;
            let d = `M${x} ${H} L${x} ${top}`;
            const roof = r();
            if (roof < .45) d += ` L${x + w / 2} ${top - 24 - r() * 36} L${x + w} ${top}`;          // gable
            else if (roof < .6) d += ` L${x + w * .2} ${top} L${x + w * .2} ${top - 18} L${x + w * .8} ${top - 18} L${x + w * .8} ${top}`;
            d += ` L${x + w} ${top} L${x + w} ${H} Z`;
            s += P(d, { fill: color });
            if (r() < .25) s += R(x + w * .7, top - 50, 10, 46, { fill: color });                  // chimney
            if (opts.tower && r() < .12) { const tx = x + w / 2; s += P(`M${tx - 16} ${top} L${tx - 16} ${top - 110} L${tx} ${top - 170} L${tx + 16} ${top - 110} L${tx + 16} ${top} Z`, { fill: color }); }
            if (opts.windows) for (let k = 0; k < Math.floor(w * h / 2600); k++) if (r() < .45) {
                const wx = x + 8 + r() * (w - 22), wy = top + 14 + r() * (h - 34);
                s += R(wx.toFixed(1), wy.toFixed(1), 8, 12, { fill: opts.windows, opacity: (.55 + r() * .45).toFixed(2), rx: 1.5 });
            }
            x += w + r() * 6;
        }
        return s;
    }
    function trees(r, color, base, minH, maxH, n) {
        let s = '';
        for (let i = 0; i < n; i++) {
            const x = (i + r() * .8) * W / n - 20, h = minH + r() * (maxH - minH), w = h * .42;
            s += R(x - 4, base - h * .2, 8, h * .2 + 30, { fill: color });
            for (let t = 0; t < 4; t++) { const ty = base - h * (.2 + t * .2), tw = w * (1 - t * .2); s += P(`M${x - tw / 2} ${ty} L${x} ${ty - h * .34} L${x + tw / 2} ${ty} Z`, { fill: color }); }
        }
        return s;
    }
    function ridge(r, color, base, amp, step = 60) {
        let d = `M0 ${H} L0 ${base}`;
        for (let x = 0; x <= W + step; x += step) d += ` L${x} ${(base - r() * amp).toFixed(1)}`;
        return P(d + ` L${W} ${H} Z`, { fill: color });
    }
    function godrays(x, y, color, n = 7, r) {
        let s = '';
        for (let i = 0; i < n; i++) {
            const a = Math.PI * (.3 + (i + r()) / n * .4), w = .025 + r() * .035, L = 900;
            const [d, u] = grad([[0, color, .22], [1, color, 0]], 0, 0, Math.cos(a), Math.sin(a));
            s += d + P(`M${x} ${y} L${x + Math.cos(a - w) * L} ${y + Math.sin(a - w) * L} L${x + Math.cos(a + w) * L} ${y + Math.sin(a + w) * L} Z`, { fill: u });
        }
        return s;
    }
    function floorPlane(y, color, pattern) {
        const [d, u] = grad([[0, color], [1, '#000', 1]], 0, 0, 0, 1);
        return d + P(`M0 ${y} L${W} ${y} L${W} ${H} L0 ${H} Z`, { fill: color }) +
            (pattern ? P(`M0 ${y} L${W} ${y} L${W} ${H} L0 ${H} Z`, { fill: `url(#${pattern})`, opacity: .9 }) : '') +
            P(`M0 ${y} L${W} ${y} L${W} ${H} L0 ${H} Z`, { fill: u, opacity: .45 }) + line(`M0 ${y} L${W} ${y}`, '#000', 3, .35);
    }
    function wallTorch(x, y) {
        return G(R(x - 6, y, 12, 46, { fill: lin('iron'), class: 'o' }) + P(`M${x - 16} ${y} L${x + 16} ${y} L${x + 10} ${y + 12} L${x - 10} ${y + 12} Z`, ink(lin('iron'))) +
            C(x, y - 26, 70, { fill: '#ffb050', opacity: .18, filter: 'url(#f-blur20)' }) + flame(x, y + 2, 34, 64));
    }
    const BG = {
        city(pal, r, o = {}) {
            return sky(pal, { x: o.lx || 500, y: o.ly || 230, r: 520 }) + stars(r, 60) + (o.moon !== false ? moon(o.mx || 820, o.my || 110, 44, pal) : '') +
                skyline(r, pal.far, H * .6, 120, 230, { tower: true }) +
                skyline(r, pal.mid, H * .7, 90, 190, { windows: pal.light }) +
                floorPlane(H * .76, pal.ground, 'p-cobble');
        },
        street(pal, r, o = {}) {   // city with a lamp-lit street in front
            return BG.city(pal, r, o) + lamp(o.lampX || 140, H * .76, pal) + lamp(o.lampX2 || 870, H * .76, pal);
        },
        dungeon(pal, r, o = {}) {
            let s = sky(pal, { x: 500, y: 260, r: 560 });
            s += R(0, 0, W, H * .78, { fill: pal.far }) + R(0, 0, W, H * .78, { fill: 'url(#p-brick)' });
            const [d, u] = grad([[0, pal.light, .32], [1, pal.light, 0]], .5, .45, .55, 0, true);
            s += d + R(0, 0, W, H, { fill: u });
            for (const ax of [250, 750]) {   // arches
                s += P(`M${ax - 110} ${H * .78} L${ax - 110} ${H * .36} Q${ax - 110} ${H * .12} ${ax} ${H * .12} Q${ax + 110} ${H * .12} ${ax + 110} ${H * .36} L${ax + 110} ${H * .78} Z`, { fill: pal.near, opacity: .85 });
                s += P(`M${ax - 128} ${H * .78} L${ax - 128} ${H * .36} Q${ax - 128} ${H * .09} ${ax} ${H * .09} Q${ax + 128} ${H * .09} ${ax + 128} ${H * .36} L${ax + 128} ${H * .78} L${ax + 110} ${H * .78} L${ax + 110} ${H * .36} Q${ax + 110} ${H * .12} ${ax} ${H * .12} Q${ax - 110} ${H * .12} ${ax - 110} ${H * .36} L${ax - 110} ${H * .78} Z`, { fill: pal.mid, class: 'o' });
            }
            s += R(-10, 0, 70, H, { fill: pal.mid, class: 'o' }) + R(W - 60, 0, 70, H, { fill: pal.mid, class: 'o' });
            s += floorPlane(H * .78, pal.ground, 'p-cobble');
            if (o.torches !== false) s += wallTorch(500, H * .2);
            return s;
        },
        forest(pal, r, o = {}) {
            return sky(pal, { x: o.lx || 500, y: o.ly || 200, r: 480 }) + stars(r, 50) + (o.moon !== false ? moon(o.mx || 780, o.my || 100, 40, pal) : '') +
                trees(r, pal.far, H * .62, 200, 300, 13) + trees(r, pal.mid, H * .72, 240, 360, 9) +
                floorPlane(H * .76, pal.ground) + edgeTrees(pal.near);
        },
        ruins(pal, r, o = {}) {
            let s = sky(pal, { x: o.lx || 500, y: o.ly || 250, r: 520 }) + clouds(r, pal, 6) + ridge(r, pal.far, H * .55, 90, 80) + ridge(r, pal.mid, H * .66, 50, 50);
            for (const [cx, h, w] of [[90, 300, 54], [230, 200, 48], [780, 260, 52], [920, 180, 50]]) s += column(cx, H * .78, h, w, pal);
            return s + floorPlane(H * .78, pal.ground) + rubble(r, pal);
        },
        sky(pal, r, o = {}) {
            return sky(pal, { x: o.lx || 500, y: o.ly || 260, r: 600 }) + godrays(o.lx || 500, (o.ly || 260) - 40, pal.light, 9, r) + clouds(r, pal, 9, .8) + ridge(r, pal.mid, H * .82, 40, 40);
        },
        void(pal, r) {
            let s = sky(pal, { x: 500, y: 300, r: 560 }) + stars(r, 120, pal.rim);
            for (let i = 0; i < 6; i++) s += E(500, 300, 180 + i * 70, (180 + i * 70) * .42, { fill: 'none', stroke: pal.accent, strokeWidth: 2 + (i % 2) * 2, opacity: (.22 - i * .025).toFixed(2), strokeDasharray: i % 2 ? '18 14' : 'none' });
            return s;
        },
        table(pal, r, o = {}) {   // wooden tabletop in front of a stone wall
            let s = sky(pal, { x: 500, y: 200, r: 560 }) + R(0, 0, W, H * .62, { fill: pal.far }) + R(0, 0, W, H * .62, { fill: 'url(#p-brick)' });
            const [d, u] = grad([[0, pal.light, .3], [1, pal.light, 0]], .5, .3, .6, 0, true);
            s += d + R(0, 0, W, H, { fill: u }) + R(0, H * .6, W, 16, { fill: '#2a1608' });
            s += P(`M0 ${H * .62} L${W} ${H * .62} L${W} ${H} L0 ${H} Z`, { fill: lin('wood') }) + P(`M0 ${H * .62} L${W} ${H * .62} L${W} ${H} L0 ${H} Z`, { fill: 'url(#p-planks)' }) + line(`M0 ${H * .62} H${W}`, '#000', 4, .5);
            return s;
        },
        cave(pal, r, o = {}) {
            let s = sky(pal, { x: 500, y: 300, r: 520 });
            let d = `M0 0 L${W} 0 L${W} ${H * .3}`;
            for (let x = W; x >= 0; x -= 50) d += ` L${x} ${(H * .08 + r() * 70 + (x % 100 ? 40 : 0)).toFixed(1)}`;
            s += P(d + ' Z', { fill: pal.near, class: 'o' });
            for (let i = 0; i < 9; i++) { const x = 40 + r() * (W - 80), l = 40 + r() * 90; s += P(`M${x - 14} 40 L${x} ${40 + l + 30} L${x + 14} 40 Z`, { fill: pal.mid, class: 'o' }); }
            s += ridge(r, pal.mid, H * .7, 60, 50) + floorPlane(H * .78, pal.ground);
            return s;
        },
    };
    function edgeTrees(color) {   // two dark foreground pines framing the scene
        let s = '';
        for (const [x, h] of [[40, 560], [960, 520]]) {
            s += R(x - 9, H - h * .25, 18, h * .25, { fill: color });
            for (let t = 0; t < 5; t++) { const ty = H - h * (.15 + t * .17), tw = h * .36 * (1 - t * .16); s += P(`M${x - tw / 2} ${ty} L${x} ${ty - h * .3} L${x + tw / 2} ${ty} Z`, { fill: color }); }
        }
        return s;
    }
    function lamp(x, y, pal) {
        return G(R(x - 4, y - 190, 8, 190, { fill: lin('iron'), class: 'o' }) + P(`M${x - 18} ${y - 196} L${x + 18} ${y - 196} L${x + 12} ${y - 230} L${x - 12} ${y - 230} Z`, { fill: '#ffe6a0', class: 'o' }) +
            P(`M${x - 22} ${y - 196} L${x + 22} ${y - 196} L${x + 22} ${y - 190} L${x - 22} ${y - 190} Z`, ink(lin('iron'))) + P(`M${x - 14} ${y - 230} L${x} ${y - 246} L${x + 14} ${y - 230} Z`, ink(lin('iron'))) +
            C(x, y - 212, 90, { fill: pal.light, opacity: .2, filter: 'url(#f-blur20)' }));
    }
    function column(x, base, h, w, pal) {
        const top = base - h; let s = R(x - w / 2, top, w, h, { fill: pal.mid, class: 'o' });
        for (let k = -1; k <= 1; k++) s += line(`M${x + k * w / 4} ${top + 8} V${base - 6}`, '#000', 3, .25);
        s += P(`M${x - w / 2 - 6} ${base} L${x + w / 2 + 6} ${base} L${x + w / 2 + 6} ${base - 14} L${x - w / 2 - 6} ${base - 14} Z`, { fill: pal.mid, class: 'o' });
        s += P(`M${x - w / 2} ${top} L${x - w / 6} ${top - 16} L${x + w / 8} ${top + 6} L${x + w / 2} ${top - 8} L${x + w / 2} ${top} Z`, { fill: pal.mid, class: 'o' });
        return s + R(x - w / 2, top, w / 3, h, { fill: '#fff', opacity: .06 });
    }
    function rubble(r, pal) {
        let s = '';
        for (let i = 0; i < 14; i++) { const x = r() * W, y = H * .8 + r() * H * .16, w = 14 + r() * 34, h = 8 + r() * 18; s += P(`M${x} ${y} L${x + w * .3} ${y - h} L${x + w} ${y - h * .6} L${x + w * .9} ${y} Z`, { fill: pal.mid, class: 'o' }); }
        return s;
    }

    // ---------- effects ----------
    function flame(x, y, w, h, o = {}) {   // a clean three-layer flame, base at (x,y)
        const layer = (k, fill) => P(`M${x} ${y - h * k} C${x + w * .55 * k} ${y - h * .55 * k} ${x + w * .5 * k} ${y} ${x} ${y} C${x - w * .5 * k} ${y} ${x - w * .55 * k} ${y - h * .55 * k} ${x} ${y - h * k} Z`, { fill });
        return G(layer(1, o.outer || '#e8401a') + layer(.75, o.mid || '#ff9a24') + layer(.48, o.inner || '#ffe680'), { filter: 'url(#f-glow)' });
    }
    function fire(r, x, y, w, h, n = 14) {   // a band of flames
        let s = C(x, y, w * .45, { fill: '#ff6a1a', opacity: .28, filter: 'url(#f-blur20)' });
        for (let i = 0; i < n; i++) { const fx = x - w / 2 + (i + r() * .6) * w / n, edge = 1 - Math.abs(fx - x) / (w / 2) * .75; s += flame(+fx.toFixed(1), +(y + r() * 12).toFixed(1), 30 + r() * 30, +(h * (.45 + r() * .55) * edge).toFixed(1)); }
        return s;
    }
    function sparks(r, x, y, n, color, spread = 160, dir = null) {
        let s = '';
        for (let i = 0; i < n; i++) {
            const a = dir != null ? dir + (r() - .5) * 1.4 : r() * Math.PI * 2, d = spread * (.25 + r() * .75), l = 6 + r() * 16;
            const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d;
            s += line(`M${px.toFixed(1)} ${py.toFixed(1)} L${(px + Math.cos(a) * l).toFixed(1)} ${(py + Math.sin(a) * l).toFixed(1)}`, i % 3 ? color : '#fff', 2 + r() * 2);
        }
        return G(s, { filter: 'url(#f-glow)' });
    }
    function motes(r, n, color, box = [0, 0, W, H], size = 3) {
        let s = '';
        for (let i = 0; i < n; i++) s += C((box[0] + r() * box[2]).toFixed(1), (box[1] + r() * box[3]).toFixed(1), (size * (.4 + r() * .8)).toFixed(1), { fill: color, opacity: (.4 + r() * .6).toFixed(2) });
        return G(s, { filter: 'url(#f-glow)' });
    }
    function burst(x, y, rad, color, n = 12, r) {
        let pts = '';
        for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * Math.PI * 2, rr = i % 2 ? rad * .38 : rad * (r ? .8 + r() * .4 : 1); pts += `${i ? 'L' : 'M'}${(x + Math.cos(a) * rr).toFixed(1)} ${(y + Math.sin(a) * rr).toFixed(1)} `; }
        return G(C(x, y, rad * 1.3, { fill: color, opacity: .35, filter: 'url(#f-blur20)' }) + P(pts + 'Z', { fill: color, opacity: .85 }) + P(pts + 'Z', { fill: '#fff', opacity: .9, transform: `translate(${x} ${y}) scale(.5) translate(${-x} ${-y})` }), { filter: 'url(#f-glow)' });
    }
    function slash(x1, y1, cx, cy, x2, y2, color, w = 22) {
        const [d, u] = grad([[0, color, 0], [.5, '#fff', 1], [1, color, .9]], 0, 0, 1, 1);
        // a crescent: outer curve then a tighter inner curve back
        const ix = cx + (cx - (x1 + x2) / 2) * -.25, iy = cy + (cy - (y1 + y2) / 2) * -.25;
        return d + G(P(`M${x1} ${y1} Q${cx} ${cy} ${x2} ${y2} Q${ix} ${iy} ${x1} ${y1} Z`, { fill: u }) + line(`M${x1} ${y1} Q${cx} ${cy} ${x2} ${y2}`, color, w * .25, .7), { filter: 'url(#f-glow)' });
    }
    function rings(x, y, rx, color, n = 3, flat = .4) {
        let s = '';
        for (let i = 0; i < n; i++) s += E(x, y, rx * (1 + i * .45), rx * (1 + i * .45) * flat, { fill: 'none', stroke: color, strokeWidth: 8 - i * 2, opacity: (.8 - i * .22).toFixed(2) });
        return G(s, { filter: 'url(#f-glow)' });
    }
    function speedLines(r, x, y, n, len, color, angle = 0, h = 220) {
        let s = '';
        for (let i = 0; i < n; i++) { const yy = y + (r() - .5) * h, xx = x + (r() - .5) * 120, l = len * (.4 + r() * .6); s += line(`M${xx.toFixed(1)} ${yy.toFixed(1)} l${(-Math.cos(angle) * l).toFixed(1)} ${(-Math.sin(angle) * l).toFixed(1)}`, color, 2 + r() * 3, .35 + r() * .4); }
        return s;
    }
    function smoke(r, x, y, w, h, color, n = 26, o = .85) {
        let s = '';
        for (let i = 0; i < n; i++) {
            const cx = x + (r() - .5) * w, cy = y + (r() - .5) * h, rr = 30 + r() * 60;
            s += C(cx.toFixed(1), cy.toFixed(1), rr.toFixed(1), { fill: color }) + C((cx - rr * .2).toFixed(1), (cy - rr * .25).toFixed(1), (rr * .7).toFixed(1), { fill: '#fff', opacity: .1 });
        }
        return G(s, { opacity: o, filter: 'url(#f-blur3)' });
    }
    function cracks(r, x, y, n, color, len = 160) {
        let s = '';
        for (let i = 0; i < n; i++) {
            let a = (i / n) * Math.PI * 2 + r() * .4, px = x, py = y, d = `M${x} ${y}`;
            for (let k = 0; k < 5; k++) { a += (r() - .5) * .9; px += Math.cos(a) * len / 5; py += Math.sin(a) * len / 5 * .35; d += ` L${px.toFixed(1)} ${py.toFixed(1)}`; }
            s += line(d, '#000', 9, .6) + line(d, color, 4);
        }
        return G(s, { filter: 'url(#f-glow)' });
    }
    function runeCircle(x, y, rx, color, r) {
        const ry = rx * .32; let s = '';
        s += E(x, y, rx, ry, { fill: color, opacity: .12 });
        [1, .86, .55].forEach((k, i) => { s += E(x, y, rx * k, ry * k, { fill: 'none', stroke: color, strokeWidth: i === 1 ? 2 : 4 }); });
        for (let i = 0; i < 20; i++) {
            const a = i / 20 * Math.PI * 2, px = x + Math.cos(a) * rx * .93, py = y + Math.sin(a) * ry * .93;
            s += line(`M${(px - 6).toFixed(1)} ${(py - 3).toFixed(1)} L${px.toFixed(1)} ${(py + 4).toFixed(1)} L${(px + 6).toFixed(1)} ${(py - 3).toFixed(1)}`, color, 2.5);
        }
        let star = '';
        for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * 4 * Math.PI / 5; star += `${i ? 'L' : 'M'}${(x + Math.cos(a) * rx * .55).toFixed(1)} ${(y + Math.sin(a) * ry * .55).toFixed(1)} `; }
        s += P(star + 'Z', { fill: 'none', stroke: color, strokeWidth: 3 });
        return G(s, { filter: 'url(#f-glow)' });
    }
    function drops(r, x, y, n, w, h, color = '#b3101c') {
        let s = '';
        for (let i = 0; i < n; i++) {
            const px = x + (r() - .5) * w, py = y + (r() - .5) * h, k = 5 + r() * 8;
            s += P(`M${px.toFixed(1)} ${(py - k * 1.8).toFixed(1)} C${(px + k).toFixed(1)} ${(py - k * .4).toFixed(1)} ${(px + k).toFixed(1)} ${(py + k).toFixed(1)} ${px.toFixed(1)} ${(py + k).toFixed(1)} C${(px - k).toFixed(1)} ${(py + k).toFixed(1)} ${(px - k).toFixed(1)} ${(py - k * .4).toFixed(1)} ${px.toFixed(1)} ${(py - k * 1.8).toFixed(1)} Z`, { fill: color, class: 'o' })
                + C((px - k * .35).toFixed(1), (py + k * .1).toFixed(1), (k * .25).toFixed(1), { fill: '#fff', opacity: .55 });
        }
        return s;
    }
    function puddle(x, y, rx, ry, color = '#8a0a14') { return E(x, y, rx, ry, { fill: color, class: 'o' }) + E(x - rx * .25, y - ry * .3, rx * .35, ry * .25, { fill: '#fff', opacity: .25 }); }
    function bubbles(r, x, y, n, w, h, color) {
        let s = '';
        for (let i = 0; i < n; i++) { const px = x + (r() - .5) * w, py = y + (r() - .5) * h, k = 4 + r() * 12; s += C(px.toFixed(1), py.toFixed(1), k.toFixed(1), { fill: color, fillOpacity: .25, stroke: color, strokeWidth: 2 }) + C((px - k * .35).toFixed(1), (py - k * .35).toFixed(1), (k * .25).toFixed(1), { fill: '#fff', opacity: .7 }); }
        return s;
    }
    function bolt(r, x1, y1, x2, y2, color) {
        let d = `M${x1} ${y1}`; const n = 8;
        for (let i = 1; i < n; i++) d += ` L${(x1 + (x2 - x1) * i / n + (r() - .5) * 50).toFixed(1)} ${(y1 + (y2 - y1) * i / n).toFixed(1)}`;
        d += ` L${x2} ${y2}`;
        return G(line(d, color, 10, .5) + line(d, '#fff', 3.5), { filter: 'url(#f-glow)' });
    }
    function swirl(r, x, y, rad, color, n = 6, tilt = -.2) {
        let s = '';
        for (let i = 0; i < n; i++) {
            const rr = rad * (.65 + r() * .6), a0 = r() * Math.PI * 2, a1 = a0 + 1.4 + r() * 1.8, ry = rr * .42;
            const p = a => [x + Math.cos(a) * rr * Math.cos(tilt) - Math.sin(a) * ry * Math.sin(tilt), y + Math.cos(a) * rr * Math.sin(tilt) + Math.sin(a) * ry * Math.cos(tilt)];
            const [ax, ay] = p(a0), [bx, by] = p(a1);
            s += line(`M${ax.toFixed(1)} ${ay.toFixed(1)} A${rr.toFixed(1)} ${ry.toFixed(1)} ${(tilt * 57.3).toFixed(1)} ${a1 - a0 > Math.PI ? 1 : 0} 1 ${bx.toFixed(1)} ${by.toFixed(1)}`, i % 2 ? color : '#fff', 2 + r() * 3, .5 + r() * .4);
        }
        return G(s, { filter: 'url(#f-glow)' });
    }
    const groundShadow = (x, y, rx, ry = rx * .18, o = .5) => E(x, y, rx, ry, { fill: '#000', opacity: o, filter: 'url(#f-blur8)' });
    const glowAt = (x, y, rad, color, o = .45) => C(x, y, rad, { fill: color, opacity: o, filter: 'url(#f-blur20)' });

    // ================= COMPONENTS (drawn around 0,0) =================
    const parts = {};
    parts.sword = (o = {}) => {
        let s = P('M0 -165 L15 -140 L15 50 L-15 50 L-15 -140 Z', ink(lin('steel')));
        s += hi('M0 -165 L-15 -140 L-15 50 L0 50 Z', .3) + shade('M0 -165 L15 -140 L15 50 L0 50 Z', .18);
        s += P('M-3 -128 L3 -128 L3 40 L-3 40 Z', { fill: '#5d6b79', opacity: .55 }) + line('M-10 -132 L-10 44', '#fff', 1.8, .8);
        if (o.chips) s += P('M15 -60 L9 -54 L15 -48 Z M-15 -10 L-10 -4 L-15 2 Z', { fill: '#2a3038' });
        s += P('M-62 48 Q-70 40 -74 52 Q-70 66 -56 62 L56 62 Q70 66 74 52 Q70 40 62 48 Z', ink(lin(o.guard || 'gold')));
        s += hi('M-60 50 L60 50 L60 54 L-60 54 Z', .35) + C(0, 55, 9, ink(rad('glassR'))) + C(-3, 52, 2.6, { fill: '#fff', opacity: .9 });
        s += R(-9, 62, 18, 56, ink(lin('leather')));
        for (let y = 66; y < 114; y += 8) s += line(`M-9 ${y} L9 ${y + 6}`, '#2a160a', 2, .7);
        s += C(0, 126, 13, ink(lin(o.guard || 'gold'))) + C(-4, 122, 4, { fill: '#fff', opacity: .6 });
        return s;
    };
    parts.brokenSword = () => {
        let s = P('M15 -40 L15 50 L-15 50 L-15 -20 L-4 -30 L2 -24 Z', ink(lin('steel')));
        s += hi('M-15 -20 L-4 -30 L0 -26 L0 50 L-15 50 Z', .3) + P('M-3 -20 L3 -18 L3 40 L-3 40 Z', { fill: '#5d6b79', opacity: .55 });
        s += P('M-62 48 Q-70 40 -74 52 Q-70 66 -56 62 L56 62 Q70 66 74 52 Q70 40 62 48 Z', ink(lin('gold'))) + C(0, 55, 9, ink(rad('glassR')));
        s += R(-9, 62, 18, 56, ink(lin('leather'))) + C(0, 126, 13, ink(lin('gold')));
        for (let y = 66; y < 114; y += 8) s += line(`M-9 ${y} L9 ${y + 6}`, '#2a160a', 2, .7);
        return s;
    };
    parts.dagger = () => {
        let s = P('M0 -100 C14 -70 16 -20 12 30 L-12 30 C-16 -20 -14 -70 0 -100 Z', ink(lin('steel')));
        s += hi('M0 -100 C-14 -70 -16 -20 -12 30 L0 30 Z', .3) + line('M0 -88 L0 24', '#5d6b79', 3, .6);
        s += P('M-44 28 Q-50 18 -40 20 L40 20 Q50 18 44 28 Q48 40 38 36 L-38 36 Q-48 40 -44 28 Z', ink(lin('bronze')));
        s += R(-7, 36, 14, 44, ink(lin('woodDark'))) + C(0, 86, 10, ink(lin('bronze'))) + C(-3, 83, 3, { fill: '#fff', opacity: .6 });
        return s;
    };
    parts.axe = () => {
        let s = P('M-8 -125 L8 -125 L11 150 L-5 150 Z', ink(lin('wood')));
        s += line('M-2 -110 Q2 10 1 140', '#4c2a10', 2, .5) + line('M4 -60 Q6 40 6 120', '#4c2a10', 1.5, .4);
        s += R(-10, 20, 20, 60, ink(lin('leather')));
        for (let y = 24; y < 78; y += 9) s += line(`M-10 ${y} L10 ${y + 6}`, '#2a160a', 2, .6);
        s += P('M8 -118 C44 -140 88 -138 108 -104 C98 -72 98 -38 108 -6 C80 4 40 -18 8 -40 Z', ink(lin('steel')));
        s += P('M108 -104 C98 -72 98 -38 108 -6 L94 -14 C86 -42 86 -70 94 -96 Z', { fill: '#fff', opacity: .45 });
        s += shade('M8 -40 C40 -18 80 4 108 -6 L104 -14 C76 -8 42 -28 8 -52 Z', .3);
        s += P('M-8 -108 L-52 -94 L-8 -62 Z', ink(lin('steelDark')));
        s += R(-13, -124, 26, 92, ink(lin('steelDark'), { rx: 5 }));
        for (const y of [-108, -80, -52]) s += C(0, y, 4, ink(lin('gold')));
        s += R(-10, 146, 20, 12, ink(lin('steelDark'), { rx: 3 }));
        return s;
    };
    parts.shield = (o = {}) => {
        const fieldMat = o.field || 'blue';
        let s = P('M0 -120 C42 -104 84 -108 106 -114 C110 -22 84 62 0 124 C-84 62 -110 -22 -106 -114 C-84 -108 -42 -104 0 -120 Z', ink(lin('steel')));
        s += P('M0 -102 C36 -90 72 -93 90 -98 C93 -20 72 52 0 105 C-72 52 -93 -20 -90 -98 C-72 -93 -36 -90 0 -102 Z', ink(lin(fieldMat)));
        s += shade('M0 -102 C36 -90 72 -93 90 -98 C93 -20 72 52 0 105 Z', .18);
        // emblem: a gold sun
        let rays = '';
        for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2, a1 = a + .13, a2 = a - .13; rays += `M${(Math.cos(a2) * 26).toFixed(1)} ${(Math.sin(a2) * 26 - 8).toFixed(1)} L${(Math.cos(a) * 46).toFixed(1)} ${(Math.sin(a) * 46 - 8).toFixed(1)} L${(Math.cos(a1) * 26).toFixed(1)} ${(Math.sin(a1) * 26 - 8).toFixed(1)} Z `; }
        s += P(rays, ink(lin('gold'))) + C(0, -8, 26, ink(lin('gold'))) + C(0, -8, 16, { fill: '#c88a22', opacity: .55 }) + C(-7, -15, 6, { fill: '#fff', opacity: .55 });
        for (const [x, y] of [[-96, -104], [-50, -110], [50, -110], [96, -104], [-96, -30], [96, -30], [-70, 50], [70, 50], [0, 112]]) s += C(x * .97, y * .97, 4.5, ink(lin('steelDark')));
        s += hi('M-90 -98 C-72 -93 -36 -90 0 -102 L0 -70 C-34 -60 -66 -64 -88 -66 Z', .2);
        if (o.scratches !== false) s += line('M30 30 L58 4 M-40 -50 L-22 -64 M20 60 L36 48', '#fff', 1.5, .35);
        return s;
    };
    parts.shieldHalf = (o = {}) => {   // a split shield half (left half; flip for the right)
        let s = P('M0 -120 C-42 -104 -84 -108 -106 -114 C-110 -22 -84 62 0 124 L10 80 L-6 40 L12 0 L-4 -40 L10 -80 Z', ink(lin('steel')));
        s += P('M-4 -100 C-36 -90 -72 -93 -90 -98 C-93 -20 -72 52 -4 102 L4 80 L-12 40 L6 0 L-10 -40 L4 -80 Z', ink(lin(o.field || 'blue')));
        s += hi('M-90 -98 C-72 -93 -36 -90 -4 -100 L-4 -70 C-34 -60 -66 -64 -88 -66 Z', .2);
        return s;
    };
    parts.helm = () => {
        let s = P('M-74 -16 C-74 -92 -42 -118 0 -118 C42 -118 74 -92 74 -16 L74 84 C52 100 -52 100 -74 84 Z', ink(lin('steel')));
        s += hi('M-74 -16 C-74 -92 -42 -118 0 -118 L0 92 C-30 92 -60 90 -74 84 Z', .14) + shade('M40 -100 C64 -80 74 -50 74 -16 L74 84 C64 90 52 94 40 96 Z', .2);
        s += P('M-10 -118 L10 -118 L10 96 L-10 96 Z', ink(lin('gold')));
        s += P('M-74 -28 Q0 -40 74 -28 L74 -16 Q0 -28 -74 -16 Z', ink(lin('gold')));
        s += R(-62, -6, 50, 12, { fill: '#07090c', rx: 4, class: 'o' }) + R(12, -6, 50, 12, { fill: '#07090c', rx: 4, class: 'o' });
        for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) s += C(26 + i * 11, 34 + j * 12, 3, { fill: '#07090c' });
        for (const [x, y] of [[-60, 70], [60, 70], [-66, 20], [66, 20]]) s += C(x, y, 4, ink(lin('gold')));
        s += hi('M-56 -70 Q-46 -96 -20 -104 L-22 -96 Q-42 -88 -50 -66 Z', .5);
        return s;
    };
    parts.bow = () => {
        let s = line('M-30 -150 L-30 150', '#efe3c4', 3);
        s += P('M-32 -150 Q50 -110 40 0 Q50 110 -32 150 L-22 150 Q62 110 52 0 Q62 -110 -22 -150 Z', ink(lin('wood')));
        s += R(36, -26, 22, 52, ink(lin('leather'), { rx: 4 }));
        for (const y of [-150, 150]) s += C(-27, y, 6, ink(lin('gold')));
        return s;
    };
    parts.arrow = () => {
        let s = R(-150, -3.5, 240, 7, ink(lin('wood')));
        s += P('M88 -14 L128 0 L88 14 L96 0 Z', ink(lin('steel'))) + hi('M88 -14 L128 0 L96 0 Z', .4);
        s += P('M-150 0 L-128 -18 L-104 -18 L-122 0 Z', ink(lin('red'))) + P('M-150 0 L-128 18 L-104 18 L-122 0 Z', ink(lin('red')));
        s += line('M-140 -6 L-124 -14 M-132 -6 L-118 -14 M-140 6 L-124 14 M-132 6 L-118 14', '#5e0c0a', 1.5, .7);
        return s;
    };
    parts.target = () => {
        let s = line('M-50 60 L-86 160', OL, 12) + line('M-50 60 L-86 160', '#8a5427', 8) + line('M50 60 L86 160', OL, 12) + line('M50 60 L86 160', '#8a5427', 8);
        s += C(0, 0, 112, ink(lin('rope'))) + C(0, 0, 112, { fill: 'none', stroke: '#7e5f2e', strokeWidth: 3, strokeDasharray: '4 7', opacity: .6 });
        [[96, '#f6efe0'], [78, '#d8322a'], [60, '#f6efe0'], [42, '#d8322a'], [22, '#f5c95a']].forEach(([rr, c]) => { s += C(0, 0, rr, ink(c)); });
        s += hi('M-80 -60 A100 100 0 0 1 20 -96 L16 -84 A88 88 0 0 0 -70 -52 Z', .3);
        return s;
    };
    parts.whetstone = () => {
        let s = P('M-130 10 L90 -10 L130 18 L-90 40 Z', ink(lin('stone')));
        s += P('M-130 10 L-90 40 L-90 70 L-130 40 Z', ink(lin('iron'))) + P('M-90 40 L130 18 L130 46 L-90 70 Z', ink(lin('stone')));
        s += shade('M-90 40 L130 18 L130 46 L-90 70 Z', .25) + hi('M-120 12 L86 -6 L100 4 L-106 22 Z', .25);
        return s;
    };
    parts.horn = () => {
        let s = P('M-120 14 C-60 4 10 -18 60 -70 C80 -92 102 -104 120 -100 L128 -38 C104 -40 82 -30 66 -18 C20 18 -54 40 -116 42 Z', ink(lin('bone')));
        s += shade('M-116 42 C-54 40 20 18 66 -18 C82 -30 104 -40 128 -38 L126 -54 C104 -54 82 -44 64 -32 C18 4 -52 26 -118 30 Z', .2);
        s += E(124, -69, 12, 32, ink(lin('gold'), { transform: 'rotate(-4 124 -69)' })) + E(126, -69, 6, 24, { fill: '#3a2410', transform: 'rotate(-4 126 -69)' });
        for (const [x, w] of [[-70, 10], [-10, 11], [48, 12]]) s += P(`M${x} ${-10 + x * -.25} L${x + w} ${-12 + x * -.28} L${x + w + 4} ${26 - x * .05} L${x + 4} ${28 - x * .03} Z`, ink(lin('gold')));
        s += R(-134, 14, 18, 26, ink(lin('gold'), { rx: 4 }));
        s += line('M-110 50 Q-20 110 70 0', OL, 9) + line('M-110 50 Q-20 110 70 0', '#8c5529', 5);
        return s;
    };
    parts.potion = (o = {}) => {
        const id = uid('cl'), liq = o.liquid || 'glassR';
        let s = `<defs><clipPath id="${id}"><circle cx="0" cy="40" r="76"/></clipPath></defs>`;
        s += C(0, 40, 76, { fill: '#cfe8f0', fillOpacity: .22 });
        s += G(P(`M-80 ${o.level || 24} Q-40 ${(o.level || 24) - 10} 0 ${o.level || 24} Q40 ${(o.level || 24) + 10} 80 ${o.level || 24} L80 130 L-80 130 Z`, { fill: rad(liq) }) +
            E(0, o.level || 24, 76, 10, { fill: '#fff', opacity: .25 }), { clipPath: `url(#${id})` });
        s += C(0, 40, 76, { fill: 'none', class: 'o' });
        s += R(-18, -84, 36, 52, { fill: '#cfe8f0', fillOpacity: .3, class: 'o' }) + R(-24, -92, 48, 12, ink(lin('steel'), { rx: 4 }));
        s += R(-16, -118, 32, 30, ink(lin('wood'), { rx: 5 })) + line('M-12 -108 H12 M-12 -100 H12', '#4c2a10', 1.5, .5);
        s += line('M-18 -60 L18 -54 M-18 -50 L18 -44', '#b08a4e', 4);
        s += P('M-52 -2 A62 62 0 0 1 -6 -30', { fill: 'none', stroke: '#fff', strokeWidth: 7, strokeLinecap: 'round', opacity: .7 }) + C(-58, 18, 5, { fill: '#fff', opacity: .7 });
        s += C(-14, 70, 6, { fill: '#fff', opacity: .35 }) + C(16, 88, 4, { fill: '#fff', opacity: .35 }) + C(28, 60, 3, { fill: '#fff', opacity: .35 });
        return s;
    };
    parts.bomb = () => {
        let s = C(0, 20, 84, ink(rad('iron')));
        s += P('M-84 14 Q0 44 84 14 L84 30 Q0 62 -84 30 Z', ink(lin('steelDark')));
        for (const x of [-56, -20, 20, 56]) s += C(x, 30 + Math.abs(x) * -.12 + 8, 3.5, ink(lin('steel')));
        s += R(-24, -78, 48, 22, ink(lin('steelDark'), { rx: 5 }));
        s += line('M0 -78 Q10 -120 44 -126 Q62 -128 70 -116', OL, 10) + line('M0 -78 Q10 -120 44 -126 Q62 -128 70 -116', '#c9a36a', 6) + line('M0 -78 Q10 -120 44 -126 Q62 -128 70 -116', '#7e5f2e', 6, .6).replace('/>', ' stroke-dasharray="4 6"/>');
        s += E(-34, -22, 26, 14, { fill: '#fff', opacity: .35, transform: 'rotate(-35 -34 -22)' });
        return s;
    };
    parts.skull = (o = {}) => {
        const eye = o.eyes || '#1a0f0a';
        let s = P('M0 -112 C60 -112 94 -72 92 -18 C91 10 80 24 68 34 L64 64 C42 74 -42 74 -64 64 L-68 34 C-80 24 -91 10 -92 -18 C-94 -72 -60 -112 0 -112 Z', ink(lin('bone')));
        s += shade('M40 -100 C76 -86 94 -54 92 -18 C91 10 80 24 68 34 L64 64 C56 68 46 70 36 71 Z', .16);
        s += hi('M-60 -86 C-40 -104 -10 -108 10 -104 C-16 -98 -40 -88 -54 -70 Z', .55);
        s += P('M-60 -18 C-60 -42 -18 -44 -14 -20 C-12 2 -30 14 -45 12 C-58 10 -60 -4 -60 -18 Z', { fill: eye, class: 'o' }) + P('M60 -18 C60 -42 18 -44 14 -20 C12 2 30 14 45 12 C58 10 60 -4 60 -18 Z', { fill: eye, class: 'o' });
        if (o.glow) s += C(-36, -14, 7, { fill: o.glow, filter: 'url(#f-glow)' }) + C(36, -14, 7, { fill: o.glow, filter: 'url(#f-glow)' });
        s += P('M0 10 L13 34 Q0 40 -13 34 Z', { fill: '#1a0f0a', class: 'o' });
        s += shade('M-66 30 C-56 22 -40 20 -30 30 L-40 52 Z M66 30 C56 22 40 20 30 30 L40 52 Z', .18);
        s += P('M-58 70 L58 70 L52 106 Q0 124 -52 106 Z', ink(lin('bone')));
        for (let i = -3; i <= 3; i++) s += R(i * 12 - 5, 56, 10, 22, ink('#fbf4e2', { rx: 3 })) + R(i * 11 - 4.5, 72, 9, 18, ink('#efe4c8', { rx: 3 }));
        s += line('M30 -104 L22 -80 L34 -66 L26 -50', OL, 2, .8);
        return s;
    };
    parts.heart = () => {
        let s = P('M0 92 C-56 56 -100 18 -96 -30 C-92 -76 -36 -92 0 -50 C36 -92 92 -76 96 -30 C100 18 56 56 0 92 Z', ink(rad('heart')));
        s += hi('M-70 -50 C-56 -72 -30 -72 -18 -56 C-36 -62 -56 -54 -64 -36 Z', .65) + C(-74, -26, 6, { fill: '#fff', opacity: .6 });
        return s;
    };
    parts.card = (o = {}) => {
        const mat = o.mat || 'red';
        let s = R(-72, -102, 144, 204, ink(lin('paper'), { rx: 12 }));
        s += R(-60, -90, 120, 180, ink(lin(mat), { rx: 8 }));
        s += R(-52, -82, 104, 164, { fill: 'none', stroke: '#f5c95a', strokeWidth: 3, rx: 6 });
        s += P('M0 -48 L30 0 L0 48 L-30 0 Z', ink(lin('gold'))) + P('M0 -30 L16 0 L0 30 L-16 0 Z', { fill: '#c88a22', opacity: .6 }) + hi('M0 -48 L-30 0 L0 0 Z', .35);
        for (const [x, y] of [[-40, -70], [40, 70]]) s += P(`M${x} ${y - 10} L${x + 7} ${y} L${x} ${y + 10} L${x - 7} ${y} Z`, { fill: '#f5c95a' });
        s += line('M-40 40 Q-20 56 0 62 Q20 56 40 40 M-40 -40 Q-20 -56 0 -62 Q20 -56 40 -40', '#f5c95a', 2, .8);
        return s;
    };
    parts.crystal = (o = {}) => {   // the objective: a faceted diamond on a rune plinth
        const T = [0, -122], L = [-66, -18], CL = [-24, -2], CR = [24, -2], Rr = [66, -18], B = [0, 92];
        const f = (pts, c) => P('M' + pts.map(p => p.join(' ')).join(' L') + ' Z', { fill: c, stroke: '#0c3a52', strokeWidth: 2, strokeLinejoin: 'round' });
        let s = '';
        if (o.plinth !== false) {
            s += P('M-80 96 L80 96 L92 132 L-92 132 Z', ink(lin('stone'))) + E(0, 96, 80, 14, ink(lin('stone')));
            s += line('M-60 112 l8 -8 l8 8 M-20 116 l6 -10 l6 10 M20 116 l8 -6 l-4 10 M54 110 l8 8 l6 -10', o.rune || '#7ae6ff', 3);
        }
        s += G(f([T, L, CL], '#d8fdff') + f([T, CL, CR], '#8de8ff') + f([T, CR, Rr], '#46b8e6') + f([L, CL, B], '#62d2f2') + f([CL, CR, B], '#2e9ed4') + f([CR, Rr, B], '#1b6fa0'), { filter: 'url(#f-glow)' });
        s += P(`M${T} L${L} L${B} L${Rr} Z`, { fill: 'none', class: 'o' });
        s += P('M-34 -64 L-30 -54 L-20 -50 L-30 -46 L-34 -36 L-38 -46 L-48 -50 L-38 -54 Z', { fill: '#fff' });
        return s;
    };
    parts.shard = () => P('M0 -30 L16 -4 L6 30 L-14 10 Z', { fill: '#7ae0ff', class: 'o' }) + P('M0 -30 L16 -4 L2 0 Z', { fill: '#d8fdff' });
    parts.lantern = () => {
        let s = line('M-26 -150 Q0 -190 26 -150', OL, 9) + line('M-26 -150 Q0 -190 26 -150', '#6c7784', 5);
        s += P('M-44 -100 L44 -100 L30 -150 L-30 -150 Z', ink(lin('iron')));
        s += R(-40, -100, 80, 150, { fill: rad('ember'), class: 'o' }) + C(0, -10, 120, { fill: '#ffc060', opacity: .35, filter: 'url(#f-blur20)' });
        s += flame(0, 20, 30, 70);
        for (const x of [-40, -14, 12, 34]) s += R(x, -100, 6, 150, ink(lin('iron')));
        s += P('M-54 50 L54 50 L46 72 L-46 72 Z', ink(lin('iron'))) + R(-48, -106, 96, 10, ink(lin('iron'), { rx: 3 }));
        return s;
    };
    parts.pouch = () => {
        let s = P('M-64 -6 C-86 44 -76 100 0 106 C76 100 86 44 64 -6 C52 -24 34 -32 24 -38 L32 -62 C10 -56 -10 -56 -32 -62 L-24 -38 C-34 -32 -52 -24 -64 -6 Z', ink(lin('leather')));
        s += shade('M30 -30 C56 -14 80 30 76 70 C72 92 44 104 0 106 C40 96 60 70 56 30 C54 6 44 -14 30 -30 Z', .25);
        s += hi('M-56 0 C-70 30 -66 66 -40 88 C-60 60 -62 30 -46 2 Z', .2);
        s += line('M-30 -40 Q0 -28 30 -40', OL, 8) + line('M-30 -40 Q0 -28 30 -40', '#d9b77a', 4);
        s += line('M6 -34 Q20 -10 10 14 M10 -34 Q34 -18 34 6', '#d9b77a', 4) + C(8, -34, 7, ink('#d9b77a'));
        s += P('M-60 70 Q0 96 60 70', { fill: 'none', stroke: '#f3e4c2', strokeWidth: 2, strokeDasharray: '6 6', opacity: .55 });
        return s;
    };
    parts.coin = () => {
        let s = E(0, 6, 34, 30, ink(lin('bronze'))) + E(0, 0, 34, 30, ink(lin('gold')));
        s += E(0, 0, 25, 22, { fill: 'none', stroke: '#c88a22', strokeWidth: 3 });
        s += P('M0 -14 L4 -4 L15 -4 L6 3 L9 14 L0 7 L-9 14 L-6 3 L-15 -4 L-4 -4 Z', { fill: '#c88a22' }) + E(-12, -12, 8, 5, { fill: '#fff', opacity: .55, transform: 'rotate(-30 -12 -12)' });
        return s;
    };
    parts.horseshoe = () => {
        let s = P('M-60 -96 C-110 0 -86 90 0 104 C86 90 110 0 60 -96 L30 -86 C70 -4 58 62 0 72 C-58 62 -70 -4 -30 -86 Z', ink(lin('steel')));
        s += shade('M30 -86 C70 -4 58 62 0 72 C40 74 76 30 70 -20 C68 -50 56 -72 46 -90 Z', .25) + hi('M-60 -96 C-100 -10 -84 70 -20 98 C-70 70 -84 0 -48 -92 Z', .3);
        for (const [x, y] of [[-62, -50], [-74, 0], [-62, 50], [62, -50], [74, 0], [62, 50]]) s += R(x - 4, y - 7, 8, 14, { fill: '#1e2329', rx: 2 });
        s += R(-70, -104, 26, 14, ink(lin('steelDark'), { rx: 3 })) + R(44, -104, 26, 14, ink(lin('steelDark'), { rx: 3 }));
        return s;
    };
    parts.clover = () => {
        let s = line('M0 10 Q10 80 -10 120', OL, 10) + line('M0 10 Q10 80 -10 120', '#3a8a2c', 6);
        for (let i = 0; i < 4; i++) {
            const rot = i * 90 + 45;
            s += G(P('M0 0 C-18 -14 -40 -30 -34 -52 C-28 -70 -6 -66 0 -48 C6 -66 28 -70 34 -52 C40 -30 18 -14 0 0 Z', ink(lin('green'))) + line('M0 -6 L0 -46', '#1b4a16', 2, .6) + hi('M-30 -50 C-26 -62 -14 -62 -8 -54 C-18 -54 -24 -48 -26 -40 Z', .35), { transform: `rotate(${rot})` });
        }
        return s + C(0, 0, 8, ink(lin('green')));
    };
    parts.mirror = (o = {}) => {
        const id = uid('cl');
        let s = `<defs><clipPath id="${id}"><ellipse cx="0" cy="-10" rx="84" ry="112"/></clipPath></defs>`;
        s += E(0, -10, 108, 136, ink(lin('gold')));
        for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; s += C((Math.cos(a) * 98).toFixed(1), (-10 + Math.sin(a) * 124).toFixed(1), 6, ink(lin('gold'))); }
        s += P('M-34 -142 Q0 -186 34 -142 Q20 -150 0 -150 Q-20 -150 -34 -142 Z', ink(lin('gold'))) + C(0, -160, 9, ink(rad('void')));
        s += E(0, -10, 84, 112, ink(rad('void')));
        s += G((o.inner || '') + hi('M-60 -80 Q-40 -110 -10 -116 L-20 -100 Q-44 -90 -56 -60 Z', .5), { clipPath: `url(#${id})` });
        s += P('M-20 122 L20 122 L30 160 L-30 160 Z', ink(lin('gold')));
        return s;
    };
    parts.trap = () => {
        let s = E(0, 70, 130, 28, ink(lin('iron')));
        s += line('M-160 70 L160 70', OL, 18) + line('M-160 70 L160 70', '#6c7784', 12);
        for (const x of [-160, 160]) s += C(x, 70, 20, ink(lin('iron'))) + C(x, 70, 9, { fill: '#22282e' });
        // the two jaws, sprung shut: arcs with interlocking teeth
        s += P('M-118 66 C-118 -40 -60 -96 0 -96 L0 -80 C-52 -80 -100 -30 -100 66 Z', ink(lin('steel'))) + P('M118 66 C118 -40 60 -96 0 -96 L0 -80 C52 -80 100 -30 100 66 Z', ink(lin('steel')));
        let t = '';
        for (let i = 0; i < 9; i++) { const a = Math.PI * (.95 - i * .1), r1 = 82, x = Math.cos(a) * r1 * 1.05, y = -Math.sin(a) * r1 + 8; t += `M${(x - 8).toFixed(1)} ${(y + 4).toFixed(1)} L${(x * .82).toFixed(1)} ${(y * .8 + 14).toFixed(1)} L${(x + 8).toFixed(1)} ${(y + 4).toFixed(1)} Z `; }
        s += P(t, ink(lin('steel')));
        s += C(0, 70, 22, ink(lin('steelDark'))) + C(0, 70, 8, { fill: '#22282e' });
        s += line('M0 92 Q-20 130 -70 140 Q-110 146 -140 132', OL, 9) + line('M0 92 Q-20 130 -70 140 Q-110 146 -140 132', '#8b96a1', 5, 1).replace('/>', ' stroke-dasharray="10 5"/>');
        return s;
    };
    parts.bone = () => {
        let s = P('M-90 -6 C-104 -22 -88 -38 -76 -24 C-70 -38 -50 -30 -58 -12 L58 -12 C50 -30 70 -38 76 -24 C88 -38 104 -22 90 -6 C104 10 88 26 76 12 C70 26 50 18 58 0 L-58 0 C-50 18 -70 26 -76 12 C-88 26 -104 10 -90 -6 Z', ink(lin('bone')));
        return s + hi('M-56 -10 L56 -10 L56 -7 L-56 -7 Z', .5);
    };
    parts.candle = () => {
        let s = R(-16, -40, 32, 110, ink(lin('wax'), { rx: 4 }));
        s += P('M-16 -36 Q-22 -10 -14 0 Q-8 -14 -6 -36 Z M8 -36 Q14 -16 10 -4 Q18 -12 16 -36 Z', ink(lin('wax')));
        s += line('M0 -40 L0 -54', OL, 3) + C(0, -70, 50, { fill: '#ffb050', opacity: .3, filter: 'url(#f-blur20)' }) + flame(0, -50, 22, 48);
        return s;
    };
    parts.chalice = () => {
        let s = P('M-62 -60 L62 -60 Q62 6 12 20 L12 66 L44 90 L-44 90 L-12 66 L-12 20 Q-62 6 -62 -60 Z', ink(lin('gold')));
        s += E(0, -60, 62, 12, ink('#7a0812')) + E(-14, -62, 24, 4, { fill: '#ff8080', opacity: .5 });
        s += shade('M30 -58 Q60 -40 50 -14 Q38 10 12 20 L12 66 L44 90 L20 90 L4 66 L4 18 Q34 4 30 -58 Z', .2);
        for (const x of [-30, 0, 30]) s += C(x, -20, 7, ink(x ? rad('orb') : rad('glassR')));
        return s;
    };
    parts.herbs = () => {
        let s = '';
        const leaf = (x, y, a, k) => G(P('M0 0 C-14 -20 -12 -50 0 -64 C12 -50 14 -20 0 0 Z', ink(lin('green'))) + line('M0 -4 L0 -56', '#1b4a16', 2, .6), { transform: `translate(${x} ${y}) rotate(${a}) scale(${k})` });
        s += line('M-10 110 Q-6 40 -30 -20', OL, 8) + line('M-10 110 Q-6 40 -30 -20', '#5a8a3a', 4) + line('M4 110 Q6 30 30 -30', OL, 8) + line('M4 110 Q6 30 30 -30', '#5a8a3a', 4) + line('M-2 110 Q0 30 0 -40', OL, 8) + line('M-2 110 Q0 30 0 -40', '#5a8a3a', 4);
        s += leaf(-30, -16, -20, 1) + leaf(30, -26, 22, 1) + leaf(0, -36, 0, 1.05) + leaf(-24, 30, -60, .8) + leaf(22, 22, 60, .8) + leaf(-8, 0, -35, .7) + leaf(12, -4, 40, .7);
        s += R(-22, 56, 40, 20, ink(lin('rope'), { rx: 4 })) + line('M-22 62 L18 62 M-22 70 L18 70', '#7e5f2e', 2, .7);
        return s;
    };
    parts.bandage = () => {
        let s = P('M30 20 Q90 40 110 100 L80 108 Q66 60 24 46 Z', ink(lin('paper')));
        s += E(0, 0, 54, 54, ink(lin('paper'))) + E(0, 0, 54, 54, { fill: 'none', stroke: '#dcc391', strokeWidth: 2 });
        for (const k of [.78, .56]) s += E(0, 0, 54 * k, 54 * k, { fill: 'none', stroke: '#c9ad75', strokeWidth: 2 });
        return s + E(0, 0, 16, 16, ink(lin('leather'))) + hi('M-40 -30 Q-30 -46 -10 -50 L-14 -40 Q-30 -36 -36 -22 Z', .5);
    };
    parts.claws = (o = {}) => {   // a monster's hand reaching up: forearm, knuckled fingers, hooked talons
        const fur = o.fur || 'darkfur', skin = o.skin || 'imp';
        let s = '';
        s += P('M-70 200 C-60 140 -52 96 -46 60 L48 60 C56 96 66 140 78 200 Z', ink(lin(fur)));
        s += P('M-56 70 L-70 50 L-48 56 L-50 36 L-30 52 L-24 32 L-6 50 L4 30 L16 50 L30 32 L36 54 L56 38 L52 62 L70 56 L54 76 Z', ink(lin(fur)));
        s += shade('M20 64 C30 100 44 150 56 200 L78 200 C66 140 56 96 48 60 Z', .3);
        const finger = (x, y, a, len, k) => {
            const tal = `M-12 ${-len} C-14 ${-len - 30} 0 ${-len - 62} 30 ${-len - 76} C14 ${-len - 52} 10 ${-len - 26} 12 ${-len} Z`;
            return G(P(`M-16 0 L-14 ${-len} L14 ${-len} L16 0 Z`, ink(lin(skin))) + E(0, -len * .5, 17, 9, ink(lin(skin))) +
                line(`M-8 ${-len * .5 - 3} L8 ${-len * .5 - 3}`, '#000', 2, .35) +
                P(tal, ink(lin('bone'))) + hi(`M-8 ${-len - 4} C-10 ${-len - 30} 2 ${-len - 56} 24 ${-len - 70} C6 ${-len - 48} 0 ${-len - 26} 0 ${-len - 4} Z`, .45) +
                P(`M30 ${-len - 76} C22 ${-len - 70} 16 ${-len - 62} 12 ${-len - 52} L6 ${-len - 56} C12 ${-len - 66} 20 ${-len - 74} 30 ${-len - 76} Z`, { fill: '#3a2a1a', opacity: .6 }),
                { transform: `translate(${x} ${y}) rotate(${a}) scale(${k})` });
        };
        s += P('M-58 70 C-74 30 -60 -10 -30 -22 L30 -22 C60 -10 74 30 58 70 Z', ink(lin(skin)));
        s += shade('M30 -22 C60 -10 74 30 58 70 L36 70 C48 40 44 6 30 -22 Z', .25) + hi('M-50 50 C-60 20 -48 -6 -26 -16 C-40 0 -46 24 -42 52 Z', .25);
        s += finger(-38, -12, -22, 54, 1) + finger(0, -22, -4, 64, 1.05) + finger(38, -12, 14, 54, 1);
        s += finger(-62, 40, -62, 34, .85);
        return s;
    };
    parts.jaws = () => {   // a monster's head, front on, maw gaping
        let s = '';
        s += P('M-120 -120 C-160 -150 -200 -200 -190 -250 C-170 -210 -140 -180 -96 -160 Z', ink(lin('bone'))) + P('M120 -120 C160 -150 200 -200 190 -250 C170 -210 140 -180 96 -160 Z', ink(lin('bone')));
        s += P('M-176 -40 C-180 -140 -100 -190 0 -190 C100 -190 180 -140 176 -40 C172 60 120 150 0 170 C-120 150 -172 60 -176 -40 Z', ink(lin('darkfur')));
        for (let i = 0; i < 14; i++) { const a = Math.PI * (.05 + i / 13 * .9), x = Math.cos(a) * 176, y = -40 + Math.sin(a) * 150; s += P(`M${(x * .94).toFixed(1)} ${(y * .94).toFixed(1)} L${(x * 1.08).toFixed(1)} ${(y * 1.06 + 8).toFixed(1)} L${(x * .98 + (x > 0 ? -10 : 10)).toFixed(1)} ${(y * .98 + 4).toFixed(1)} Z`, ink(lin('darkfur'))); }
        s += hi('M-150 -90 C-130 -150 -60 -178 0 -178 C-60 -168 -116 -136 -136 -80 Z', .14);
        s += P('M-120 -126 Q-70 -96 -24 -110 L-20 -96 Q-70 -80 -116 -108 Z M120 -126 Q70 -96 24 -110 L20 -96 Q70 -80 116 -108 Z', { fill: '#000', opacity: .45 });
        s += G(P('M-110 -96 Q-80 -110 -40 -94 Q-70 -76 -110 -96 Z M110 -96 Q80 -110 40 -94 Q70 -76 110 -96 Z', { fill: '#ff3a20' }), { filter: 'url(#f-glow2)' });
        s += P('M-70 -98 L-66 -88 L-74 -88 Z M70 -98 L66 -88 L74 -88 Z', { fill: '#000' });
        s += P('M-34 -60 Q0 -76 34 -60 L26 -40 Q0 -48 -26 -40 Z', ink(lin('darkfur'))) + E(-14, -50, 7, 4, { fill: '#000' }) + E(14, -50, 7, 4, { fill: '#000' });
        s += P('M-136 -18 Q0 -46 136 -18 Q128 100 0 136 Q-128 100 -136 -18 Z', { fill: '#3a0408', class: 'o' });
        s += E(0, 60, 90, 50, { fill: '#7a0a14', filter: 'url(#f-blur8)' }) + P('M-60 96 Q0 50 60 96 Q40 124 0 128 Q-40 124 -60 96 Z', ink('#c0405a')) + line('M0 74 L0 120', '#8a2038', 2, .7);
        const fang = (x, y, h, up) => P(up ? `M${x - 10} ${y} L${x} ${y - h} L${x + 10} ${y} Z` : `M${x - 10} ${y} L${x} ${y + h} L${x + 10} ${y} Z`, ink(lin('bone')));
        [[-112, -10, 26], [-82, -22, 38], [-50, -30, 66], [-20, -34, 30], [20, -34, 30], [50, -30, 66], [82, -22, 38], [112, -10, 26]].forEach(([x, y, h]) => { s += fang(x, y, h, false); });
        [[-96, 70, 26], [-62, 92, 44], [-26, 106, 28], [26, 106, 28], [62, 92, 44], [96, 70, 26]].forEach(([x, y, h]) => { s += fang(x, y, h, true); });
        s += line('M-34 -24 Q-38 30 -30 70 M48 -20 Q52 16 46 50', '#e8f4f6', 2, .6);
        return s;
    };
    parts.hand = (o = {}) => {   // a reaching hand, palm down, fingers forward (right)
        const mat = o.mat || 'cloak';
        let s = P('M-120 -16 L-40 -30 C-10 -36 20 -40 44 -36 L96 -42 C108 -42 108 -30 96 -28 L52 -20 L104 -18 C116 -16 114 -4 102 -4 L54 -2 L98 10 C108 14 104 26 94 22 L50 12 L80 32 C88 38 80 48 72 42 L30 22 C10 30 -20 34 -40 30 L-120 30 Z', ink(lin(mat)));
        if (o.claws) s += P('M96 -42 L118 -38 L98 -30 Z M102 -18 L124 -12 L102 -6 Z M98 10 L118 20 L94 22 Z', ink(lin('bone')));
        s += hi('M-110 -14 L-40 -26 C-10 -32 20 -36 40 -32 L40 -26 C10 -28 -20 -22 -110 -6 Z', .18);
        return s;
    };
    parts.hood = (o = {}) => {
        let s = P('M0 -130 C46 -128 70 -96 72 -56 C74 -36 66 -22 60 -14 C96 10 116 70 124 140 L-124 140 C-116 70 -96 10 -60 -14 C-66 -22 -74 -36 -72 -56 C-70 -96 -46 -128 0 -130 Z', ink(lin(o.mat || 'cloak')));
        s += line('M-40 20 Q-50 80 -60 136 M40 20 Q52 80 64 136 M0 30 Q4 90 0 136', '#000', 3, .35);
        s += hi('M-60 -14 C-90 8 -108 60 -116 130 L-96 130 C-90 70 -74 20 -50 0 Z', .1);
        s += P('M0 -104 C30 -102 46 -78 44 -50 C42 -26 26 -10 0 -6 C-26 -10 -42 -26 -44 -50 C-46 -78 -30 -102 0 -104 Z', { fill: '#050307', class: 'o' });
        const eye = o.eyes || '#ffd040';
        s += G(E(-16, -52, 8, 4, { fill: eye }) + E(16, -52, 8, 4, { fill: eye }), { filter: 'url(#f-glow)' });
        return s;
    };
    parts.hero = (o = {}) => {   // a caped adventurer, three-quarter view, sword in hand
        const cape = o.cape || 'red', tunic = o.tunic || 'blue';
        let s = P('M-34 -78 C-60 -40 -74 40 -84 120 L-10 120 L-6 -70 Z', ink(lin(cape)));
        s += P('M-26 60 L-30 128 L-4 128 L0 60 Z', ink(lin('leather'))) + P('M6 60 L12 128 L38 128 L30 60 Z', ink(lin('leather')));
        s += R(-34, 118, 34, 14, ink(lin('woodDark'), { rx: 4 })) + R(8, 118, 36, 14, ink(lin('woodDark'), { rx: 4 }));
        s += P('M-36 -66 Q0 -82 36 -66 L42 30 Q0 50 -42 30 Z', ink(lin(tunic)));
        s += P('M-40 -60 Q-52 -60 -56 -40 L-60 20 L-44 22 L-38 -24 Z', ink(lin(tunic)));
        s += R(-42, 10, 84, 12, ink(lin('leather'))) + R(-8, 8, 16, 16, ink(lin('gold'), { rx: 2 }));
        s += P('M38 -60 Q56 -58 60 -36 L66 4 L50 8 L44 -28 Z', ink(lin(tunic)));
        s += C(58, 10, 10, ink(lin('skin'))) + C(-52, 26, 9, ink(lin('skin')));
        s += G(parts.sword(), { transform: 'translate(60 18) rotate(150) scale(.55)' });
        s += P('M-14 -84 L14 -84 L12 -70 L-12 -70 Z', ink(lin('skin')));
        s += C(0, -104, 24, ink(lin('skin')));
        s += P('M-24 -106 C-26 -132 24 -138 26 -108 C18 -120 -8 -124 -24 -106 Z', ink(lin(o.hair || 'woodDark')));
        s += E(8, -104, 2.5, 3.5, { fill: OL }) + E(-6, -104, 2.5, 3.5, { fill: OL });
        s += P('M-36 -70 Q0 -60 36 -70 L34 -60 Q0 -52 -34 -60 Z', ink(lin(cape)));
        return s;
    };
    parts.beast = (o = {}) => {   // Ghathag-like predator, side view, leaping right
        const fur = o.fur || 'darkfur', eye = o.eye || '#ffd23a';
        let s = '';
        const far = d => P(d, ink(lin(fur))) + shade(d, .38);
        // far legs (behind the body)
        s += far('M-120 -16 C-150 6 -160 40 -172 62 L-204 82 L-196 96 L-160 80 C-140 62 -118 40 -92 16 Z');
        s += far('M84 -10 C112 14 142 34 172 44 L206 46 L204 60 L168 62 C132 56 100 40 68 22 Z');
        // tail with a tuft
        s += P('M-146 -36 C-184 -56 -204 -96 -232 -104 C-214 -82 -200 -50 -156 -8 Z', ink(lin(fur)));
        s += P('M-232 -104 L-252 -118 L-238 -96 L-258 -96 L-226 -86 Z', ink(lin(fur)));
        // body: deep chest, tucked waist, heavy haunch
        const body = 'M-156 -34 C-156 -74 -114 -88 -62 -80 C-20 -76 24 -96 76 -102 C126 -106 158 -84 162 -52 C166 -20 146 12 114 28 C84 42 44 36 12 30 C-28 26 -70 36 -112 28 C-144 22 -158 0 -156 -34 Z';
        s += P(body, ink(lin(fur)));
        s += shade('M-152 -4 C-138 24 -76 34 -30 28 C20 22 70 44 114 28 C140 16 158 -6 162 -40 C162 -4 150 20 120 34 C80 50 30 42 -10 38 C-60 40 -120 40 -150 14 Z', .3);
        s += hi('M-140 -54 C-120 -80 -70 -84 -40 -80 C0 -82 40 -98 80 -100 C40 -90 0 -74 -40 -70 C-80 -70 -120 -66 -140 -54 Z', .18);
        // rib and muscle lines, fur flicks
        s += line('M10 -60 Q20 -20 6 16 M34 -66 Q46 -24 32 18 M58 -72 Q70 -30 58 14', '#000', 2.5, .25);
        for (let i = 0; i < 9; i++) s += line(`M${-130 + i * 30} ${-76 + (i % 3) * 4 - (i > 5 ? 16 : 0)} q8 -4 14 -12`, '#000', 2.5, .3);
        // mane along the neck and shoulders
        s += P('M70 -98 L78 -136 L96 -104 L108 -146 L122 -106 L140 -142 L146 -104 L166 -130 L162 -86 Z', ink(lin(fur)));
        // near hind leg: thick haunch, long shin, paw
        s += P('M-150 -40 C-112 -60 -62 -40 -64 4 C-66 34 -86 52 -108 66 L-150 96 L-182 104 L-178 118 L-140 116 L-94 84 C-66 64 -46 40 -50 4 C-54 -36 -100 -58 -150 -40 Z', ink(lin(fur)));
        s += hi('M-136 -42 C-104 -54 -74 -40 -70 -12 C-84 -36 -110 -42 -136 -42 Z', .2);
        // near front leg: shoulder, forearm reaching forward, paw
        s += P('M58 -60 C92 -70 124 -40 118 -6 L152 22 L204 28 L208 42 L198 48 L150 46 L100 22 C78 8 52 -24 58 -60 Z', ink(lin(fur)));
        s += hi('M66 -58 C92 -64 116 -44 116 -18 C104 -40 88 -52 66 -58 Z', .2);
        // claws
        s += P('M-178 104 L-196 100 L-182 110 Z M-178 118 L-198 120 L-180 124 Z M204 28 L222 24 L208 34 Z M208 42 L226 44 L208 48 Z M206 46 L222 52 L204 58 Z', ink(lin('bone')));
        // head: long snout, jaws open
        s += P('M116 -94 C134 -136 188 -140 214 -116 L248 -106 C256 -102 254 -92 246 -90 L220 -84 L244 -64 C240 -56 228 -54 220 -58 L190 -70 C170 -62 140 -62 122 -72 Z', ink(lin(fur)));
        s += P('M220 -84 L244 -64 L220 -58 L190 -70 Z', { fill: '#5a0a12', class: 'o' });
        s += P('M222 -84 L226 -76 L230 -83 M232 -82 L236 -74 L240 -80 M196 -69 L200 -76 L204 -67 M208 -64 L212 -72 L216 -62', { fill: '#fff6e0', stroke: OL, strokeWidth: 1.5 });
        s += P('M170 -126 L176 -160 L192 -124 Z', ink(lin(fur))) + P('M156 -122 L156 -152 L172 -124 Z', ink(lin(fur))) + P('M174 -128 L178 -150 L186 -128 Z', { fill: '#3a1c20' });
        s += C(246, -100, 3, { fill: '#000' });
        s += hi('M130 -110 C150 -130 186 -132 206 -118 C180 -122 152 -118 134 -100 Z', .22);
        s += G(E(198, -108, 9, 5, { fill: eye, transform: 'rotate(-10 198 -108)' }), { filter: 'url(#f-glow)' }) + E(200, -108, 2.5, 4, { fill: '#000' });
        s += line('M184 -118 L212 -114', '#000', 3, .6);
        return s;
    };
    parts.minion = (o = {}) => {
        const mat = o.mat || 'imp';
        let s = P('M-60 -20 C-90 0 -100 40 -96 60 L-80 56 C-80 30 -70 10 -54 0 Z M60 -20 C90 0 100 40 96 60 L80 56 C80 30 70 10 54 0 Z', ink(lin(mat)));
        s += P('M-96 60 L-110 76 M-90 62 L-96 82 M-82 58 L-80 78 M96 60 L110 76 M90 62 L96 82 M82 58 L80 78', { fill: 'none', stroke: '#efe4c8', strokeWidth: 4, strokeLinecap: 'round' });
        s += P('M-40 80 L-46 126 L-24 126 L-20 80 Z M20 80 L24 126 L46 126 L40 80 Z', ink(lin(mat)));
        s += P('M0 -40 C52 -40 66 0 60 40 C56 70 36 90 0 90 C-36 90 -56 70 -60 40 C-66 0 -52 -40 0 -40 Z', ink(lin(mat)));
        s += shade('M30 -36 C60 -20 66 20 60 40 C56 70 36 90 0 90 C30 80 46 54 46 20 C46 -6 40 -24 30 -36 Z', .25);
        s += P('M0 -110 C40 -110 56 -84 54 -60 C52 -40 34 -28 0 -28 C-34 -28 -52 -40 -54 -60 C-56 -84 -40 -110 0 -110 Z', ink(lin(mat)));
        s += P('M-40 -96 L-64 -140 L-26 -106 Z M40 -96 L64 -140 L26 -106 Z', ink(lin('bone')));
        s += P('M-52 -70 L-84 -84 L-54 -58 Z M52 -70 L84 -84 L54 -58 Z', ink(lin(mat)));
        s += G(E(-20, -70, 10, 6, { fill: o.eye || '#ffd23a', transform: 'rotate(14 -20 -70)' }) + E(20, -70, 10, 6, { fill: o.eye || '#ffd23a', transform: 'rotate(-14 20 -70)' }), { filter: 'url(#f-glow)' }) + C(-19, -70, 2.5, { fill: '#000' }) + C(19, -70, 2.5, { fill: '#000' });
        s += P('M-28 -46 Q0 -30 28 -46 Q0 -38 -28 -46 Z', { fill: '#1a0608', class: 'o' }) + P('M-20 -42 L-16 -34 L-12 -40 M12 -40 L16 -34 L20 -42', { fill: '#fff6e0', stroke: OL, strokeWidth: 1 });
        s += hi('M-40 -96 C-24 -106 0 -108 14 -104 C-6 -100 -24 -92 -36 -80 Z', .2);
        return s;
    };
    parts.tentacle = (o = {}) => {
        const mat = o.mat || 'tentacle';
        let s = P('M-30 150 C-60 60 -10 10 20 -40 C40 -74 30 -120 -10 -150 C40 -140 64 -96 54 -50 C44 0 10 40 20 150 Z', ink(lin(mat)));
        s += shade('M20 150 C10 40 44 0 54 -50 C58 -70 56 -90 50 -104 C60 -80 60 -50 50 -20 C36 20 26 60 34 150 Z', .25);
        for (const [x, y, k] of [[10, 100, 10], [2, 66, 9], [4, 32, 8.5], [18, 0, 8], [32, -32, 7], [38, -64, 6], [30, -94, 5], [16, -120, 4]]) s += E(x + 14, y, k, k * .7, ink('#e8c8ff')) + E(x + 14, y, k * .45, k * .3, { fill: '#7a3aa8' });
        s += hi('M-24 140 C-50 60 -6 14 20 -30 C-4 20 -34 60 -14 140 Z', .18);
        return s;
    };
    parts.blob = (o = {}) => {
        let s = P('M-140 80 C-160 30 -130 -20 -96 -40 C-90 -100 -30 -130 20 -120 C80 -110 120 -60 116 -20 C150 0 164 50 140 84 C80 104 -80 104 -140 80 Z', ink(rad('ooze')));
        s += P('M-100 88 Q-96 120 -86 124 Q-76 120 -80 88 Z M40 92 Q44 130 56 132 Q66 128 62 92 Z', ink(rad('ooze')));
        s += hi('M-90 -36 C-80 -86 -30 -112 12 -108 C-30 -98 -60 -70 -70 -30 Z', .45) + C(60, -60, 9, { fill: '#fff', opacity: .6 });
        s += C(-40, 30, 12, { fill: '#2a6a10', opacity: .4 }) + C(30, 50, 8, { fill: '#2a6a10', opacity: .4 }) + C(80, 20, 6, { fill: '#2a6a10', opacity: .4 });
        if (o.eyes !== false) s += E(-30, -30, 18, 22, ink('#fffbe8')) + E(34, -34, 18, 22, ink('#fffbe8')) + C(-26, -26, 9, { fill: '#0a1e04' }) + C(38, -30, 9, { fill: '#0a1e04' }) + C(-30, -32, 3, { fill: '#fff' }) + C(34, -36, 3, { fill: '#fff' });
        return s;
    };
    parts.hide = () => {   // armoured hide: spined ridge over rows of bevelled scale plates
        let s = P('M-180 120 C-170 -20 -90 -90 0 -96 C90 -90 170 -20 180 120 Z', ink(lin('darkfur')));
        for (const [x, y] of [[-120, -30], [-60, -74], [0, -90], [60, -74], [120, -30]]) s += P(`M${x - 14} ${y + 14} L${x} ${y - 46} L${x + 14} ${y + 14} Z`, ink(lin('bone')));
        const rows = [[96, 9, 22], [62, 8, 22], [28, 7, 22], [-6, 5, 22], [-38, 3, 21]];
        for (const [y, n, r] of rows) for (let i = 0; i < n; i++) {
            const x = (i - (n - 1) / 2) * r * 1.7;
            s += P(`M${x - r} ${y} Q${x - r} ${y + r * 1.3} ${x} ${y + r * 1.5} Q${x + r} ${y + r * 1.3} ${x + r} ${y} Q${x} ${y - r * .6} ${x - r} ${y} Z`, ink(lin('shell'))) + hi(`M${x - r * .7} ${y + 2} Q${x} ${y - r * .3} ${x + r * .7} ${y + 2} Q${x} ${y + r * .2} ${x - r * .7} ${y + 2} Z`, .35);
        }
        return s;
    };
    parts.eye = () => {
        let s = P('M-160 0 Q0 -130 160 0 Q0 130 -160 0 Z', ink(lin('imp')));
        s += P('M-130 0 Q0 -96 130 0 Q0 96 -130 0 Z', ink(rad('sclera')));
        for (const d of ['M-120 -6 Q-90 -14 -76 -6 Q-90 -20 -100 -30', 'M-118 10 Q-96 16 -80 8', 'M120 -6 Q92 -16 76 -4', 'M116 14 Q96 24 80 10 Q94 28 100 36']) s += line(d, '#c0303a', 2, .7);
        s += C(0, 0, 58, ink(rad('iris')));
        for (let i = 0; i < 18; i++) { const a = i / 18 * Math.PI * 2; s += line(`M${(Math.cos(a) * 18).toFixed(1)} ${(Math.sin(a) * 18).toFixed(1)} L${(Math.cos(a) * 54).toFixed(1)} ${(Math.sin(a) * 54).toFixed(1)}`, '#7a1a04', 2, .45); }
        s += P('M0 -50 Q16 0 0 50 Q-16 0 0 -50 Z', { fill: '#050202' });
        s += E(-22, -24, 14, 9, { fill: '#fff', opacity: .85, transform: 'rotate(-30 -22 -24)' });
        s += P('M-160 0 Q0 -130 160 0 Q0 -100 -160 0 Z', ink(lin('imp'))) + P('M-160 0 Q0 130 160 0 Q0 106 -160 0 Z', ink(lin('imp')));
        return s;
    };
    parts.meteor = (o = {}) => {
        const [d, u] = grad([[0, '#ffe8a0', .95], [.3, '#ff8a2a', .7], [1, '#a02a04', 0]], 0, 0, 1, 1);
        let s = d + P('M-30 -26 L-230 -226 L-170 -250 L-10 -40 Z', { fill: u, filter: 'url(#f-glow)' });
        s += C(0, 0, 48, { fill: '#ff8030', opacity: .5, filter: 'url(#f-blur8)' });
        s += P('M-36 -20 C-40 -40 -20 -46 0 -44 C24 -44 40 -30 38 -6 C36 20 20 38 -4 38 C-26 36 -42 16 -36 -20 Z', ink(rad('rock')));
        s += C(10, 6, 8, { fill: '#000', opacity: .35 }) + C(-14, 18, 6, { fill: '#000', opacity: .3 }) + P('M-36 -20 C-40 -40 -20 -46 0 -44 C-16 -38 -28 -28 -30 -10 Z', { fill: '#ffb050', opacity: .8 });
        return s;
    };
    parts.hawk = () => {
        let s = '';
        const feather = (x, y, a, l) => P(`M${x} ${y} l${(Math.cos(a) * l).toFixed(1)} ${(Math.sin(a) * l).toFixed(1)} l${(Math.cos(a + 1.7) * 12).toFixed(1)} ${(Math.sin(a + 1.7) * 12).toFixed(1)} Z`, ink(lin('feather')));
        for (const side of [-1, 1]) {
            const g = [];
            g.push(P('M0 -20 C40 -70 110 -96 170 -90 C150 -60 120 -30 80 -10 C50 4 20 6 0 10 Z', ink(lin('feather'))));
            for (let i = 0; i < 6; i++) g.push(P(`M${110 + i * 10} ${-80 + i * 12} L${172 + i * 4} ${-96 + i * 24} L${150 + i * 2} ${-64 + i * 20} Z`, ink(lin('woodDark'))));
            g.push(P('M20 0 C60 -30 100 -40 140 -50 L130 -38 C96 -26 60 -10 30 8 Z', { fill: '#000', opacity: .25 }));
            g.push(hi('M10 -24 C50 -66 110 -88 160 -88 C110 -78 60 -56 24 -20 Z', .25));
            s += G(g.join(''), { transform: side < 0 ? 'scale(-1 1)' : '' });
        }
        s += P('M-26 20 L0 90 L26 20 Z', ink(lin('feather'))) + P('M-34 70 L0 120 L34 70 L16 66 L0 94 L-16 66 Z', ink(lin('woodDark')));
        s += P('M-28 -30 C-30 -50 -16 -60 0 -60 C16 -60 30 -50 28 -30 L26 30 C18 50 -18 50 -26 30 Z', ink(lin('feather')));
        s += P('M-16 -20 C-10 -26 10 -26 16 -20 L14 30 C8 40 -8 40 -14 30 Z', ink(lin('paper')));
        for (const [x, y] of [[-6, -6], [6, 4], [-4, 16], [6, 24]]) s += P(`M${x - 3} ${y} l3 4 l3 -4`, { fill: 'none', stroke: '#73441a', strokeWidth: 2 });
        s += P('M-22 -58 C-22 -84 22 -84 24 -58 L30 -50 L40 -46 L32 -40 L22 -38 C10 -34 -16 -36 -22 -58 Z', ink(lin('feather')));
        s += P('M24 -54 L44 -46 L36 -36 L26 -40 Z', ink(lin('gold'))) + P('M36 -36 L44 -46 L40 -36 Z', { fill: '#3a2410' });
        s += G(C(10, -60, 5, { fill: '#ffb31a' }), { filter: 'url(#f-glow)' }) + C(11, -60, 2, { fill: '#000' }) + line('M2 -66 L22 -64', '#2a1606', 3);
        return s;
    };

    // place a part: K.put('sword', x, y, rot, scale, {flip, opts, shadow:true, glow:'#color'})
    function put(name, x, y, rot = 0, sc = 1, o = {}) {
        const inner = parts[name](o.opts || {});
        const f = o.glow ? '' : (o.shadow === false ? '' : 'url(#f-shadow)');
        let s = G(inner, { transform: T(x, y, rot, sc, o.flip), filter: f || null, opacity: o.opacity });
        if (o.glow) s = glowAt(x, y, 120 * sc, o.glow, .55) + G(inner, { transform: T(x, y, rot, sc, o.flip), filter: 'url(#f-shadow)', opacity: o.opacity });
        return s;
    }

    // ---------- the frame ----------
    function svg(body, pal) {
        return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">` +
            `<style>.o{stroke:${OL};stroke-width:3;stroke-linejoin:round;stroke-linecap:round;vector-effect:non-scaling-stroke}</style>` +
            defs() + body +
            R(0, 0, W, H, { fill: 'url(#r-vignette)' }) + `</svg>`;
    }

    root.CardKit = { W, H, PAL, BG, parts, put, svg, rng, hash, P, C, E, R, G, T, line, hi, shade, ink, lin, rad, grad,
        flame, fire, sparks, motes, burst, slash, rings, speedLines, smoke, cracks, runeCircle, drops, puddle, bubbles, bolt, swirl, groundShadow, glowAt, godrays, moon, clouds, stars };
    if (typeof module !== 'undefined') module.exports = root.CardKit;
})(typeof window !== 'undefined' ? window : globalThis);
