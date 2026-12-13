/*
 * Shape library for the card painter. Every shape lives in a 100x100 box
 * centred on (50,50); `parts` are painted back to front, each in its own
 * material. `flat` parts are solid colour (eye sockets, pupils, gaps).
 */
(function () {
    'use strict';
    const S = CardPainter.SHAPES;
    const circ = (cx, cy, r) => `M${cx - r} ${cy} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
    const ell = (cx, cy, rx, ry) => `M${cx - rx} ${cy} a${rx} ${ry} 0 1 0 ${2 * rx} 0 a${rx} ${ry} 0 1 0 ${-2 * rx} 0Z`;
    const rect = (x, y, w, h) => `M${x} ${y}h${w}v${h}h${-w}Z`;
    const poly = pts => 'M' + pts.map(p => p.join(' ')).join(' L') + 'Z';
    const teeth = (x0, x1, y, h, n, dir) => { let d = `M${x0} ${y}`; const w = (x1 - x0) / n; for (let i = 0; i < n; i++) d += ` L${x0 + w * (i + .5)} ${y + dir * h} L${x0 + w * (i + 1)} ${y}`; return d + 'Z'; };

    // ---- weapons & armour ----
    S.sword = { parts: [
        { d: 'M50 3 L55 12 L54.5 64 L45.5 64 L45 12 Z', mat: 'steel', grain: 1.57, shine: 'M50 9 L50 61' },
        { d: 'M30 63 Q50 59 70 63 L70 69 Q50 66 30 69 Z', mat: 'gold' },
        { d: 'M47.5 69 L52.5 69 L52 86 L48 86 Z', mat: 'leather', grain: 0 },
        { d: circ(50, 89.5, 4.5), mat: 'gold' }] };
    S.dagger = { parts: [
        { d: 'M50 16 Q57 30 54 62 L46 62 Q43 30 50 16 Z', mat: 'steel', grain: 1.57, shine: 'M50 22 L50 60' },
        { d: 'M37 62 L63 62 L61 67 L39 67 Z', mat: 'iron' },
        { d: 'M47.5 67 L52.5 67 L52 82 L48 82 Z', mat: 'leather' },
        { d: circ(50, 85, 4), mat: 'iron' }] };
    S.axe = { parts: [
        { d: 'M47 14 L53 14 L55 96 L49 96 Z', mat: 'wood', grain: 1.5 },
        { d: 'M52 16 Q76 4 90 24 Q82 40 90 60 Q74 54 53 42 Z', mat: 'steel', shine: 'M88 26 Q81 40 88 57' },
        { d: 'M48 18 Q36 14 28 22 Q34 30 48 34 Z', mat: 'steel' },
        { d: rect(46.5, 40, 8, 5), mat: 'leather' }] };
    S.shield = { parts: [
        { d: 'M50 6 Q70 13 86 11 Q88 52 50 94 Q12 52 14 11 Q30 13 50 6 Z', mat: 'iron' },
        { d: 'M50 14 Q67 20 79 19 Q79 52 50 85 Q21 52 21 19 Q33 20 50 14 Z', mat: 'blue', grain: .8 },
        { d: 'M22 52 L50 30 L78 52 L78 61 L50 39 L22 61 Z', mat: 'gold' },
        { d: circ(50, 64, 7), mat: 'gold' }] };
    S.shieldRed = { parts: S.shield.parts.map((p, i) => i === 1 ? Object.assign({}, p, { mat: 'cloth' }) : p) };
    S.shieldBroken = { parts: [
        { d: 'M50 6 Q70 13 86 11 Q88 52 50 94 L56 70 L46 52 L58 34 L46 18 Z', mat: 'iron' },
        { d: 'M52 14 Q67 20 79 19 Q79 52 54 82 L60 69 L50 52 L62 34 L52 17 Z', mat: 'blue' }] };
    S.shieldBrokenL = { parts: [
        { d: 'M50 6 Q30 13 14 11 Q12 52 50 94 L44 70 L54 52 L42 34 L54 18 Z', mat: 'iron' },
        { d: 'M48 14 Q33 20 21 19 Q21 52 46 82 L40 69 L50 52 L38 34 L48 17 Z', mat: 'blue' }] };
    S.helm = { parts: [
        { d: 'M50 8 Q80 10 82 44 L82 78 L62 88 L61 62 L39 62 L38 88 L18 78 L18 44 Q20 10 50 8 Z', mat: 'steel', shine: 'M50 12 Q74 14 77 40' },
        { d: 'M28 40 L72 40 L72 48 L55 48 L55 70 L45 70 L45 48 L28 48 Z', flat: '#07080a' },
        { d: 'M47 6 L53 6 L54 40 L46 40 Z', mat: 'gold' }] };
    S.bow = { parts: [
        { d: 'M28 6 Q78 50 28 94 L33 94 Q86 50 33 6 Z', mat: 'wood', grain: 1.4 },
        { d: rect(29.6, 7, 1.2, 86), flat: '#e8dcc0' },
        { d: rect(45, 46, 8, 8), mat: 'leather' }] };
    S.arrow = { parts: [
        { d: 'M6 48.8 L80 48.8 L80 51.2 L6 51.2 Z', mat: 'wood', grain: 0 },
        { d: 'M78 43 L95 50 L78 57 L81 50 Z', mat: 'steel' },
        { d: 'M6 50 L16 41 L25 41 L17 50 L25 59 L16 59 Z', mat: 'cloth' }] };
    S.target = { parts: [
        { d: circ(50, 50, 40), mat: 'paper' }, { d: circ(50, 50, 31), mat: 'cloth' },
        { d: circ(50, 50, 22), mat: 'paper' }, { d: circ(50, 50, 13), mat: 'cloth' }, { d: circ(50, 50, 5), mat: 'gold' }] };
    S.whetstone = { parts: [
        { d: 'M12 70 L80 62 L92 72 L24 82 Z', mat: 'stone' },
        { d: 'M12 70 L24 82 L24 92 L12 80 Z', mat: 'dark' },
        { d: 'M24 82 L92 72 L92 82 L24 92 Z', mat: 'stone' }] };
    S.horn = { parts: [
        { d: 'M10 44 Q40 40 64 24 Q80 14 90 16 L92 50 Q82 50 68 54 Q40 60 12 58 Z', mat: 'bone', grain: .2 },
        { d: 'M86 15 Q96 32 92 52 L89 50 Q92 32 83 16 Z', mat: 'gold' },
        { d: 'M36 41 L42 39 L44 58 L38 59 Z', mat: 'gold' },
        { d: 'M60 30 L66 27 L69 54 L63 56 Z', mat: 'gold' },
        { d: 'M8 46 L14 45 L14 57 L8 56 Z', mat: 'gold' }] };

    // ---- objects ----
    S.potion = { parts: [
        { d: 'M43 17 L57 17 L57 34 Q77 42 77 62 Q77 89 50 89 Q23 89 23 62 Q23 42 43 34 Z', mat: 'glass' },
        { d: 'M25 60 Q50 53 75 60 Q75 87 50 87 Q25 87 25 60 Z', mat: 'potionR', glow: '#ff3a4a' },
        { d: 'M42 8 L58 8 L57 18 L43 18 Z', mat: 'wood' },
        { d: 'M40 17 L60 17 L60 21 L40 21 Z', mat: 'leather' }], shine: 1 };
    S.potionG = { parts: S.potion.parts.map((p, i) => i === 1 ? Object.assign({}, p, { mat: 'potionG', glow: '#5aff6a' }) : p) };
    S.bomb = { parts: [
        { d: circ(50, 60, 29), mat: 'iron', shine: 'M32 46 Q38 38 48 36' },
        { d: rect(41, 26, 18, 9), mat: 'iron' },
        { d: 'M49 26 Q52 14 66 11 L67 14 Q55 17 53 27 Z', mat: 'leather' }] };
    S.skull = { parts: [
        { d: 'M50 10 C73 10 85 27 83 48 C82 58 77 62 72 66 L70 79 L30 79 L28 66 C23 62 18 58 17 48 C15 27 27 10 50 10 Z', mat: 'bone' },
        { d: 'M31 79 L69 79 L67 90 Q50 96 33 90 Z', mat: 'bone' },
        { d: ell(36, 48, 9, 10), flat: '#120806' }, { d: ell(64, 48, 9, 10), flat: '#120806' },
        { d: 'M50 57 L55 67 L45 67 Z', flat: '#120806' },
        { d: 'M36 79 L38 85 L40 79 M46 79 L48 86 L50 79 M56 79 L58 85 L60 79', flat: '#2a1e14' }] };
    S.heart = { d: 'M50 88 C20 66 9 46 17 30 C25 14 46 15 50 32 C54 15 75 14 83 30 C91 46 80 66 50 88 Z', mat: 'red' };
    S.book = { parts: [
        { d: 'M50 34 Q30 26 5 30 L8 84 Q30 79 50 87 Q70 79 92 84 L95 30 Q70 26 50 34 Z', mat: 'leather' },
        { d: 'M50 30 Q32 21 10 25 L12 78 Q32 73 50 81 Z', mat: 'paper', grain: 0 },
        { d: 'M50 30 Q68 21 90 25 L88 78 Q68 73 50 81 Z', mat: 'paper', grain: 0 },
        { d: 'M18 36 Q32 33 44 37 L44 39 Q32 35 18 38 Z M18 46 Q32 43 44 47 L44 49 Q32 45 18 48 Z M18 56 Q32 53 44 57 L44 59 Q32 55 18 58 Z M56 37 Q68 33 82 36 L82 38 Q68 35 56 39 Z M56 47 Q68 43 82 46 L82 48 Q68 45 56 49 Z', flat: 'rgba(60,36,14,.6)' }] };
    S.card = { parts: [
        { d: 'M28 12 L72 12 Q76 12 76 16 L76 84 Q76 88 72 88 L28 88 Q24 88 24 84 L24 16 Q24 12 28 12 Z', mat: 'paper', grain: 0 },
        { d: 'M30 18 L70 18 L70 82 L30 82 Z', mat: 'cloth' },
        { d: 'M50 28 L62 50 L50 72 L38 50 Z', mat: 'gold' }] };
    S.cardBlue = { parts: S.card.parts.map((p, i) => i === 1 ? Object.assign({}, p, { mat: 'blue' }) : p) };
    S.gem = { parts: [
        { d: 'M50 6 L74 30 L64 92 L36 92 L26 30 Z', mat: 'crystal', glow: '#6ad8ff', shine: 'M50 6 L50 92 M26 30 L74 30' },
        { d: 'M50 6 L58 30 L50 92 L42 30 Z', mat: 'glass' }] };
    S.objective = { parts: [   // the game's objective marker: a faceted diamond on a stone plinth
        { d: 'M24 86 L76 86 L82 96 L18 96 Z', mat: 'stone' },
        { d: 'M50 8 L78 40 L50 84 L22 40 Z', mat: 'crystal', glow: '#7ae0ff' },
        { d: 'M50 8 L60 40 L50 84 L40 40 Z', mat: 'glass' },
        { d: 'M22 40 L78 40 L74 44 L26 44 Z', flat: 'rgba(255,255,255,.35)' }] };
    S.lantern = { parts: [
        { d: 'M48 2 L52 2 L52 14 L48 14 Z', mat: 'iron' },
        { d: 'M40 12 Q50 2 60 12 L62 20 L38 20 Z', mat: 'iron' },
        { d: 'M38 20 L62 20 L66 74 L34 74 Z', mat: 'ember', glow: '#ffb040' },
        { d: 'M38 20 L42 20 L39 74 L34 74 Z M58 20 L62 20 L66 74 L61 74 Z M49 20 L51 20 L51 74 L49 74 Z', mat: 'iron' },
        { d: 'M30 74 L70 74 L66 84 L34 84 Z', mat: 'iron' }] };
    S.pouch = { parts: [
        { d: 'M28 52 Q22 90 50 92 Q78 90 72 52 Q64 42 59 39 L64 30 L36 30 L41 39 Q36 42 28 52 Z', mat: 'leather' },
        { d: 'M38 36 L62 36 L62 41 L38 41 Z', mat: 'gold' }] };
    S.coin = { d: circ(50, 50, 30), mat: 'gold', parts: [{ d: circ(50, 50, 30), mat: 'gold' }, { d: circ(50, 50, 22), mat: 'gold' }, { d: 'M50 34 L60 50 L50 66 L40 50 Z', flat: 'rgba(90,54,8,.55)' }] };
    S.horseshoe = { parts: [
        { d: 'M28 14 Q10 58 34 84 Q50 96 66 84 Q90 58 72 14 L60 16 Q74 56 60 72 Q50 82 40 72 Q26 56 40 16 Z', mat: 'iron', shine: 'M30 22 Q16 58 36 80' },
        { d: circ(31, 34, 2.4) + circ(26, 52, 2.4) + circ(69, 34, 2.4) + circ(74, 52, 2.4), flat: '#1a1e22' }] };
    S.clover = { parts: [0, 90, 180, 270].map(r => ({ d: 'M50 50 C36 46 30 30 38 24 C44 20 50 26 50 32 C50 26 56 20 62 24 C70 30 64 46 50 50 Z', mat: 'green', rot: r }))
        .concat([{ d: 'M49 50 Q52 72 44 92 L47 92 Q56 72 51 50 Z', mat: 'green' }]) };
    S.mirror = { parts: [
        { d: ell(50, 44, 30, 38), mat: 'gold' },
        { d: ell(50, 44, 24, 32), mat: 'glass', glow: '#c070ff' },
        { d: 'M45 82 L55 82 L56 96 L44 96 Z', mat: 'gold' }] };
    S.trap = { parts: [   // a sprung iron jaw trap
        { d: 'M10 74 Q50 86 90 74 L90 80 Q50 92 10 80 Z', mat: 'iron' },
        { d: 'M14 74 Q14 30 50 26 Q86 30 86 74 L80 74 Q78 38 50 34 Q22 38 20 74 Z', mat: 'iron' },
        { d: teeth(20, 80, 34, 9, 8, 1).replace(/Z$/, '') + ' L80 40 L20 40 Z', mat: 'steel' },
        { d: circ(50, 80, 6), mat: 'iron' }] };
    S.bone = { d: 'M20 46 Q13 40 17 35 Q23 32 27 40 L73 40 Q77 32 83 35 Q87 40 80 46 Q87 52 83 57 Q77 60 73 52 L27 52 Q23 60 17 57 Q13 52 20 46 Z', mat: 'bone', grain: 0 };
    S.tombstone = { parts: [
        { d: 'M24 92 L24 34 Q24 10 50 10 Q76 10 76 34 L76 92 Z', mat: 'stone' },
        { d: 'M46 24 L54 24 L54 34 L64 34 L64 42 L54 42 L54 64 L46 64 L46 42 L36 42 L36 34 L46 34 Z', flat: 'rgba(20,22,24,.55)' }] };
    S.torch = { parts: [
        { d: 'M46 44 L54 44 L52 96 L48 96 Z', mat: 'wood', grain: 1.57 },
        { d: 'M42 42 L58 42 L56 52 L44 52 Z', mat: 'iron' },
        { d: 'M50 4 Q68 24 62 36 Q60 44 50 46 Q40 44 38 36 Q32 24 50 4 Z', mat: 'ember', glow: '#ff9030' }] };
    S.flame = { d: 'M50 4 Q74 30 66 56 Q64 72 50 78 Q36 72 34 56 Q26 30 50 4 Z M50 30 Q60 46 56 60 Q54 68 50 70 Q46 68 44 60 Q40 46 50 30 Z', mat: 'ember', glow: '#ff9030' };
    S.chalice = { parts: [
        { d: 'M26 18 L74 18 Q74 46 54 52 L54 72 L66 84 L34 84 L46 72 L46 52 Q26 46 26 18 Z', mat: 'gold' },
        { d: ell(50, 19, 23, 4), mat: 'red', glow: '#ff2030' }] };
    S.candle = { parts: [
        { d: rect(44, 40, 12, 52), mat: 'bone', grain: 1.57 },
        { d: 'M50 16 Q58 28 55 35 Q53 40 50 40 Q47 40 45 35 Q42 28 50 16 Z', mat: 'ember', glow: '#ffa040' }] };
    S.scroll = { parts: [
        { d: 'M22 22 L78 22 L78 80 L22 80 Z', mat: 'paper', grain: 0 },
        { d: ell(22, 51, 6, 31), mat: 'wood' }, { d: ell(78, 51, 6, 31), mat: 'wood' }] };
    S.herbs = { parts: [
        { d: 'M48 92 Q46 60 30 30 L34 28 Q50 58 52 92 Z', mat: 'green' },
        { d: 'M50 92 Q52 56 70 26 L74 28 Q56 58 54 92 Z', mat: 'green' },
        { d: 'M30 30 Q20 18 28 10 Q40 18 34 30 Z M70 26 Q78 12 86 16 Q82 28 72 30 Z M40 52 Q26 46 24 36 Q38 38 42 50 Z M60 50 Q72 40 82 42 Q76 54 60 54 Z', mat: 'green' },
        { d: 'M38 74 L64 70 L66 80 L40 84 Z', mat: 'paper' }] };
    S.bandage = { parts: [
        { d: ell(50, 50, 30, 30), mat: 'paper' }, { d: ell(50, 50, 12, 12), mat: 'leather' },
        { d: 'M78 56 Q92 70 96 92 L84 94 Q80 72 70 60 Z', mat: 'paper', grain: 1 }] };
    S.orb = { parts: [{ d: circ(50, 50, 30), mat: 'crystal', glow: '#9fd8ff', shine: 'M34 38 Q40 26 52 24' }] };

    // ---- creatures & figures ----
    S.claws = { parts: [-1, 0, 1].map(i => ({
        d: `M${36 + i * 16} 92 Q${22 + i * 14} 54 ${44 + i * 10} 8 Q${38 + i * 14} 50 ${46 + i * 16} 92 Z`, mat: 'bone' })) };
    S.jaws = { parts: [
        { d: 'M8 46 Q50 70 92 46 Q92 80 50 92 Q8 80 8 46 Z', flat: '#3a0606' },
        { d: 'M6 44 Q50 0 94 44 Q50 30 6 44 Z', mat: 'dark' },
        { d: teeth(14, 86, 40, 16, 7, 1).replace(/^M14 40/, 'M14 40') , mat: 'bone' },
        { d: 'M8 60 Q50 98 92 60 Q50 80 8 60 Z', mat: 'dark' },
        { d: teeth(20, 80, 70, -14, 6, 1), mat: 'bone' }] };
    S.hand = { d: 'M38 94 L36 62 L28 36 Q28 29 34 31 L42 52 L41 21 Q44 14 48 21 L50 49 L52 17 Q56 11 59 18 L58 50 L63 24 Q67 18 70 25 L66 57 L75 45 Q81 41 81 48 L69 72 Q63 87 62 94 Z', mat: 'shadow' };
    S.hood = { parts: [
        { d: 'M50 8 Q67 10 69 30 Q71 40 66 46 Q82 58 86 96 L14 96 Q18 58 34 46 Q29 40 31 30 Q33 10 50 8 Z', mat: 'shadow', grain: 1.4 },
        { d: 'M50 20 Q61 22 61 34 Q60 44 50 47 Q40 44 39 34 Q39 22 50 20 Z', flat: '#030204' }] };
    S.knight = { parts: [   // heroic figure from behind/front: helm, pauldrons, cape
        { d: 'M30 40 Q20 60 16 96 L84 96 Q80 60 70 40 Z', mat: 'cloth', grain: 1.5 },
        { d: 'M36 40 Q50 34 64 40 L66 70 L60 96 L40 96 L34 70 Z', mat: 'steel' },
        { d: 'M24 42 Q30 32 42 36 L40 48 Q30 50 24 42 Z M76 42 Q70 32 58 36 L60 48 Q70 50 76 42 Z', mat: 'steel' },
        { d: 'M41 14 Q50 8 59 14 L60 34 L50 39 L40 34 Z', mat: 'steel' },
        { d: 'M43 24 L57 24 L57 27 L43 27 Z', flat: '#07080a' }] };
    S.figure = { parts: [   // simple cloaked adventurer, mid-stride
        { d: 'M50 12 Q58 12 58 21 Q58 29 50 30 Q42 29 42 21 Q42 12 50 12 Z', mat: 'flesh' },
        { d: 'M38 34 Q50 28 62 34 L70 62 L62 64 L60 50 L60 70 L68 94 L59 95 L50 74 L42 95 L33 94 L40 70 L40 50 L38 64 L30 62 Z', mat: 'leather' },
        { d: 'M40 31 Q50 26 60 31 L74 90 Q50 82 26 90 Z', mat: 'cloth', alpha: .9 }] };
    S.beast = { parts: [   // leaping predator, facing right, jaws open
        { d: 'M97 36 L90 31 Q86 27 83 26 L80 15 L76 25 Q72 27 68 28 Q52 30 38 38 Q28 43 20 47 Q12 42 6 33 Q3 32 4 36 Q9 45 18 52 Q20 56 24 58 L12 68 L3 75 L2 80 L9 79 L20 71 L33 62 Q46 60 58 57 L68 56 L80 60 L92 62 L98 60 L95 56 L86 52 L79 46 Q84 47 88 47 L96 45 L89 40 Z', mat: 'fur', grain: 3.6 },
        { d: 'M89 40 L96 45 L93 42 Z M90 40 L91 43 L92 40.5 Z M93 41 L94 44 L95 42 Z', flat: '#f4ead2' },
        { d: ell(86, 31.5, 2.2, 1.3), flat: '#ffd040' },
        { d: 'M98 60 L101 61 L98 62 Z M95 56 L98 56 L96 58 Z M2 80 L-1 81 L2 78 Z', mat: 'bone' }] };
    S.minion = { parts: [
        { d: 'M30 92 L34 66 Q24 56 28 40 Q32 24 48 22 Q64 22 68 36 L78 28 L75 42 Q75 58 64 66 L70 92 L60 92 L56 74 L44 74 L40 92 Z', mat: 'dark' },
        { d: 'M28 48 L12 60 L16 64 L32 56 Z M70 50 L88 58 L84 63 L66 58 Z', mat: 'dark' },
        { d: ell(42, 38, 4, 2.5) + ell(56, 38, 4, 2.5), flat: '#ff5a3a' }] };
    S.tentacle = { d: 'M50 98 Q28 72 44 50 Q60 30 40 8 Q58 14 61 32 Q63 50 56 62 Q48 78 62 98 Z', mat: 'ooze', grain: 1.2 };
    S.blob = { parts: [
        { d: 'M14 84 Q6 60 22 48 Q24 22 48 20 Q74 18 78 44 Q96 56 88 84 Q50 94 14 84 Z', mat: 'ooze', glow: '#8aff4a' },
        { d: ell(40, 46, 6, 4) + ell(60, 44, 6, 4), flat: '#0a1e04' }] };
    S.shell = { parts: [   // armoured hide: spined ridge over rows of overlapping scales
        { d: 'M22 46 L26 31 L30 46Z M34 35 L38 20 L42 35Z M46 30 L50 15 L54 30Z M58 35 L62 20 L66 35Z M70 46 L74 31 L78 46Z', mat: 'bone' },
        { d: 'M6 84 Q8 26 50 20 Q92 26 94 84 Z', mat: 'dark' },
        { d: 'M2.4 70 Q2.4 80.6 10.9 81.9 Q19.4 80.6 19.4 70 Q10.9 65.8 2.4 70Z', mat: 'stone', strokes: 30 },
        { d: 'M12.2 70 Q12.2 80.6 20.7 81.9 Q29.2 80.6 29.2 70 Q20.7 65.8 12.2 70Z', mat: 'stone', strokes: 30 },
        { d: 'M22.0 70 Q22.0 80.6 30.5 81.9 Q39.0 80.6 39.0 70 Q30.5 65.8 22.0 70Z', mat: 'stone', strokes: 30 },
        { d: 'M31.7 70 Q31.7 80.6 40.2 81.9 Q48.7 80.6 48.7 70 Q40.2 65.8 31.7 70Z', mat: 'stone', strokes: 30 },
        { d: 'M41.5 70 Q41.5 80.6 50.0 81.9 Q58.5 80.6 58.5 70 Q50.0 65.8 41.5 70Z', mat: 'stone', strokes: 30 },
        { d: 'M51.3 70 Q51.3 80.6 59.8 81.9 Q68.3 80.6 68.3 70 Q59.8 65.8 51.3 70Z', mat: 'stone', strokes: 30 },
        { d: 'M61.0 70 Q61.0 80.6 69.5 81.9 Q78.0 80.6 78.0 70 Q69.5 65.8 61.0 70Z', mat: 'stone', strokes: 30 },
        { d: 'M70.8 70 Q70.8 80.6 79.3 81.9 Q87.8 80.6 87.8 70 Q79.3 65.8 70.8 70Z', mat: 'stone', strokes: 30 },
        { d: 'M80.6 70 Q80.6 80.6 89.1 81.9 Q97.6 80.6 97.6 70 Q89.1 65.8 80.6 70Z', mat: 'stone', strokes: 30 },
        { d: 'M7.3 60 Q7.3 70.6 15.8 71.9 Q24.3 70.6 24.3 60 Q15.8 55.8 7.3 60Z', mat: 'stone', strokes: 30 },
        { d: 'M17.1 60 Q17.1 70.6 25.6 71.9 Q34.1 70.6 34.1 60 Q25.6 55.8 17.1 60Z', mat: 'stone', strokes: 30 },
        { d: 'M26.8 60 Q26.8 70.6 35.3 71.9 Q43.8 70.6 43.8 60 Q35.3 55.8 26.8 60Z', mat: 'stone', strokes: 30 },
        { d: 'M36.6 60 Q36.6 70.6 45.1 71.9 Q53.6 70.6 53.6 60 Q45.1 55.8 36.6 60Z', mat: 'stone', strokes: 30 },
        { d: 'M46.4 60 Q46.4 70.6 54.9 71.9 Q63.4 70.6 63.4 60 Q54.9 55.8 46.4 60Z', mat: 'stone', strokes: 30 },
        { d: 'M56.2 60 Q56.2 70.6 64.7 71.9 Q73.2 70.6 73.2 60 Q64.7 55.8 56.2 60Z', mat: 'stone', strokes: 30 },
        { d: 'M65.9 60 Q65.9 70.6 74.4 71.9 Q82.9 70.6 82.9 60 Q74.4 55.8 65.9 60Z', mat: 'stone', strokes: 30 },
        { d: 'M75.7 60 Q75.7 70.6 84.2 71.9 Q92.7 70.6 92.7 60 Q84.2 55.8 75.7 60Z', mat: 'stone', strokes: 30 },
        { d: 'M12.2 50 Q12.2 60.6 20.7 61.9 Q29.2 60.6 29.2 50 Q20.7 45.8 12.2 50Z', mat: 'stone', strokes: 30 },
        { d: 'M22.0 50 Q22.0 60.6 30.5 61.9 Q39.0 60.6 39.0 50 Q30.5 45.8 22.0 50Z', mat: 'stone', strokes: 30 },
        { d: 'M31.7 50 Q31.7 60.6 40.2 61.9 Q48.7 60.6 48.7 50 Q40.2 45.8 31.7 50Z', mat: 'stone', strokes: 30 },
        { d: 'M41.5 50 Q41.5 60.6 50.0 61.9 Q58.5 60.6 58.5 50 Q50.0 45.8 41.5 50Z', mat: 'stone', strokes: 30 },
        { d: 'M51.3 50 Q51.3 60.6 59.8 61.9 Q68.3 60.6 68.3 50 Q59.8 45.8 51.3 50Z', mat: 'stone', strokes: 30 },
        { d: 'M61.0 50 Q61.0 60.6 69.5 61.9 Q78.0 60.6 78.0 50 Q69.5 45.8 61.0 50Z', mat: 'stone', strokes: 30 },
        { d: 'M70.8 50 Q70.8 60.6 79.3 61.9 Q87.8 60.6 87.8 50 Q79.3 45.8 70.8 50Z', mat: 'stone', strokes: 30 },
        { d: 'M22.0 40 Q22.0 50.6 30.5 51.9 Q39.0 50.6 39.0 40 Q30.5 35.8 22.0 40Z', mat: 'stone', strokes: 30 },
        { d: 'M31.7 40 Q31.7 50.6 40.2 51.9 Q48.7 50.6 48.7 40 Q40.2 35.8 31.7 40Z', mat: 'stone', strokes: 30 },
        { d: 'M41.5 40 Q41.5 50.6 50.0 51.9 Q58.5 50.6 58.5 40 Q50.0 35.8 41.5 40Z', mat: 'stone', strokes: 30 },
        { d: 'M51.3 40 Q51.3 50.6 59.8 51.9 Q68.3 50.6 68.3 40 Q59.8 35.8 51.3 40Z', mat: 'stone', strokes: 30 },
        { d: 'M61.0 40 Q61.0 50.6 69.5 51.9 Q78.0 50.6 78.0 40 Q69.5 35.8 61.0 40Z', mat: 'stone', strokes: 30 },
        { d: 'M32.8 31 Q32.8 41.0 40.8 42.2 Q48.8 41.0 48.8 31 Q40.8 27.0 32.8 31Z', mat: 'stone', strokes: 30 },
        { d: 'M42.0 31 Q42.0 41.0 50.0 42.2 Q58.0 41.0 58.0 31 Q50.0 27.0 42.0 31Z', mat: 'stone', strokes: 30 },
        { d: 'M51.2 31 Q51.2 41.0 59.2 42.2 Q67.2 41.0 67.2 31 Q59.2 27.0 51.2 31Z', mat: 'stone', strokes: 30 }] };
    S.eye = { parts: [
        { d: 'M6 50 Q50 10 94 50 Q50 90 6 50 Z', mat: 'bone' },
        { d: circ(50, 50, 20), mat: 'red', glow: '#ff3020' },
        { d: ell(50, 50, 4, 17), flat: '#050202' }] };
    S.hawk = { parts: [   // the Hunter's hawk: wings swept up in flight, head turned in profile
        { d: 'M55 31 L56 34 Q66 22 78 21 Q88 21 96 28 L94 34 L90 32 L89 39 L84 36 L83 43 L78 40 L76 47 L70 44 L66 50 L58 48 L56 53 L55 64 L61 84 Q50 90 39 84 L45 64 L44 53 L42 48 L34 50 L30 44 L24 47 L22 40 L17 43 L16 36 L11 39 L10 32 L6 34 L4 28 Q12 21 22 21 Q34 22 44 34 L45 31 Q50 29 55 31 Z', mat: 'feather', grain: 0, rimA: .7 },
        { d: 'M43 26 C42 18 47 12 53 12.5 C58 13 61 16 62 20 L60 27 L57 33 L44 33 Z', mat: 'feather', grain: 1, rimA: .7 },
        { d: 'M45 32 Q50 29 55 32 L55.5 58 L50 65 L44.5 58 Z', mat: 'paper', grain: 1.57 },
        { d: 'M14 30 Q28 27 44 38 L44 41 Q28 31 14 34 Z M86 30 Q72 27 56 38 L56 41 Q72 31 86 34 Z M41 76 Q50 79 59 76 L60 79 Q50 82 40 79 Z M46 42 L47 44 L48 42 Z M52 46 L53 48 L54 46 Z M47 51 L48 53 L49 51 Z', flat: 'rgba(30,16,6,.32)' },
        { d: 'M53 20 L62 22 L58 25 Z', flat: 'rgba(20,10,4,.55)' },
        { d: 'M60 17.5 Q67 18 68.5 24.5 Q66 23 63 23.5 L61 24 Z', mat: 'gold' },
        { d: 'M53.2 18.6 a1.6 1.5 0 1 0 3.2 0 a1.6 1.5 0 1 0 -3.2 0Z', mat: 'ember', glow: '#ffc040' }] };
    S.moon = { d: circ(50, 50, 40), mat: 'moon', glow: '#fff4c0' };
})();
