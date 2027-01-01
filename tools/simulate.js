// Heroes vs Monster — rules simulator.
//
//   node tools/simulate.js [games per monster] [rules]
//   node tools/simulate.js 200 current
//   node tools/simulate.js 200 landing=strike,brace=fix,aim=1,grid=1,obj=2d6
//
// Rule switches (comma separated): flee=current|paid|none  landing=kill|strike
//   nocard=Name/Name (drop cards)  seed=N
//   seven=next|now  aoe=flat|falloff|gradient  hand=N  obj=2d6  sight=+N
//   goal=N  grid=+N (extra grid rolls)  ramp=2-4-6 (+1 grid roll / Fog move at each)  own=drop  aim=1 (every monster aims one axis)  down=N
//   only=id-id (monsters to run)  set=combat.attack:6+stats.sight:7+blast:1@1/2@4 (test overrides)  aimAt=N (first meteor steers from N◆)
//   table=1 (the cardboard rules proposed in docs/tabletop-review.md)  careful=1 (heroes end turns indoors when they can)
//   team=front|back  and the parts of table=1 one by one: cols=N rows=N bld=N (board), reach1=1 (one distance rule: diagonals
//   are 1 step for everyone), doors=1 (a door is a normal step and blocks attacks like sight), clear=1 (pieces don't block sight),
//   track=1 (every threshold sits on 2/4/6), minions=N (pieces in the box), minmove=N (each minion moves N free), monmove=N,
//   objdie=N, clock=N (monster wins after N rounds), deck=1 (small decks), mdraw=N (extra monster cards per turn)
// Prints win rates, per-game numbers and every edge case it ran into.
// Plays full games with simple bots on random 36x24 city boards built from the
// game's own prefab buildings, using the game's own hero/monster data. Its main
// job is to COUNT situations the written rules don't settle (edge cases), and to
// compare rule variants. Cards are modelled by name (bot policies below).
'use strict';
const fs = require('fs'), vm = require('vm'), path = require('path');
const ROOT = path.join(__dirname, '..');
const HEROES = JSON.parse(fs.readFileSync(ROOT + '/data/heroes.json', 'utf8'));
const MONSTERS = JSON.parse(fs.readFileSync(ROOT + '/data/monsters.json', 'utf8'));
const CARDS = JSON.parse(fs.readFileSync(ROOT + '/data/cards.json', 'utf8'));
const COLORS = JSON.parse(fs.readFileSync(ROOT + '/data/colors.json', 'utf8'));   // per-colour hero quirks
const quirk = h => (h && COLORS[h.color]) || {};
// the small decks of table=1: name -> copies (signature cards are added on top)
const SMALL = {
    White: { 'Boots +4': 3, 'Focus': 3, 'Whetstone': 3, 'Flank': 2, 'Shield Bash': 2, 'Cleave': 2, 'Brace': 4, 'Riposte': 2, 'Last Stand': 2, 'Bodyguard': 3, 'Sidestep': 3, 'First Aid': 4, 'Revive': 3, 'Smoke Bomb': 2, 'Blink': 2, 'HideOut': 2, 'Distraction': 3, 'Beacon': 2, 'Counter Spell': 2, 'Scavenge': 3 },
    Black: { 'Empowered': 3, 'Savage Blow': 2, 'Thick Hide': 2, 'Retaliate': 2, 'Summon X Minions': 4, 'Creeping Death': 2, 'Surprise Attack': 3, 'Ambush': 3, 'Relentless': 2, 'Crush Forward': 2, 'Wall of Bone': 2, 'Lock and Key': 2, 'Mind Fog': 2, 'Terrify': 2, 'Scatter': 2, 'Snare': 2 },
};
// rule switches the board helpers need; set once per run
const GL = {};
const TH = n => !GL.track ? n : n <= 2 ? 2 : n <= 4 ? 4 : 6;   // track=1: every objective threshold moves to 2, 4 or 6
const TEAMS = { front: { RED: 'paladin', YELLOW: 'hunter', BLUE: 'wizard', GREEN: 'thief', PURPLE: 'druid' }, back: { RED: 'barbarian', YELLOW: 'scout', BLUE: 'enchantress', GREEN: 'ranger', PURPLE: 'cleric' } };
function buildDeck(name, monId) { const p = [];
    if (GL.deck) { Object.entries(SMALL[name]).forEach(([n, k]) => { if (!CARDS.some(c => c.name === n)) throw new Error('no such card: ' + n); for (let i = 0; i < k; i++) p.push(n); }); CARDS.filter(c => c.deck === name && c.monster && c.monster === monId).forEach(c => { for (let i = 0; i < (c.copies || 1); i++) p.push(c.name); }); return p; }
    CARDS.filter(c => c.deck === name && (!c.monster || c.monster === monId)).forEach(c => { for (let i = 0; i < (c.copies || 1); i++) p.push(c.name); }); return p; }
vm.runInThisContext(fs.readFileSync(ROOT + '/js/prefabs.js', 'utf8') + ';globalThis.__PB = PREFAB_BUILDINGS;');
const PREFABS = globalThis.__PB;

// ---------- rng ----------
let seed = 12345;
function rnd() { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }
const d = n => 1 + Math.floor(rnd() * n);
const pick = a => a[Math.floor(rnd() * a.length)];
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ---------- combat dice ----------
const rollPool = (n, reroll) => { let sk = 0, sh = 0; for (let i = 0; i < n; i++) { let f = d(6); if (f === 6 && reroll) f = d(6); if (f <= 3) sk++; else if (f <= 5) sh++; } return { sk, sh }; };   // reroll: Lucky Charm re-rolls blanks once

// ---------- board ----------
let COLS = 36, ROWS = 24;
const K = (x, y) => x + ',' + y;
function makeBoard(nBuildings) {
    const edges = {}, indoor = new Set(), occupiedFoot = new Set();
    const placed = [];
    let tries = 0;
    while (placed.length < nBuildings && tries++ < 2000) {
        const p = pick(PREFABS);
        const x0 = 1 + Math.floor(rnd() * (COLS - p.width - 2)), y0 = 1 + Math.floor(rnd() * (ROWS - p.height - 2));
        let ok = true;   // keep a 1-square street around every building so doors stay open
        for (let y = y0 - 1; y <= y0 + p.height && ok; y++) for (let x = x0 - 1; x <= x0 + p.width && ok; x++) if (occupiedFoot.has(K(x, y))) ok = false;
        if (!ok) continue;
        for (let y = y0; y < y0 + p.height; y++) for (let x = x0; x < x0 + p.width; x++) occupiedFoot.add(K(x, y));
        Object.keys(p.floors).forEach(k => { const [x, y] = k.split(',').map(Number); indoor.add(K(x + x0, y + y0)); });
        Object.keys(p.edges).forEach(k => {
            const [x, y] = k.split(',').map(Number), e = p.edges[k], kk = K(x + x0, y + y0);
            edges[kk] = edges[kk] || { top: 0, left: 0 };
            edges[kk].top = Math.max(edges[kk].top, e.top || 0); edges[kk].left = Math.max(edges[kk].left, e.left || 0);
        });
        placed.push({ id: p.id, x0, y0 });
    }
    return { edges, indoor, placed };
}
// edge value between two orthogonal neighbours (0 open, 1 wall, 2 door)
function edgeBetween(B, x, y, nx, ny) {
    if (nx === x + 1) return (B.edges[K(nx, y)] || {}).left || 0;
    if (nx === x - 1) return (B.edges[K(x, y)] || {}).left || 0;
    if (ny === y + 1) return (B.edges[K(x, ny)] || {}).top || 0;
    if (ny === y - 1) return (B.edges[K(x, y)] || {}).top || 0;
    return 0;
}
const inB = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
const cheb = (a, b) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));

// line of sight — a port of renderer.losBlocked (walls AND doors block; objects in between block)
function losBlocked(B, x0, y0, x1, y1, occ) {
    if (x0 === x1 && y0 === y1) return false;
    const be = (key, side) => { const e = B.edges[key]; return !!(e && e[side] >= 1); };
    const ax = x0 + .5, ay = y0 + .5, bx = x1 + .5, by = y1 + .5, dx = bx - ax, dy = by - ay;
    if (dx !== 0) { const lo = Math.min(ax, bx), hi = Math.max(ax, bx); for (let gx = Math.ceil(lo); gx <= Math.floor(hi); gx++) { if (gx <= lo || gx >= hi) continue; const t = (gx - ax) / dx, row = Math.floor(ay + dy * t); if (be(K(gx, row), 'left')) return true; } }
    if (dy !== 0) { const lo = Math.min(ay, by), hi = Math.max(ay, by); for (let gy = Math.ceil(lo); gy <= Math.floor(hi); gy++) { if (gy <= lo || gy >= hi) continue; const t = (gy - ay) / dy, col = Math.floor(ax + dx * t); if (be(K(col, gy), 'top')) return true; } }
    const n = Math.ceil(Math.hypot(dx, dy) * 3) + 1;
    for (let i = 1; i < n; i++) { const t = i / n, cx = Math.floor(ax + dx * t), cy = Math.floor(ay + dy * t); if ((cx === x0 && cy === y0) || (cx === x1 && cy === y1)) continue; if (occ.has(K(cx, cy))) return true; }
    return false;
}
// does a straight line between two cells cross any wall/door? (for "attacks through walls")
function crossesWall(B, a, b) { return losBlocked(B, a.x, a.y, b.x, b.y, new Set()); }
// attacks: only WALLS block (doors are open doorways; pieces don't block an attack)
function wallBlocks(B, a, b) {
    const W = { edges: {} }; Object.keys(B.edges).forEach(k => { const e = B.edges[k]; W.edges[k] = { top: e.top === 1 || (GL.doors && e.top) ? 1 : 0, left: e.left === 1 || (GL.doors && e.left) ? 1 : 0 }; });
    return losBlocked(W, a.x, a.y, b.x, b.y, new Set());
}

// movement cost map (Dijkstra; each step 1, crossing a door = +1 for entering/leaving a building)
// opts: diag, noDoors (Ghathag/Fog can't pass doors), block (Set of cells), throughWalls
function costMap(B, sx, sy, opts) {
    const dist = new Map([[K(sx, sy), 0]]);
    const buckets = [[[sx, sy]]];
    const dirs = (opts.diag || GL.reach1) ? [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] : [[1, 0], [-1, 0], [0, 1], [0, -1]];
    const maxC = opts.max == null ? 999 : opts.max;
    for (let c = 0; c < buckets.length && c <= maxC; c++) {
        const b = buckets[c]; if (!b) continue;
        for (const [x, y] of b) {
            if (dist.get(K(x, y)) !== c) continue;
            for (const [dx, dy] of dirs) {
                const nx = x + dx, ny = y + dy; if (!inB(nx, ny)) continue;
                let extra = 0, ok = true;
                const step = (ax, ay, bx2, by2) => { const e = edgeBetween(B, ax, ay, bx2, by2); if (e === 1 && !opts.throughWalls) return -1; if (e === 2) { if (opts.noDoors) return -1; return GL.doors ? 0 : 1; } return 0; };
                if (dx && dy) {   // diagonal: either L route clear
                    const r1a = step(x, y, nx, y), r1b = r1a < 0 ? -1 : step(nx, y, nx, ny);
                    const r2a = step(x, y, x, ny), r2b = r2a < 0 ? -1 : step(x, ny, nx, ny);
                    const r1 = (r1a < 0 || r1b < 0) ? null : r1a + r1b, r2 = (r2a < 0 || r2b < 0) ? null : r2a + r2b;
                    if (r1 == null && r2 == null) ok = false; else extra = Math.min(r1 == null ? 9 : r1, r2 == null ? 9 : r2);
                } else { const s = step(x, y, nx, ny); if (s < 0) ok = false; else extra = s; }
                if (!ok) continue;
                const nk = K(nx, ny);
                if (opts.block && opts.block.has(nk) && !(opts.target && opts.target === nk)) continue;
                const nc = c + 1 + extra;
                if (nc > maxC) continue;
                if (!dist.has(nk) || dist.get(nk) > nc) { dist.set(nk, nc); (buckets[nc] = buckets[nc] || []).push([nx, ny]); }
            }
        }
    }
    return dist;
}

// ---------- game ----------
const lad = (base, ladder, L, key) => { let v = base; (ladder || []).forEach(s => { if (L >= TH(s.at)) v = s[key]; }); return v; };

function newGame(monId, opt) {
    const B = makeBoard(opt.buildings || 9);
    const mon = JSON.parse(JSON.stringify(MONSTERS.find(m => m.id === monId)));
    const R = opt.rule || {};
    if (R.table && monId === 'ghathag') mon.stats.sight = 4;
    if (R.table && monId === 'oblex') mon.combat.attack = 4;
    if (R.sightPlus && mon.stats.sight && monId !== 'thefog') mon.stats.sight += R.sightPlus;
    (R.set || []).forEach(([path, v]) => {   // test overrides: blast:1@1/2@4  or  combat.attack:5
        if (path === 'blast') { mon.combat.blastLadder = v.split('/').map(s => { const [r, at] = s.split('@').map(Number); return { at, radius: r }; }); return; }
        const ks = path.split('.'); let o = mon; ks.slice(0, -1).forEach(k => { o = o[k]; }); o[ks[ks.length - 1]] = Number(v);
    });
    const colors = ['RED', 'YELLOW', 'GREEN', 'BLUE', 'PURPLE'];
    const heroes = colors.map(c => {
        const opts = HEROES.filter(h => h.color === c); const h = opt.heroPick ? opts.find(o => o.id === opt.heroPick[c]) || pick(opts) : pick(opts);
        return { id: h.id, name: h.name, color: c, ch: h, hp: h.stats.life, max: h.stats.life, x: 0, y: 0, dead: false, grave: 0, revivedThisRound: false };
    });
    const g = { B, mon, monId, heroes, L: 0, goal: 8, objs: [], minions: [], barriers: [], clone: null, M: { x: 0, y: 0 }, turn: 0, log: [], E: opt.E, opt,
        fired: new Set(), fogNoWork: false, over: null,
        W: { draw: shuffle(buildDeck('White')), discard: [] }, Bk: { draw: shuffle(buildDeck('Black', monId)), discard: [] }, mhand: [] };
    heroes.forEach(h => { h.hand = []; h.mods = {}; });
    if (R.nocard) { g.Bk.draw = g.Bk.draw.filter(n => !R.nocard.includes(n)); g.W.draw = g.W.draw.filter(n => !R.nocard.includes(n)); }   // nocard=A/B: drop cards (A/B tests)
    // the monster starts holding 2 of its signature cards
    for (let i = 0; i < 2; i++) { const k = g.Bk.draw.findIndex(n => CARDS.some(c => c.name === n && c.monster)); if (k >= 0) g.mhand.push(g.Bk.draw.splice(k, 1)[0]); }
    // heroes: a starting platform (2x3) on a random free outdoor spot
    const free = (x, y) => inB(x, y) && !occupied(g, x, y);
    let sx, sy; do { sx = 2 + Math.floor(rnd() * (COLS - 6)); sy = 2 + Math.floor(rnd() * (ROWS - 5)); } while (B.indoor.has(K(sx, sy)));
    const spots = []; for (let dy = 0; dy < 2; dy++) for (let dx = 0; dx < 3; dx++) spots.push([sx + dx, sy + dy]);
    heroes.forEach((h, i) => { h.x = spots[i][0]; h.y = spots[i][1]; });
    // objectives: monster spreads 8 dice far from the heroes and from each other
    g.goal = R.goal || 8;
    for (let i = 0; i < g.goal; i++) {
        let best = null, bs = -1;
        for (let t = 0; t < 40; t++) {
            const x = Math.floor(rnd() * COLS), y = Math.floor(rnd() * ROWS); if (!free(x, y)) continue;
            const s = Math.min(...heroes.map(h => cheb(h, { x, y })), ...g.objs.map(o => cheb(o, { x, y }) * 1.5));
            if (s > bs) { bs = s; best = { x, y }; }
        }
        g.objs.push({ x: best.x, y: best.y, v: R.obj2d6 ? d(6) + d(6) : d(R.objdie || 6), worked: false });
    }
    // monster starts on a grid roll
    let mx, my; do { mx = Math.floor(rnd() * COLS); my = Math.floor(rnd() * ROWS); } while (!free(mx, my) || (mon.combat.buildingsSafe || monId === 'ghathag') && B.indoor.has(K(mx, my)));
    g.M = { x: mx, y: my };
    return g;
}
function occupied(g, x, y, except) {
    const k = K(x, y);
    if (g.heroes.some(h => h !== except && h.x === x && h.y === y)) return 'hero';   // living or grave
    if (g.objs.some(o => o.x === x && o.y === y)) return 'objective';
    if (g.minions.some(m => m !== except && m.x === x && m.y === y)) return 'minion';
    if (g.barriers.some(b => b !== except && b.x === x && b.y === y)) return 'barrier';
    if (g.M && g.M !== except && g.M.x === x && g.M.y === y) return 'monster';
    if (g.clone && g.clone !== except && g.clone.x === x && g.clone.y === y) return 'clone';
    return null;
}
function occSet(g, opts) {   // cells whose objects break line of sight (graves don't)
    const s = new Set();
    g.heroes.forEach(h => { if (!h.dead) s.add(K(h.x, h.y)); });
    g.objs.forEach(o => s.add(K(o.x, o.y)));
    g.minions.forEach(m => s.add(K(m.x, m.y)));
    g.barriers.forEach(b => s.add(K(b.x, b.y)));
    if (opts && opts.withMonster) { s.add(K(g.M.x, g.M.y)); if (g.clone) s.add(K(g.clone.x, g.clone.y)); }
    return s;
}
function moveBlock(g, mover) {   // what a piece can't walk through
    const s = new Set();
    g.objs.forEach(o => s.add(K(o.x, o.y)));
    g.minions.forEach(m => { if (m !== mover) s.add(K(m.x, m.y)); });
    g.barriers.forEach(b => s.add(K(b.x, b.y)));
    g.heroes.forEach(h => { if (h.dead && h !== mover) s.add(K(h.x, h.y)); });   // gravestones are objects
    if (mover && mover.kind === 'hero') { s.add(K(g.M.x, g.M.y)); if (g.clone) s.add(K(g.clone.x, g.clone.y)); }
    else g.heroes.forEach(h => { if (!h.dead) s.add(K(h.x, h.y)); });
    return s;
}
const E = (g, key, info) => { g.E[key] = (g.E[key] || 0) + 1; if (info && (!g.E._ex[key] || g.E._ex[key].length < 3)) (g.E._ex[key] = g.E._ex[key] || []).push(info); };
const living = g => g.heroes.filter(h => !h.dead);

function killHero(g, h, why) {
    if (h.dead) return;
    h.dead = true; h.hp = 0; h.grave = d(h.ch.stats.a1); g.S.deaths++; g.S['death_' + why] = (g.S['death_' + why] || 0) + 1;
    const down = g.heroes.filter(x => x.dead).length;
    if (down >= (g.rule.down || 3) && !g.over) g.over = 'monster';
}
// Last Stand (free): a hit that would drop you to 0 leaves you at 1
function lastStandOr(g, h, why) {
    if (h.hand && h.hand.includes('Last Stand') && useCard(g, h, 'Last Stand')) { h.hp = 1; g.S.lastStands++; return; }
    killHero(g, h, why);
}
// one fight: attacker pool vs defender pool; returns {toDef, toAtk, spare}
function fight(atkN, atkBaseSk, atkBaseSh, defN, defBaseSh, o) {
    const a = rollPool(atkN, o && o.ar), dd = rollPool(defN, o && o.dr);
    const askulls = a.sk + atkBaseSk, ashields = a.sh + atkBaseSh, dsk = dd.sk, dsh = dd.sh + defBaseSh;
    return { toDef: Math.max(0, askulls - dsh), toAtk: Math.max(0, dsk - ashields), spare: Math.max(0, dsh - askulls) };
}
// push a monster piece n squares straight away from `from`; rules: stops at walls and pieces
function push(g, P, from, n, who) {
    if (n <= 0) return 0;
    let dx = Math.sign(P.x - from.x), dy = Math.sign(P.y - from.y); if (!dx && !dy) dx = 1;
    let moved = 0, naiveMoved = 0, nx0 = P.x, ny0 = P.y;
    for (let i = 0; i < n; i++) { const tx = nx0 + dx, ty = ny0 + dy; if (!inB(tx, ty)) break; nx0 = tx; ny0 = ty; naiveMoved++; }
    for (let i = 0; i < n; i++) {
        const tx = P.x + dx, ty = P.y + dy;
        if (!inB(tx, ty)) { E(g, 'push_offboard'); break; }
        // a diagonal push: blocked if both L routes are walled
        const wall = (ax, ay, bx, by) => edgeBetween(g.B, ax, ay, bx, by);
        let blockedBy = null;
        if (dx && dy) {
            const r1 = Math.max(wall(P.x, P.y, tx, P.y), wall(tx, P.y, tx, ty)), r2 = Math.max(wall(P.x, P.y, P.x, ty), wall(P.x, ty, tx, ty));
            if (r1 && r2) blockedBy = Math.min(r1, r2) === 2 ? 'door' : 'wall';
        } else { const w = wall(P.x, P.y, tx, ty); if (w) blockedBy = w === 2 ? 'door' : 'wall'; }
        if (blockedBy) { E(g, 'push_stopped_by_' + blockedBy); break; }   // rules: pushes stop at walls AND doors
        const o = occupied(g, tx, ty, P); if (o) { E(g, 'push_stopped_by_' + o); break; }
        P.x = tx; P.y = ty; moved++;
    }
    if (naiveMoved !== moved) E(g, 'app_push_differs_from_rules');   // the app's pushAway ignores walls and pieces
    return moved;
}

// ---------- cards ----------
function drawFrom(D) { if (!D.draw.length) { D.draw = shuffle(D.discard); D.discard = []; } return D.draw.pop(); }
function heroDraw(g, h, n) {
    for (let i = 0; i < (n || 1); i++) {
        const c = drawFrom(g.W); if (!c) return;
        if (c === 'Corrupted Potion') { g.W.discard.push(c); monsterDraw(g, 1); continue; }
        if (c === 'empty') { g.W.discard.push(c); continue; }
        h.hand.push(c);
        while (h.hand.length > Math.max(g.rule.handLimit || 5, quirk(h).handLimit || 0)) { g.W.discard.push(h.hand.shift()); g.S.handDiscards++; }
    }
}
function monsterDraw(g, n) { for (let i = 0; i < n; i++) { const c = drawFrom(g.Bk); if (c) g.mhand.push(c); } while (g.mhand.length > 10) g.Bk.discard.push(g.mhand.shift()); }
function useCard(g, h, name) { const i = h.hand.indexOf(name); if (i < 0) return false; h.hand.splice(i, 1); g.W.discard.push(name); g.S.heroCards++; return true; }
function useM(g, name) { const i = g.mhand.indexOf(name); if (i < 0) return false; g.mhand.splice(i, 1); g.Bk.discard.push(name); g.S.monCards++; g.S['mc_' + name] = (g.S['mc_' + name] || 0) + 1; return true; }

// ---------- hero turn ----------
function heroTurn(g, h, plan) {
    const ch = h.ch, L = g.L, rule = g.rule;
    h.mods.iron = 0; h.mods.smoke = false; h.snared = false;   // "until your next turn" effects end now
    if (h.mods.paralyzed) { h.mods.paralyzed = false; g.S.paralyzedTurns++; return; }
    let A = h.revivedThisRound ? 0 : d(ch.stats.a1) + (L >= TH(7) && ch.stats.ba ? d(ch.stats.ba) : 0);
    let Mv = d(ch.stats.m1) + (L >= TH(4) && ch.stats.bm ? d(ch.stats.bm) : 0);
    if (h.mods.curseA || h.mods.curseM) { A = Math.max(0, A - (h.mods.curseA || 0)); Mv = Math.max(0, Mv - (h.mods.curseM || 0)); h.mods.curseA = h.mods.curseM = 0; }
    if (h.revivedThisRound && h.hand.length) E(g, 'revived_hero_holds_cards_but_cannot_play');
    // --- play cards (bot): revive first, then heals, then roll boosts, then protection
    const pay = c => { if (c > A) return false; A -= c; return true; };
    if (!h.revivedThisRound) {
        const deadAlly = g.heroes.find(x => x.dead);
        if (deadAlly && h.hand.includes('Revive') && A >= 3 && cheb(h, deadAlly) === 1) { pay(3); useCard(g, h, 'Revive'); deadAlly.dead = false; deadAlly.hp = Math.min(4, deadAlly.max); deadAlly.revivedThisRound = true; g.S.cardRevives++; }
        if (h.max - h.hp >= 3 && h.hand.includes('First Aid') && pay(1)) { useCard(g, h, 'First Aid'); h.hp = Math.min(h.max, h.hp + 3); }
        if (h.max - h.hp >= 2 && h.hand.includes('Second Wind') && pay(2)) { useCard(g, h, 'Second Wind'); h.hp = Math.min(h.max, h.hp + 2); heroDraw(g, h, 1); }
        if (h.hand.includes('Scavenge') && pay(1)) { useCard(g, h, 'Scavenge'); heroDraw(g, h, 2); }
        for (const [n, c, a, m] of GL.deck ? [['Focus', 0, 2, 0], ['Boots +4', 0, 0, 4]] : [['Focus', 1, 3, 0], ['SpellBook +2', 1, 2, 0], ['Aggressive Sprint', 0, 2, 2], ['Boots +6', 2, 0, 6], ['Boots +4', 1, 0, 4], ['Boots +2', 0, 0, 2]])
            while (h.hand.includes(n) && A >= c) { pay(c); useCard(g, h, n); A += a; Mv += m; }
    }
    if (ch.id === 'cleric') { /* both dice count as actions or movement */ }
    if (ch.id === 'scout' && Mv >= 5 && A < 3) { /* 5֍: spend a movement roll as an action */ }
    g.S.heroActions += A; g.S.heroTurns++;
    const reach = ch.combat.reach || 1, diag = h.color === 'GREEN';
    const atkN = ch.combat.attack, rangedBonus = ch.combat.rangedAttack || 0, rangedFrom = ch.combat.rangedFrom || 1;
    const spendMove = (c) => { // pay movement cost from M first then A
        const fromM = Math.min(Mv, c); Mv -= fromM; A -= (c - fromM);
    };
    const walkTo = (targetCells, budget) => {   // move as close as possible toward the best target cell
        const cm = costMap(g.B, h.x, h.y, { diag, block: moveBlock(g, h), max: 60 });
        let best = null, bc = Infinity;
        targetCells.forEach(([x, y]) => { const c = cm.get(K(x, y)); if (c != null && c < bc && !occupied(g, x, y, h)) { bc = c; best = [x, y]; } });
        if (!best) return { reached: false, unreachable: true };
        if (bc <= budget) { spendMove(bc); h.x = best[0]; h.y = best[1]; return { reached: true }; }
        // walk partway: furthest cell on the way within budget (greedy: the reachable cell closest to target)
        let pb = null, pd = Infinity;
        cm.forEach((c, k) => { if (c > budget) return; const [x, y] = k.split(',').map(Number); if (occupied(g, x, y, h)) return; const dd = Math.abs(x - best[0]) + Math.abs(y - best[1]); if (dd < pd) { pd = dd; pb = [x, y, c]; } });
        if (rule.careful) {   // a careful player stops indoors when that costs no more than 4 squares of progress
            let ib = null, id2 = Infinity;
            cm.forEach((c, k) => { if (c > budget || !g.B.indoor.has(k)) return; const [x, y] = k.split(',').map(Number); if (occupied(g, x, y, h)) return; const dd = Math.abs(x - best[0]) + Math.abs(y - best[1]); if (dd < id2) { id2 = dd; ib = [x, y, c]; } });
            if (ib && id2 <= pd + 4) pb = ib;
        }
        if (pb) { spendMove(pb[2]); h.x = pb[0]; h.y = pb[1]; }
        return { reached: false };
    };
    const attack = (T, isMonster, free) => {   // one attack, 1 action
        if (!free) A -= 1; g.S.heroAttacks++;
        if (wallBlocks(g.B, h, T)) E(g, 'BUG_hero_attacked_through_a_wall');
        const dist = cheb(h, T);
        let n = atkN + (dist > rangedFrom ? rangedBonus : 0);
        let defN = isMonster ? (T === g.clone ? g.mon.combat.defense : g.mon.combat.defense) : (T.def || 0);
        // ☼ attack cards (own turn, paid from actions) and free ones
        const card = (name, cost) => { if (A < cost || !h.hand.includes(name)) return false; A -= cost; useCard(g, h, name); g.S['hc_' + name] = (g.S['hc_' + name] || 0) + 1; return true; };
        if (living(g).some(o => o !== h && cheb(o, T) === 1) && (isMonster || T.hp > 2) && card('Flank', 1)) n += 3;
        let shove = 0, cleave = false, ar = false;
        if (isMonster && defN >= 2 && card('Sunder', 1)) defN = Math.max(0, defN - 2);
        if (isMonster && card('Shield Bash', 1)) shove = 2;
        if (isMonster && card('Lucky Charm', 0)) ar = true;
        const others = () => g.minions.concat(g.barriers).filter(m => m !== T && cheb(h, m) <= reach && !wallBlocks(g.B, h, m));
        if (!isMonster && others().length && card('Cleave', 1)) cleave = true;
        const tReach = isMonster ? (g.mon.combat.reach || 1) : (T.reach || 1);
        let anyRange = false;   // Retaliate: the monster hits back from beyond its reach
        if (isMonster && dist > tReach && g.mhand.includes('Retaliate') && useM(g, 'Retaliate')) anyRange = true;
        const r = fight(n, 0, ch.combat.baseShield || 0, defN, 0, { ar });
        if (isMonster && T === g.M && g.M.mirror) { g.M.mirror = false; r.toDef = 0; g.S.mirrorMisses++; }   // Mirror Image
        if ((dist <= tReach || anyRange) && r.toAtk > 0) { h.hp -= r.toAtk; g.S.counterWounds += r.toAtk; if (h.hp <= 0) lastStandOr(g, h, 'counter'); }
        if (isMonster) { g.S.pushes += push(g, T, h, r.toDef + (r.toDef > 0 ? shove : 0)); }
        else { T.hp -= r.toDef; if (T.hp <= 0) {
            if (T.barrier) g.barriers = g.barriers.filter(b => b !== T); else g.minions = g.minions.filter(m => m !== T); g.S.minionsKilled++;
            if (!T.barrier && g.mhand.includes('Absorb') && useM(g, 'Absorb')) { const [x, y] = freeNear(g, g.M); g.minions.push(Object.assign({}, T, { x, y, hp: 1 })); }
            if (g.mhand.includes('Spite') && useM(g, 'Spite')) { h.hp -= 1; if (h.hp <= 0) lastStandOr(g, h, 'spite'); }
            if (cleave && !h.dead) { const o2 = others()[0]; if (o2) attack(o2, false, true); }
        } }
    };
    const adjCells = (o) => { const c = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const x = o.x + dx, y = o.y + dy; if (inB(x, y)) c.push([x, y]); } return c; };
    const canWork = (o) => cheb(h, o) === 1 && !losBlocked(g.B, h.x, h.y, o.x, o.y, new Set()) && Math.max(Math.abs(h.x - o.x), Math.abs(h.y - o.y)) === 1;
    const guarded = (o) => g.monId === 'oblex' && g.minions.some(m => !m.barrier && cheb(m, o) <= 1);
    const inFog = () => g.monId === 'thefog' && g.fogNoWork && cheb(h, g.M) <= lad(1, g.mon.combat.reachLadder, L, 'reach') && !g.B.indoor.has(K(h.x, h.y));

    // 1) revive a fallen ally if there are 2 down, or one down and close
    const dead = g.heroes.filter(x => x.dead);
    if (dead.length && plan.reviver === h) {
        const gr = dead.sort((a, b) => a.grave - b.grave)[0];
        const r = walkTo(adjCells(gr).filter(([x, y]) => !losBlocked(g.B, x, y, gr.x, gr.y, new Set())), Mv + Math.max(0, A - 1));
        if (r.reached && A > 0) {
            const mult = quirk(h).reviveMult || 1, use = Math.min(A, Math.ceil(gr.grave / mult)); gr.grave -= use * mult; A -= use; g.S.reviveActions += use;
            if (gr.grave <= 0) { gr.dead = false; gr.hp = Math.min(4, gr.max); gr.revivedThisRound = true; g.S.revives++; }
        }
    }
    // 2) go work the nearest objective
    let tries = 0;
    while ((A > 0 || Mv > 0) && g.objs.length && tries++ < 4) {
        const cm = costMap(g.B, h.x, h.y, { diag, block: moveBlock(g, h), max: 80 });
        let best = null, bc = Infinity;
        g.objs.forEach(o => adjCells(o).forEach(([x, y]) => {
            const c = cm.get(K(x, y)); if (c == null || occupied(g, x, y, h)) return;
            if (losBlocked(g.B, x, y, o.x, o.y, new Set())) return;
            if (c < bc) { bc = c; best = { o, x, y }; }
        }));
        if (!best) { E(g, 'hero_cannot_reach_any_objective'); break; }
        if (bc > 0 && h.snared) break;   // Snare: movement over this turn
        if (bc > 0) { const r = walkTo([[best.x, best.y]], Mv + A); if (!r.reached) break;
            if (g.mhand.includes('Snare') && best.o.v > A && useM(g, 'Snare')) { h.snared = true; Mv = 0; } }
        const o = best.o;
        // clear guards first (Oblex)
        let gt = 0;
        while (guarded(o) && A > 0 && gt++ < 12) {
            const m = g.minions.filter(m => !m.barrier && cheb(m, o) <= 1).sort((a, b) => cheb(h, a) - cheb(h, b))[0];
            if (cheb(h, m) <= reach && !wallBlocks(g.B, h, m)) attack(m, false); else { const r = walkTo(adjCells(m), Math.min(Mv + A - 1, 3)); if (!r.reached) break; }
            if (h.dead) return;
        }
        if (guarded(o)) { E(g, 'objective_guarded_hero_stuck'); break; }
        if (inFog()) { E(g, 'fog_blocks_objective_work'); break; }
        if (A <= 0) break;
        if (!canWork(o)) break;
        // Misdirection (Wyht, free): slide the objective up to 2 squares away as the hero starts
        if (g.mhand.includes('Misdirection') && useM(g, 'Misdirection')) {
            let bb = null, bs = -1;
            for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const x = o.x + dx, y = o.y + dy; if (!inB(x, y) || occupied(g, x, y) || losBlocked(g.B, o.x, o.y, x, y, new Set())) continue; const sc = cheb(h, { x, y }); if (sc > bs) { bs = sc; bb = [x, y]; } }
            if (bb) { o.x = bb[0]; o.y = bb[1]; g.S.misdirections++; }
            continue;
        }
        const use = Math.min(A, o.v); o.v -= use; A -= use; o.worked = true; g.S.objActions += use;
        if (o.v <= 0) {
            g.objs = g.objs.filter(x => x !== o); g.L++; g.S.collected++;
            onObjective(g);
            if (g.L >= g.goal) { g.over = g.over || 'heroes'; return; }
        }
    }
    // Hunter's hawk: 2☼ summon; flies 5 free (over pieces, not walls) toward the nearest minion/barrier; 1☼ to attack
    if (ch.id === 'hunter' && !h.revivedThisRound) {
        if (!h.hawk && A >= 3 && (g.minions.length || g.barriers.length)) { A -= 2; const [x, y] = freeNear(g, h); h.hawk = { x, y, hp: g.L >= 5 ? 5 : 3, atk: g.L >= 5 ? 3 : 2 }; g.S.hawks++; }
        const w = h.hawk;
        if (w) {
            const foes = g.minions.concat(g.barriers).sort((a, b) => cheb(w, a) - cheb(w, b));
            const f = foes[0];
            if (f) {
                { let px = w.x, py = w.y, ex = w.x, ey = w.y;   // fly over pieces; land on the last empty cell reached
                  for (let st = 0; st < 5 && cheb({ x: px, y: py }, f) > 1; st++) { const nx = px + Math.sign(f.x - px), ny = py + Math.sign(f.y - py); if (wallBlocks(g.B, { x: px, y: py }, { x: nx, y: ny })) break; px = nx; py = ny; if (!occupied(g, px, py)) { ex = px; ey = py; } }
                  w.x = ex; w.y = ey; }
                if (cheb(w, f) <= 1 && A >= 1 && !wallBlocks(g.B, w, f)) {
                    A -= 1; const r = fight(w.atk, 0, 0, f.def || 0, 0);
                    if (r.toAtk > 0) { w.hp -= r.toAtk; if (w.hp <= 0) h.hawk = null; }
                    f.hp -= r.toDef; if (f.hp <= 0) { if (f.barrier) g.barriers = g.barriers.filter(b => b !== f); else g.minions = g.minions.filter(m => m !== f); g.S.minionsKilled++; g.S.hawkKills++; }
                }
            }
        }
    }
    // 3) leftover actions: hit a minion/barrier in reach, else shove the monster away
    let guard = 0;
    while (A > 0 && guard++ < 14) {
        const foes = g.minions.concat(g.barriers).filter(m => cheb(h, m) <= reach && !wallBlocks(g.B, h, m));
        if (g.minions.concat(g.barriers).some(m => cheb(h, m) <= reach && wallBlocks(g.B, h, m))) E(g, 'attack_blocked_by_wall');
        if (foes.length) { attack(foes[0], false); if (h.dead) return; continue; }
        const mons = [g.M, g.clone].filter(Boolean).filter(m => cheb(h, m) <= reach && !wallBlocks(g.B, h, m));
        if (mons.length && (g.mon.combat.defense === 0 || cheb(h, mons[0]) > (g.mon.combat.reach || 1))) { attack(mons[0], true); if (h.dead) return; continue; }
        break;
    }
    if (A >= 6 && g.objs.length === 0) E(g, 'actions_left_with_nothing_to_do');
    if (A >= 8) g.S.bigLeftover++;
    // protection for the monster's turn
    if (!h.revivedThisRound) {
        if (h.hand.includes('Iron Skin') && A >= 1) { A -= 1; useCard(g, h, 'Iron Skin'); h.mods.iron = 1; }
        if (h.hp <= 3 && h.hand.includes('Smoke Bomb') && A >= 2) { A -= 2; useCard(g, h, 'Smoke Bomb'); h.mods.smoke = true; }
    }
    if (rule.careful && !h.dead && A + Mv > 0 && !g.B.indoor.has(K(h.x, h.y)) && !g.objs.some(o => o.worked && cheb(h, o) <= 1)) {   // ...and uses spare steps to get indoors
        let ib = null, ic = Infinity;
        costMap(g.B, h.x, h.y, { diag, block: moveBlock(g, h), max: A + Mv }).forEach((c, k) => { const [x, y] = k.split(',').map(Number); if (g.B.indoor.has(k) && c < ic && !occupied(g, x, y, h)) { ic = c; ib = [x, y]; } });
        if (ib) { h.x = ib[0]; h.y = ib[1]; }
    }
    // Paladin: end beside an ally → +2 life
    if (ch.id === 'paladin' && living(g).some(o => o !== h && cheb(o, h) === 1)) h.hp = Math.min(h.max, h.hp + 2);
    // Cleric: 4☼ restore 3 to a hurt ally (no range in the text)
    if (ch.id === 'cleric' && A >= 4) { const t = living(g).filter(o => o.max - o.hp >= 3)[0]; if (t) { t.hp = Math.min(t.max, t.hp + 3); g.S.heals++; } }
}

function onObjective(g) {
    const L = g.L, id = g.monId;
    const once = (tag, fn) => { if (!g.fired.has(tag)) { g.fired.add(tag); fn(); } };
    if (id === 'thefog') {
        if (L >= TH(2)) once('fog2', () => { g.fogNoWork = true; });
        if (L >= TH(7)) once('fog7', () => { g.pending7 = true; if (g.rule.seven === 'now') resolveSeven(g); });
    }
    if (id === 'wyhtthetrickster') {
        if (L >= TH(1)) once('w1', () => { addObjective(g); g.goal++; });
        if (L >= TH(3)) once('w3', () => { g.objs.forEach(o => { relocate(g, o, true); }); E(g, 'wyht_relocates_all_objectives_incl_partly_worked'); });
        if (L >= TH(5)) once('w5', () => { addObjective(g); g.goal++; });
        if (L >= TH(7)) once('w7', () => { g.pending7 = true; if (g.rule.seven === 'now') resolveSeven(g); });
    }
    if (id === 'oblex') {
        [[1, 2], [3, 3], [5, 4]].forEach(([at, n]) => { if (L >= TH(at)) once('o' + at, () => { for (let i = 0; i < n; i++) summon(g); }); });
        if (L >= TH(7)) once('o7', () => { const n = g.minions.length; for (let i = 0; i < n; i++) summon(g); g.S.maxMinions = Math.max(g.S.maxMinions, g.minions.length); });
    }
    if (id === 'ghathag') {
        if (L >= TH(5)) once('g5', () => { placeBarrier(g); placeBarrier(g); });
        if (L >= TH(7)) once('g7', () => { const n = g.barriers.length; g.S.barriersToMinions = Math.max(g.S.barriersToMinions, n); g.barriers.forEach(b => g.minions.push({ x: b.x, y: b.y, hp: d(4), atk: 2, def: 1, reach: 1 })); g.barriers = []; });
    }
    if (id === 'maraurnzol') {
        if (L >= 6) once('m6', () => { const c = freeNear(g, g.M); g.clone = { x: c[0], y: c[1] }; });
    }
}
function resolveSeven(g) {
    if (!g.pending7) return; g.pending7 = false;
    const id = g.monId, deadBefore = g.heroes.filter(h => h.dead).length;
    const exposed = living(g).filter(h => !g.B.indoor.has(K(h.x, h.y)));
    if (id === 'thefog') exposed.slice(0, 2).forEach(h => killHero(g, h, 'seven'));
    if (id === 'wyhtthetrickster') { const t = living(g)[0]; if (t) killHero(g, t, 'seven'); }
    g.S.sevenFired++;
    if (g.over === 'monster') { g.S.sevenWins++; E(g, 'seven_diamond_kill_wins_the_game_' + id, 'dead before: ' + deadBefore); }
}
function summonNear(g, p) { if (noMinionsLeft(g)) return; const [x, y] = freeNear(g, p); const L = g.L; g.minions.push({ x, y, hp: 4, atk: 2, def: 1, reach: 1 }); g.S.maxMinions = Math.max(g.S.maxMinions, g.minions.length); }
function minionPhase(g, budget, rule) {
    let mp = GL.minmove ? 999 : budget;   // minmove=N: every minion moves N for free
    for (const mi of g.minions.slice()) {
        if (g.over || mp <= 0) break;
        const t = living(g).filter(h => !h.mods.smoke).sort((a, b) => cheb(a, mi) - cheb(b, mi))[0]; if (!t) break;
        if (cheb(mi, t) > mi.reach) { const before = { x: mi.x, y: mi.y }; moveToward(g, mi, GL.minmove ? GL.minmove + (g.tb.hive || 0) : Math.min(mp, 6), {}); mp -= Math.max(1, Math.abs(mi.x - before.x) + Math.abs(mi.y - before.y)); }
        const tt = living(g).filter(h => !h.mods.smoke && cheb(h, mi) <= mi.reach && !wallBlocks(g.B, h, mi))[0];
        if (tt) monsterStrike(g, mi, tt, mi.atk, 'minion', rule);
    }
}
function freeNear(g, p) { for (let r = 1; r < 6; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const x = p.x + dx, y = p.y + dy; if (inB(x, y) && !occupied(g, x, y)) return [x, y]; } return [p.x, p.y]; }
function gridCell(g, avoidIndoor) { let x, y, n = 0; do { x = Math.floor(rnd() * COLS); y = Math.floor(rnd() * ROWS); } while ((occupied(g, x, y) || (avoidIndoor && g.B.indoor.has(K(x, y)))) && n++ < 200); return [x, y]; }
function addObjective(g) { const [x, y] = gridCell(g); g.objs.push({ x, y, v: d(6) }); }
function relocate(g, o, random, within) {
    if (o.worked) E(g, 'relocated_objective_was_partly_worked');
    if (random) { const [x, y] = gridCell(g); o.x = x; o.y = y; return; }
    // chosen: as far from every hero as possible
    let best = null, bs = -1;
    for (let t = 0; t < 60; t++) { let [x, y] = gridCell(g);
        if (within) { x = Math.max(0, Math.min(COLS - 1, o.x + Math.floor(rnd() * (2 * within + 1)) - within)); y = Math.max(0, Math.min(ROWS - 1, o.y + Math.floor(rnd() * (2 * within + 1)) - within)); }
        const s = Math.min(...living(g).map(h => cheb(h, { x, y }))); if (s > bs) { bs = s; best = [x, y]; } }
    o.x = best[0]; o.y = best[1];
}
const noMinionsLeft = g => GL.minions && g.minions.length >= GL.minions;
function summon(g) {   if (noMinionsLeft(g)) return;   // minions placed randomly (grid roll)
    const x = Math.floor(rnd() * COLS), y = Math.floor(rnd() * ROWS);
    const o = occupied(g, x, y);
    if (o === 'hero' && g.heroes.some(h => !h.dead && h.x === x && h.y === y)) E(g, 'minion_summoned_onto_a_hero');
    else if (o) E(g, 'minion_summoned_onto_' + o);
    if (g.B.indoor.has(K(x, y))) E(g, 'minion_summoned_inside_a_building');
    const [fx, fy] = o ? freeNear(g, { x, y }) : [x, y];
    const L = g.L, atk = 2 + (L >= 4 ? 1 : 0) + (L >= 7 ? 1 : 0), reach = 1 + (L >= 6 ? 1 : 0);
    g.minions.push({ x: fx, y: fy, hp: d(g.rule.mhp || 4), atk, def: 1, reach });
    g.S.maxMinions = Math.max(g.S.maxMinions, g.minions.length);
}
function placeBarrier(g) {   // Ghathag: drop a barrier on a door square next to the most heroes (bot: block a doorway near heroes)
    const hp = 2 + (g.L >= 4 ? 2 : 0) + (g.L >= 7 ? 2 : 0);
    const [x, y] = freeNear(g, living(g)[0] || g.M);
    g.barriers.push({ x, y, hp, max: hp, barrier: true, def: 0, reach: 1 });
    g.S.maxBarriers = Math.max(g.S.maxBarriers, g.barriers.length);
}

// ---------- monster ----------
function monsterStrike(g, P, h, atkN, how, rule) {
    if (h.dead || h.mods.smoke) return;
    const ch = h.ch;
    if (g.B.indoor.has(K(h.x, h.y)) && (how === 'blast')) E(g, 'blast_hits_hero_inside_building');
    const isMon = (P === g.M || P === g.clone);
    let n = atkN + (isMon ? (g.tb.dice || 0) : (g.tb.minionDice || 0));
    let baseSk = isMon ? (g.tb.skulls || 0) : 0;
    if (rule.aoe === 'falloff' && (how === 'blast' || how === 'cloud')) n = Math.max(0, n - cheb(h, P));
    if (rule.aoe === 'gradient' && (how === 'blast' || how === 'cloud')) n = Math.max(0, n + 1 - cheb(h, P));
    let defN = ch.combat.defense - (h.mods.terrify || 0); h.mods.terrify = 0;
    if (how === 'cloud' && g.tb.smother) defN -= g.tb.smother;   // Smother (Fog)
    // FREE hero cards, played the moment the hero is Struck (before the dice)
    const threat = n + baseSk, scared = h.hp <= Math.ceil(threat / 2) + 1;
    if (scared && !h._bg) {   // Bodyguard: a sturdier ally next to you takes the fight
        const bg = living(g).find(o => o !== h && cheb(o, h) === 1 && !o.mods.smoke && o.hand.includes('Bodyguard') && o.hp >= h.hp + 3);
        if (bg) { useCard(g, bg, 'Bodyguard'); g.S.bodyguards++; bg._bg = true; monsterStrike(g, P, bg, atkN, how, rule); bg._bg = false; return; }
    }
    const free = name => h.hand.includes(name) && useCard(g, h, name) && ((g.S['hc_' + name] = (g.S['hc_' + name] || 0) + 1), true);
    let shMod = 0, dr = false, riposte = false;
    if ((scared || threat >= 3) && free('Brace')) defN += 2;
    if ((scared || threat >= 4) && free('Parry')) shMod += 1;
    if (scared && free('Lucky Charm')) dr = true;
    if (isMon && defN + shMod >= threat && free('Riposte')) riposte = true;
    const r = fight(n, baseSk, 0, Math.max(0, defN), (ch.combat.baseShield || 0) + (h.mods.iron || 0) + shMod, { dr });
    g.S.strikes++; g.S['strike_' + how] = (g.S['strike_' + how] || 0) + 1;
    h.hp -= r.toDef; g.S.wounds += r.toDef;
    if (g.fought.has(h)) g.S.followUpWounds += r.toDef; else g.fought.add(h);
    const walled = wallBlocks(g.B, h, P);
    if (r.toAtk > 0 && (cheb(h, P) <= (ch.combat.reach || 1) || quirk(h).counterAny) && !walled) { g.S.monsterPushedByCounter += push(g, P, h, r.toAtk); }
    if (riposte && r.toDef === 0 && !walled) { g.S.ripostePushes += push(g, P, h, 1); }
    if (h.hp <= 0) { lastStandOr(g, h, how); if (h.dead) return; }
    // FLEE
    const nimble = ((ch.combat.fleeMod || 0) < 0 || quirk(h).nimble) ? 1 : 0;
    let steps = r.spare + nimble;
    if (how === 'cloud' && g.tb.noFlee) steps = 0;   // Choking Mist (Fog)
    else if (steps < 2 && cheb(h, P) <= 2 && free('Sidestep')) steps += 2;
    g.S.fleeChances++; if (steps > 0) g.S.fleeWithSteps++;
    let paid = 0;
    if (rule.flee === 'paid' && !g.pendingThreat) g.pendingThreat = (hh) => { const dd = cheb(hh, P); return dd <= 2 ? 3 - dd : 0; };
    if (rule.flee === 'paid' && g.pendingThreat) {
        // buy extra steps (1 life each) if that gets out of the known follow-up threat
        const need = g.pendingThreat(h) - steps;
        if (need > 0 && need <= 2 && h.hp - need >= 2) { paid = need; }
    }
    if (rule.flee === 'none') { steps = 0; }
    const total = steps + paid;
    if (total > 0) {
        const before = { x: h.x, y: h.y };
        const cm = costMap(g.B, h.x, h.y, { diag: h.color === 'GREEN', block: moveBlock(g, h), max: total });
        let best = [h.x, h.y], bs = -1;
        cm.forEach((c, k) => { const [x, y] = k.split(',').map(Number); if (occupied(g, x, y, h)) return; const s = Math.min(cheb({ x, y }, g.M), g.clone ? cheb({ x, y }, g.clone) : 99) + (g.B.indoor.has(k) ? 3 : 0); if (s > bs) { bs = s; best = [x, y]; } });
        if (best[0] === before.x && best[1] === before.y && total > 0) E(g, 'flee_but_no_square_to_go');
        if (cm.size && [...cm.values()].some(c => c > 0) && crossesDoorPath(g, before, { x: best[0], y: best[1] })) E(g, 'flee_steps_through_a_door');
        h.x = best[0]; h.y = best[1];
        if (paid) { const realPaid = Math.min(paid, Math.max(0, cheb(h, before) - steps)); h.hp -= paid; g.S.paidFleeLife += paid; g.S.paidFleeUses++; }
        g.S.fleeSteps += cheb(h, before);
    }
}
function crossesDoorPath(g, a, b) { return g.B.indoor.has(K(a.x, a.y)) !== g.B.indoor.has(K(b.x, b.y)); }

function gridLanding(g, P, axisMode) {
    // axisMode: 'random' | 'x' (choose column) | 'choose'
    let x = Math.floor(rnd() * COLS), y = Math.floor(rnd() * ROWS);
    if (g.tb.surprise) {   // Surprise Attack: choose both
        g.tb.surprise = false;
        const tgt = living(g).filter(h => !h.mods.smoke);
        { let best = -1; for (const h of tgt) for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const cx = h.x + dx, cy = h.y + dy; if (!inB(cx, cy) || occupied(g, cx, cy, P)) continue; const s = sightTargets(g, { x: cx, y: cy }, g.mon.stats.sight || 5).length; if (s > best) { best = s; x = cx; y = cy; } } }
        P.x = x; P.y = y; g.S.gridRolls++;
        const hh = g.heroes.find(h => !h.dead && h.x === x && h.y === y);
        if (hh) { if (g.rule.landing === 'kill') killHero(g, hh, 'landing'); else { const c = freeNear(g, { x, y }); P.x = c[0]; P.y = c[1]; g.landedOn = hh; } }
        return;
    }
    if (g.tb.ambush) {   // Ambush: reroll, keep the landing that sees more heroes
        g.tb.ambush = false;
        const x2 = Math.floor(rnd() * COLS), y2 = Math.floor(rnd() * ROWS);
        if (sightTargets(g, { x: x2, y: y2 }, g.mon.stats.sight || 5).length > sightTargets(g, { x, y }, g.mon.stats.sight || 5).length) { x = x2; y = y2; }
    }
    if (axisMode === 'x' || axisMode === 'choose') {   // bot aims a column (or row) at the most heroes
        const L2 = living(g); const cols = {}, rows = {};
        L2.forEach(h => { cols[h.x] = (cols[h.x] || 0) + 1; rows[h.y] = (rows[h.y] || 0) + 1; });
        const bc = Object.entries(cols).sort((a, b) => b[1] - a[1])[0], br = Object.entries(rows).sort((a, b) => b[1] - a[1])[0];
        if (axisMode === 'x' || !br || (bc && bc[1] >= br[1])) x = Number(bc ? bc[0] : x); else y = Number(br[0]);
    }
    g.S.gridRolls++;
    const k = K(x, y);
    if (g.B.indoor.has(k)) { E(g, 'grid_lands_inside_building_' + g.monId); if (g.monId === 'ghathag') { const c = nearestOutdoor(g, x, y); x = c[0]; y = c[1]; } }
    const o = occupied(g, x, y, P);
    if (o === 'hero') {
        const h = g.heroes.find(h => h.x === x && h.y === y);
        if (h.dead) E(g, 'grid_lands_on_a_gravestone');
        else { E(g, 'grid_lands_on_a_living_hero'); if (g.rule.landing === 'kill') killHero(g, h, 'landing'); else g.landedOn = h; }
    } else if (o) E(g, 'grid_lands_on_' + o);
    if (o) { const c = freeNear(g, { x, y }); x = c[0]; y = c[1]; }
    P.x = x; P.y = y;
}
function nearestOutdoor(g, x, y) { for (let r = 1; r < 10; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) { const nx = x + dx, ny = y + dy; if (inB(nx, ny) && !g.B.indoor.has(K(nx, ny)) && !occupied(g, nx, ny)) return [nx, ny]; } return [x, y]; }

function sightTargets(g, P, sight) {
    const occ = occSet(g, { withMonster: true });
    return living(g).filter(h => !h.mods.smoke && cheb(h, P) <= sight && !losBlocked(g.B, P.x, P.y, h.x, h.y, GL.clear ? new Set() : occ));
}
function moveToward(g, P, budget, opts) {   // walk toward the nearest reachable living hero; returns spent
    const cm = costMap(g.B, P.x, P.y, { block: moveBlock(g, null), noDoors: opts.noDoors, max: budget + 40, throughWalls: opts.throughWalls });
    let best = null, bc = Infinity;
    living(g).forEach(h => { for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const x = h.x + dx, y = h.y + dy, c = cm.get(K(x, y)); if (c != null && c < bc && !occupied(g, x, y, P)) { bc = c; best = [x, y]; } } });
    if (!best) { E(g, 'monster_move_no_reachable_hero_' + g.monId); return; }
    if (bc <= budget) { P.x = best[0]; P.y = best[1]; return; }
    let pb = null, pd = Infinity;
    cm.forEach((c, k) => { if (c > budget) return; const [x, y] = k.split(',').map(Number); if (occupied(g, x, y, P)) return; const dd = Math.abs(x - best[0]) + Math.abs(y - best[1]); if (dd < pd) { pd = dd; pb = [x, y]; } });
    if (pb) { P.x = pb[0]; P.y = pb[1]; }
}

function monsterTurn(g, rule) {
    const m = g.mon, L = g.L, id = g.monId, c = m.combat, st = m.stats;
    g.heroes.forEach(h => h.revivedThisRound = false); g.fought = new Set();
    if (g.pending7) { resolveSeven(g); if (g.over) return; }
    // monster cards: draw, roll the monster die for ☼, play greedily
    // the monster's growth track (data: stats.gridRollsAt / movesAt); ramp=a-b-c replaces it for tests
    const ms = g.mon.stats, track = rule.ramp || ms.gridRollsAt || ms.movesAt || [];
    const ramp = track.filter(n => L >= n).length;
    g.tb = { extraGrid: (rule.gridPlus || 0) + (id === 'thefog' ? 0 : ramp), fogMoves: id === 'thefog' ? ramp : 0 };
    const every = rule.own === 'drop' ? 0 : (ms.gridRollsEvery || 0), perEvery = every ? Math.floor(L / every) : 0;
    monsterDraw(g, (id === 'wyhtthetrickster' ? 2 : 1) + (rule.mdraw || 0));
    let pool = d(6);
    g.M.mirror = false;   // Mirror Image lasts until the monster's next turn
    // COUNTER SPELL (free, any time): a hero cancels a big monster card as it is played
    const BIG = new Set(['Cataclysm', 'Frenzy', 'Overrun', 'Dark Ritual', 'Drowning Paralysis', 'Relentless', 'Meteor Shower', 'Smother', 'Spawn Pool', 'Pounce', 'Hive Mind', 'Choking Mist', 'Mirror Image']);
    const play = (n, c) => { if (pool >= c && useM(g, n)) { pool -= c;
        if (BIG.has(n)) { const cs = living(g).find(h => h.hand.includes('Counter Spell')); if (cs) { useCard(g, cs, 'Counter Spell'); g.S.counterSpells++; return false; } }
        return true; } return false; };
    const willGrid = id !== 'thefog';
    if (willGrid && g.mhand.includes('Surprise Attack')) { play('Surprise Attack', 0); g.tb.surprise = true; }
    if (g.mhand.includes('Empowered')) { play('Empowered', 0); g.tb.dice = (g.tb.dice || 0) + 2; }
    if (g.mhand.includes('Frenzy') && play('Frenzy', 2)) g.tb.dice = (g.tb.dice || 0) + 3;
    if (g.mhand.includes('Savage Blow') && play('Savage Blow', 1)) g.tb.skulls = 2;
    if (g.mhand.includes('Cataclysm') && pool >= 6) { play('Cataclysm', 6); g.tb.cataclysm = true; }
    if (g.mhand.includes('Overrun') && play('Overrun', 5)) g.tb.extraGrid += 1;
    if (willGrid && g.mhand.includes('Ambush') && play('Ambush', 2)) g.tb.ambush = true;
    if (g.mhand.includes('Drowning Paralysis') && play('Drowning Paralysis', 2)) { const t = living(g).sort((a, b) => b.ch.stats.a1 - a.ch.stats.a1)[0]; if (t) t.mods.paralyzed = true; }
    if (g.mhand.includes('Relentless') && play('Relentless', 3)) g.tb.extraMove = 1;
    if (g.mhand.includes('Scatter') && g.objs.length && play('Scatter', 2)) { const o = g.objs.slice().sort((a, b) => Math.min(...living(g).map(h => cheb(h, a))) - Math.min(...living(g).map(h => cheb(h, b))))[0]; relocate(g, o, true); }
    if (g.mhand.includes('Wall of Bone') && play('Wall of Bone', 2)) { placeBarrier(g); g.barriers[g.barriers.length - 1].hp = 2; E(g, 'wall_of_bone_is_2x1_but_barrier_rules_are_1_square'); }
    if (g.mhand.includes('Dark Ritual') && play('Dark Ritual', 4)) for (let i = 0; i < 3; i++) { summonNear(g, g.M); }
    if (g.mhand.includes('Summon 1 Minion')) { play('Summon 1 Minion', 0); summon(g); }
    if (g.mhand.includes('Lock and Key')) { play('Lock and Key', 0); E(g, 'lock_and_key_on_a_building_with_a_hero_inside'); }
    if (g.mhand.includes('Feeding Frenzy') && g.minions.length >= 2 && play('Feeding Frenzy', 2)) g.tb.minionDice = 1;
    if (g.mhand.includes('Terrify') && play('Terrify', 1)) { const t = living(g).sort((a, b) => a.hp - b.hp)[0]; if (t) t.mods.terrify = 2; }
    // ---- signature cards (only the active monster's are in its deck)
    if (g.mhand.includes('Meteor Shower') && play('Meteor Shower', 3)) g.tb.meteors = 2;
    if (g.mhand.includes('Flare') && play('Flare', 0)) g.tb.flare = 1;
    if (g.mhand.includes('Scorched Earth') && play('Scorched Earth', 1)) g.tb.scorch = true;
    if (g.mhand.includes('Smother') && play('Smother', 2)) g.tb.smother = 2;
    if (g.mhand.includes('Choking Mist') && play('Choking Mist', 1)) g.tb.noFlee = true;
    if (g.mhand.includes('Seep') && play('Seep', 0)) g.tb.seep = 2;
    if (g.mhand.includes('Pounce') && play('Pounce', 2)) { g.tb.pounce = 2; g.tb.dice = (g.tb.dice || 0) + 1; }
    if (g.mhand.includes('Maul') && play('Maul', 1)) g.tb.skulls = (g.tb.skulls || 0) + 2;
    if (g.mhand.includes('Blood Trail') && living(g).some(h => h.hp < h.max) && play('Blood Trail', 0)) g.tb.surprise = true;
    if (g.mhand.includes('Spawn Pool') && play('Spawn Pool', 2)) { summonNear(g, g.M); summonNear(g, g.M); }
    if (g.mhand.includes('Hive Mind') && g.minions.length >= 2 && play('Hive Mind', 1)) { g.tb.minionDice = (g.tb.minionDice || 0) + 1; g.tb.hive = 2; }
    if (g.mhand.includes('Mirror Image') && play('Mirror Image', 1)) g.M.mirror = true;
    if (g.mhand.includes('Pickpocket') && play('Pickpocket', 1)) { const t = living(g).filter(h => h.hand.length).sort((a, b) => b.hand.length - a.hand.length)[0]; if (t) { g.W.discard.push(t.hand.splice(Math.floor(rnd() * t.hand.length), 1)[0]); monsterDraw(g, 1); } }
    // X cards with what's left
    if (pool > 0 && g.mhand.includes('Deathly Fear')) { const x = Math.min(pool, 5); useM(g, 'Deathly Fear'); pool -= x; living(g).slice(0, x).forEach(h => { h.mods.curseA = (h.mods.curseA || 0) + 2; h.mods.curseM = (h.mods.curseM || 0) + 4; }); }
    if (pool > 0 && g.mhand.includes('Curse of Shadows')) { const x = pool; useM(g, 'Curse of Shadows'); pool = 0; const t = living(g)[0]; if (t) { t.mods.curseA = (t.mods.curseA || 0) + x + 1; t.mods.curseM = (t.mods.curseM || 0) + x + 1; } }
    if (pool > 0 && g.mhand.includes('Summon X Minions')) { const x = pool; useM(g, 'Summon X Minions'); pool = 0; for (let i = 0; i < x; i++) summon(g); }
    g.minionBudget = pool + (g.mhand.includes('Creeping Death') && useM(g, 'Creeping Death') ? 0 : 0);
    const strikeAll = (P, list, atk, how) => { if (how !== 'move') { g.S.landings++; if (!list.length) g.S.emptyLandings++; } list.forEach(h => { if (!g.over) monsterStrike(g, P, h, atk, how, rule); }); };
    if (g.tb.hive) g.minionBudget += g.tb.hive * g.minions.length;
    if (id !== 'oblex' && g.minions.length) { minionPhase(g, g.minionBudget, rule); if (g.over) return; }
    const landed = (P) => { if (g.landedOn && !g.landedOn.dead) { const h = g.landedOn; g.landedOn = null; E(g, 'landing_on_hero_becomes_a_strike'); monsterStrike(g, P, h, (g.mon.combat.attack || 2) + 2, 'landing', rule); } g.landedOn = null; };
    if (id === 'maraurnzol') {
        const rolls = 1 + perEvery + (L >= 7 ? 1 : 0) + (g.tb.extraGrid || 0);
        const blast0 = lad(0, c.blastLadder, L, 'radius');
        for (const P of [g.M, g.clone].filter(Boolean)) {
            for (let i = 0; i < (P === g.M ? rolls : 1); i++) {
                const steer = rule.aim || (P === g.M && i === 0 && (rule.aimAt != null ? L >= rule.aimAt : !!ms.steerFirst));   // first meteor: pick an axis
                gridLanding(g, P, steer ? 'choose' : 'random'); if (g.over) return; landed(P); if (g.over) return;
                const blast = blast0 + (g.tb.flare ? 1 : 0); g.tb.flare = 0;   // Flare: next blast +1 radius
                if (g.tb.scorch) { g.tb.scorch = false; living(g).filter(h => cheb(h, P) <= 1).forEach(h => { h.hp -= 1; g.S.wounds++; if (h.hp <= 0) lastStandOr(g, h, 'scorch'); }); if (g.over) return; }
                const seen = sightTargets(g, P, st.sight);
                const blasted = blast ? living(g).filter(h => cheb(h, P) <= blast) : [];
                blasted.forEach(h => { if (seen.includes(h)) E(g, 'hero_both_seen_and_in_blast'); });
                const set = [...new Set(seen.concat(blasted))];
                g.pendingThreat = (h) => 0;
                strikeAll(P, set, c.attack, blasted.length ? 'blast' : 'sight');
                if (g.over) return;
            }
        }
        for (let i = 0; i < (g.tb.meteors || 0); i++) {   // Meteor Shower: random landings, ⚔3, no blast
            gridLanding(g, g.M, 'random'); if (g.over) return; landed(g.M); if (g.over) return;
            strikeAll(g.M, sightTargets(g, g.M, st.sight), 3, 'sight'); if (g.over) return;
        }
        // move: distance unwritten — assume the monster die (d6), then weak melee strike
        E(g, 'monster_move_distance_unwritten_' + id);
        moveToward(g, g.M, GL.monmove || d(6), {}); const t = living(g).filter(h => cheb(h, g.M) <= 1 && !wallBlocks(g.B, h, g.M))[0];
        if (t) strikeAll(g.M, [t], c.moveAttack || 2, 'move');
    } else if (id === 'ghathag') {
        const atk = lad(c.attack, c.attackLadder, L, 'attack');
        for (let gi = 0; gi < (g.tb.extraGrid || 0); gi++) { gridLanding(g, g.M, rule.aim ? 'choose' : 'random'); if (g.over) return; landed(g.M); if (g.over) return; strikeAll(g.M, sightTargets(g, g.M, st.sight), atk, 'sight'); if (g.over) return; }
        gridLanding(g, g.M, (rule.aim || st.steerFirst) ? 'choose' : 'random'); if (g.over) return; landed(g.M); if (g.over) return;
        const stalk = (L >= 4 ? 5 : 3) + (g.tb.pounce || 0), moves = 1 + Math.floor(L / 4) + (g.tb.extraMove || 0);
        g.pendingThreat = (h) => {   // squares more the hero must get away to dodge the stalk
            const cm = costMap(g.B, g.M.x, g.M.y, { block: moveBlock(g, null), noDoors: true, max: stalk + 2 });
            if (g.B.indoor.has(K(h.x, h.y))) return 0;
            let near = 99; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const cc = cm.get(K(h.x + dx, h.y + dy)); if (cc != null) near = Math.min(near, cc); }
            return near <= stalk ? stalk - near + 1 : 0;
        };
        strikeAll(g.M, sightTargets(g, g.M, st.sight), atk, 'sight'); if (g.over) return;
        g.pendingThreat = null;
        for (let i = 0; i < moves; i++) {
            moveToward(g, g.M, stalk, { noDoors: true });
            const t = living(g).filter(h => cheb(h, g.M) <= 1 && !wallBlocks(g.B, h, g.M))[0]; if (t) strikeAll(g.M, [t], atk, 'move'); if (g.over) return;
        }
        if (L >= 3) placeBarrier(g);
    } else if (id === 'thefog') {
      for (let fm = 0; fm <= (g.tb.fogMoves || 0) && !g.over; fm++) {
        const reach = lad(1, c.reachLadder, L, 'reach');
        const mv = d(st.movementDie) + (L >= 3 ? d(4) : 0) + (st.moveFlat || 0) + (fm === 0 ? (g.tb.seep || 0) : 0);
        // creep to the reachable square whose cloud covers the most exposed heroes
        const cm = costMap(g.B, g.M.x, g.M.y, { block: moveBlock(g, null), noDoors: true, max: mv });
        let best = [g.M.x, g.M.y], bs = -1;
        cm.forEach((cc, k) => { const [x, y] = k.split(',').map(Number); if (occupied(g, x, y, g.M)) return; const n = living(g).filter(h => !g.B.indoor.has(K(h.x, h.y)) && cheb(h, { x, y }) <= reach).length; const s = n * 100 - Math.min(...living(g).map(h => cheb(h, { x, y }))); if (s > bs) { bs = s; best = [x, y]; } });
        g.M.x = best[0]; g.M.y = best[1];
        const inCloud = living(g).filter(h => cheb(h, g.M) <= reach && !g.B.indoor.has(K(h.x, h.y)));
        living(g).filter(h => cheb(h, g.M) <= reach && g.B.indoor.has(K(h.x, h.y))).forEach(() => E(g, 'fog_cloud_overlaps_a_building_hero_safe'));
        strikeAll(g.M, inCloud, c.attack, 'cloud');
      }
    } else if (id === 'oblex') {
        // ◆ summons each turn, minions move (monster die), then grid roll + own strike
        if (L >= TH(1)) for (let i = 0; i < 1 + (GL.track ? (L >= 4 ? 1 : 0) + (L >= 6 ? 1 : 0) : Math.floor(L / 3)); i++) summon(g);
        minionPhase(g, g.minionBudget + d(6) + (L >= 5 ? 2 * g.minions.length : 0), rule); if (g.over) return;
        for (let i = 0; i < 1 + (g.tb.extraGrid || 0); i++) { gridLanding(g, g.M, 'x'); if (g.over) return; landed(g.M); if (g.over) return;
        strikeAll(g.M, sightTargets(g, g.M, st.sight), c.attack, 'sight'); if (g.over) return; }
    } else if (id === 'wyhtthetrickster') {
        const rolls = 1 + perEvery + (g.tb.extraGrid || 0);
        for (let i = 0; i < rolls; i++) { gridLanding(g, g.M, 'choose'); if (g.over) return; landed(g.M); if (g.over) return; strikeAll(g.M, sightTargets(g, g.M, st.sight), c.attack, 'sight'); if (g.over) return; }
        if (L >= 2 && g.objs.length) {   // relocate the objective the heroes are closest to
            // wyht=guard: an objective with a hero next to it can't be moved; wyht=near6: moves at most 6 squares
            const pool = rule.wyht === 'guard' ? g.objs.filter(o => !living(g).some(h => cheb(h, o) <= 1)) : g.objs;
            const o = pool.slice().sort((a, b) => Math.min(...living(g).map(h => cheb(h, a))) - Math.min(...living(g).map(h => cheb(h, b))))[0];
            if (o) { relocate(g, o, false, rule.wyht === 'near6' ? 6 : 0); g.S.relocations++; }
        }
        if (L >= 7 && g.objs.length) { const o = g.objs[0]; if (o.v >= 6) E(g, 'wyht_plus1_on_a_six'); o.v = Math.min(6, o.v + 1); }
    }
}

// ---------- game loop ----------
function monsterTurnEnd(g, rule) {
    if (g.over || !g.tb || !g.tb.cataclysm) return;
    const sight = lad(g.mon.stats.sight || 1, g.mon.stats.sightLadder, g.L, 'sight');
    sightTargets(g, g.M, sight).forEach(h => { if (!g.over) monsterStrike(g, g.M, h, g.mon.combat.attack, 'cataclysm', rule); });
}
function play(monId, rule, opt) {
    const g = newGame(monId, Object.assign({ E: opt.E, rule }, opt));
    if (rule.table) rule = Object.assign({}, rule, { own: 'drop' }, ['maraurnzol', 'thefog', 'ghathag'].includes(monId) ? { ramp: [4, 6] } : {});   // these three grow at 4 and 6 only
    g.rule = rule; g.tb = {};
    g.S = { deaths: 0, revives: 0, reviveActions: 0, collected: 0, strikes: 0, wounds: 0, heroAttacks: 0, pushes: 0, counterWounds: 0, minionsKilled: 0,
        gridRolls: 0, followUpWounds: 0, handDiscards: 0, heroCards: 0, monCards: 0, paralyzedTurns: 0, braceWasted: 0, cardRevives: 0, fleeChances: 0, fleeWithSteps: 0, fleeSteps: 0, paidFleeLife: 0, paidFleeUses: 0, heroActions: 0, heroTurns: 0, objActions: 0,
        maxMinions: 0, maxBarriers: 0, barriersToMinions: 0, sevenFired: 0, sevenWins: 0, relocations: 0, heals: 0, monsterPushedByCounter: 0, bigLeftover: 0, maxDownAtOnce: 0,
        hawks: 0, hawkKills: 0, bodyguards: 0, lastStands: 0, ripostePushes: 0, counterSpells: 0, mirrorMisses: 0, misdirections: 0,
        landings: 0, emptyLandings: 0, turnsTaken: 0, walkOnly: 0, monTurns: 0, quietMon: 0 };
    for (g.turn = 1; g.turn <= (opt.maxTurns || 30) && !g.over; g.turn++) {
        // heroes' turn: the closest hero to a grave revives; others chase objectives (nearest-first order)
        const dead = g.heroes.filter(h => h.dead);
        const plan = {};
        if (dead.length) { const gr = dead[0]; plan.reviver = living(g).sort((a, b) => cheb(a, gr) - cheb(b, gr))[0]; }
        living(g).forEach(h => heroDraw(g, h, 1));
        if (g.L >= 2) living(g)[0] && heroDraw(g, living(g)[0], 0);
        for (const h of living(g).sort((a, b) => Math.min(...g.objs.map(o => cheb(a, o)), 99) - Math.min(...g.objs.map(o => cheb(b, o)), 99))) {
            if (g.over) break; if (h.dead) continue;
            const done = () => g.S.objActions + g.S.reviveActions + g.S.heroAttacks + g.S.heals, before = done();
            heroTurn(g, h, plan); g.S.turnsTaken++; if (done() === before) g.S.walkOnly++;
        }
        if (g.over) break;
        const hurt = g.S.strikes + g.S.deaths; monsterTurn(g, rule); monsterTurnEnd(g, rule);
        g.S.monTurns++; if (g.S.strikes + g.S.deaths === hurt) g.S.quietMon++;
        if (rule.clock && g.turn >= rule.clock && !g.over) g.over = 'monster';
        g.S.maxDownAtOnce = Math.max(g.S.maxDownAtOnce, g.heroes.filter(h => h.dead).length);
    }
    return { winner: g.over || 'timeout', turns: g.turn, S: g.S, L: g.L, goal: g.goal };
}

module.exports = { play, setSeed: s => { seed = s; }, MONSTERS, HEROES, fight, rollPool };

if (require.main === module) {
    const N = Number(process.argv[2] || 200);
    const TABLE = { cols: 20, rows: 20, bld: 5, reach1: 1, doors: 1, clear: 1, track: 1, minions: 8, minmove: 3, monmove: 3, objdie: 10, clock: 10, deck: 1, mdraw: 1 };   // docs/tabletop-review.md
    const NUM = Object.keys(TABLE).concat('table', 'careful');
    const ruleName = process.argv[3] || 'current';
    // rule string: comma list, e.g. "current" or "flee=paid,landing=strike,brace=fix,seven=now,aoe=falloff"
    const rule = { flee: 'current', landing: 'kill', braceFix: false, seven: 'next', aoe: 'flat', wyht: 'guard' };   // wyht=free: old unguarded relocation
    ruleName.split(',').forEach(kv => { const [k, v] = kv.split('='); if (k === 'flee') rule.flee = v; if (k === 'landing') rule.landing = v; if (k === 'brace') rule.braceFix = v === 'fix'; if (k === 'seven') rule.seven = v; if (k === 'aoe') rule.aoe = v; if (k === 'hand') rule.handLimit = Number(v); if (k === 'obj') rule.obj2d6 = v === '2d6'; if (k === 'sight') rule.sightPlus = Number(v); if (k === 'goal') rule.goal = Number(v); if (k === 'grid') rule.gridPlus = Number(v); if (k === 'aim') rule.aim = v === '1'; if (k === 'down') rule.down = Number(v); if (k === 'ramp') rule.ramp = v.split('-').map(Number); if (k === 'own') rule.own = v; if (k === 'set') rule.set = v.split('+').map(s => s.split(':')); if (k === 'only') rule.only = v.split('-'); if (k === 'aimAt') rule.aimAt = Number(v); if (k === 'wyht') rule.wyht = v; if (k === 'mhp') rule.mhp = Number(v); if (k === 'nocard') rule.nocard = v.split('/'); if (k === 'seed') rule.seed = Number(v); if (k === 'team') rule.team = v; if (NUM.includes(k)) rule[k] = Number(v); });
    if (rule.table) Object.entries(TABLE).forEach(([k, v]) => { if (rule[k] == null) rule[k] = v; });
    ['deck', 'reach1', 'doors', 'track', 'minions', 'minmove', 'monmove', 'clear'].forEach(k => { GL[k] = rule[k]; });
    COLS = rule.cols || COLS; ROWS = rule.rows || ROWS;
    const all = {};
    for (const m of MONSTERS.filter(m => !rule.only || rule.only.includes(m.id))) {
        const Ev = { _ex: {} }; const res = { heroes: 0, monster: 0, timeout: 0, turns: 0 }; const agg = {};
        seed = rule.seed || 1000;
        for (let i = 0; i < N; i++) {
            const r = play(m.id, rule, { E: Ev, maxTurns: 30, buildings: rule.bld, heroPick: TEAMS[rule.team] });
            res[r.winner]++; res.turns += r.turns;
            Object.entries(r.S).forEach(([k, v]) => { agg[k] = (agg[k] || 0) + v; if (k.startsWith('max')) agg[k + '_peak'] = Math.max(agg[k + '_peak'] || 0, v); });
        }
        all[m.id] = { res, agg, Ev };
        console.log(`\n=== ${m.name}  (${N} games, flee=${rule.flee})`);
        console.log(`heroes ${(100 * res.heroes / N).toFixed(0)}%  monster ${(100 * res.monster / N).toFixed(0)}%  timeout ${(100 * res.timeout / N).toFixed(0)}%  avg turns ${(res.turns / N).toFixed(1)}`);
        const per = k => (agg[k] / N).toFixed(2);
        console.log(`per game: deaths ${per('deaths')} revives ${per('revives')} strikes ${per('strikes')} wounds ${per('wounds')} gridRolls ${per('gridRolls')} heroAttacks ${per('heroAttacks')} pushes ${per('pushes')} minionsKilled ${per('minionsKilled')}`);
        console.log(`pace: walk-only hero turns ${(100 * agg.walkOnly / agg.turnsTaken).toFixed(0)}%  monster turns that hurt nobody ${(100 * agg.quietMon / agg.monTurns).toFixed(0)}%  empty landings ${(100 * agg.emptyLandings / Math.max(1, agg.landings)).toFixed(0)}% of ${(agg.landings / agg.monTurns).toFixed(1)} per turn`);
        console.log(`deaths by: ${Object.keys(agg).filter(k => k.startsWith('death_')).map(k => k.slice(6) + ' ' + per(k)).join(', ')}`);
        console.log(`follow-up wounds (after a hero's first fight in the same monster turn): ${per('followUpWounds')} of ${per('wounds')}`);
        console.log(`flee: chances ${per('fleeChances')} withSteps ${per('fleeWithSteps')} squares ${per('fleeSteps')} paidLife ${per('paidFleeLife')} paidUses ${per('paidFleeUses')}`);
        console.log(`cards: hero ${per('heroCards')} monster ${per('monCards')} paralyzed ${per('paralyzedTurns')} cardRevives ${per('cardRevives')} handDiscards ${per('handDiscards')}`);
        console.log(`  reactions: hawks ${per('hawks')} hawkKills ${per('hawkKills')} bodyguard ${per('bodyguards')} lastStand ${per('lastStands')} ripostePush ${per('ripostePushes')} counterSpell ${per('counterSpells')} mirrorMiss ${per('mirrorMisses')} misdirect ${per('misdirections')}`);
        console.log(`  hero cards: ${Object.keys(agg).filter(k => k.startsWith('hc_')).map(k => k.slice(3) + ' ' + per(k)).join(', ')}`);
        console.log(`  monster cards: ${Object.keys(agg).filter(k => k.startsWith('mc_')).map(k => k.slice(3) + ' ' + per(k)).join(', ')}`);
        console.log(`hero actions/turn ${(agg.heroActions / agg.heroTurns).toFixed(2)}  attacks/turn ${(agg.heroAttacks / agg.heroTurns).toFixed(2)}  minions peak ${agg.maxMinions_peak || 0} barriers peak ${agg.maxBarriers_peak || 0}  7◇ fired ${per('sevenFired')} 7◇ wins ${agg.sevenWins}`);
        const ev = Object.entries(Ev).filter(([k]) => k !== '_ex').sort((a, b) => b[1] - a[1]);
        console.log('edge cases (count over all games):'); ev.forEach(([k, v]) => console.log(`   ${String(v).padStart(6)}  ${k}${Ev._ex[k] ? '  e.g. ' + Ev._ex[k][0] : ''}`));
    }
    
}
