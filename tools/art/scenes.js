/*
 * One illustration per card. Each scene returns { pal, body } built with CardKit.
 * Keys are card names; render.js writes cards/<slug>.jpg.
 * Keep the subject in the middle band (about y 160–460): the hand view crops to it.
 */
(function (root) {
    'use strict';
    const K = root.CardKit;
    const { PAL, BG, put, P, C, E, R, G, line } = K;
    const S = {};
    const scene = (name, palName, fn) => { S[name] = r => { const pal = PAL[palName]; return { pal, body: fn(r, pal) }; }; };

    // ================= HERO CARDS =================
    scene('Whetstone', 'forge', (r, p) => BG.dungeon(p, r) +
        K.groundShadow(500, 440, 230) + put('whetstone', 500, 380, -4, 1.6) + put('sword', 570, 300, -64, 1.45) +
        K.sparks(r, 510, 355, 56, '#ffc060', 170, -2.4) + K.motes(r, 30, '#ffb050', [300, 150, 400, 250]));

    scene('Brace', 'night', (r, p) => BG.city(p, r, { mx: 170, my: 100 }) +
        K.groundShadow(500, 470, 160) + put('shield', 490, 300, -6, 1.35) +
        put('claws', 730, 170, -118, .5) + K.burst(615, 215, 46, '#e8f4ff', 10, r) + K.sparks(r, 615, 215, 34, '#e8f4ff', 130));

    scene('Called Shot', 'forest', (r, p) => BG.forest(p, r) +
        K.groundShadow(560, 455, 140) + put('target', 560, 290, 0, 1.25) + put('arrow', 470, 285, 4, 1.15) +
        K.speedLines(r, 330, 280, 14, 180, '#e8ffd0', 0.07, 60) + K.sparks(r, 545, 288, 18, '#fff6c0', 70));

    scene('Battle Fury', 'fire', (r, p) => BG.ruins(p, r) +
        K.fire(r, 500, 470, 760, 230, 18) + put('axe', 430, 300, -28, 1.1, { flip: true }) + put('axe', 570, 300, 28, 1.1) +
        K.sparks(r, 500, 380, 50, '#ffb040', 280, -1.57) + K.motes(r, 50, '#ff9a3c', [150, 80, 700, 350]));

    scene('Iron Skin', 'arcane', (r, p) => BG.dungeon(p, r) +
        K.glowAt(500, 300, 230, '#8fd8ff', .45) + K.groundShadow(500, 455, 140) + put('helm', 500, 300, 0, 1.4) +
        K.swirl(r, 500, 300, 230, '#a8e4ff', 8, -.15) + K.motes(r, 40, '#bfefff', [250, 120, 500, 360]));

    scene('First Aid', 'forest', (r, p) => BG.table(PAL.forge, r) +
        put('herbs', 340, 360, -16, 1.15) + put('bandage', 650, 410, 0, 1.05) + put('potion', 500, 330, 0, 1.15, { opts: { liquid: 'glassG' } }) +
        K.motes(r, 30, '#c8ffa0', [300, 150, 420, 250], 3));

    scene('Second Wind', 'dawn', (r, p) => BG.sky(p, r) +
        K.glowAt(500, 290, 200, '#ffd0c0', .5) + put('heart', 500, 290, 0, 1.35) +
        K.swirl(r, 500, 300, 250, '#ffffff', 9, -.1) + K.motes(r, 40, '#fff6d8', [200, 100, 600, 380]));

    scene('Scavenge', 'dusk', (r, p) => BG.ruins(p, r) +
        K.groundShadow(500, 470, 220) + put('card', 620, 340, 16, .95, { opts: { mat: 'blue' } }) + put('pouch', 430, 360, -6, 1.15) +
        put('coin', 300, 450, 0, 1) + put('coin', 540, 470, 20, .9) + put('coin', 360, 480, -10, .8) + K.motes(r, 20, '#ffd080', [300, 250, 400, 200]));

    scene('Trade Secrets', 'holy', (r, p) => BG.table(p, r) +
        put('card', 400, 300, -16, 1.1, { opts: { mat: 'red' } }) + put('card', 600, 300, 16, 1.1, { opts: { mat: 'blue' } }) +
        P('M420 160 Q500 110 580 160', { fill: 'none', stroke: '#fff0b0', strokeWidth: 6, strokeLinecap: 'round', filter: 'url(#f-glow)' }) + P('M570 150 L586 164 L566 170 Z', { fill: '#fff0b0' }) +
        P('M580 450 Q500 500 420 450', { fill: 'none', stroke: '#fff0b0', strokeWidth: 6, strokeLinecap: 'round', filter: 'url(#f-glow)' }) + P('M430 460 L414 446 L434 440 Z', { fill: '#fff0b0' }));

    scene('Smoke Bomb', 'night', (r, p) => BG.street(p, r) +
        K.smoke(r, 500, 470, 900, 140, '#8a95a5', 40, .95) + K.groundShadow(500, 440, 110) + put('bomb', 500, 330, -8, 1.2) +
        K.burst(588, 175, 26, '#ffd060', 8, r) + K.sparks(r, 588, 175, 20, '#ffd060', 50) + K.smoke(r, 300, 500, 400, 100, '#a6b0bd', 18, .8));

    scene('Blink', 'arcane', (r, p) => BG.void(p, r) +
        K.groundShadow(330, 470, 80) + put('hero', 330, 330, 0, 1.15, { opts: { cape: 'blue', tunic: 'purple' } }) +
        G(put('hero', 680, 330, 0, 1.15, { opts: { cape: 'blue', tunic: 'purple' }, flip: true }), { opacity: .45 }) +
        P('M380 250 Q505 120 630 250', { fill: 'none', stroke: '#8fd8ff', strokeWidth: 7, strokeDasharray: '2 16', strokeLinecap: 'round', filter: 'url(#f-glow)' }) +
        K.motes(r, 70, '#bfefff', [560, 180, 240, 300], 4) + K.swirl(r, 680, 330, 140, '#8fd8ff', 6, 0));

    scene("Guardian's Vow", 'holy', (r, p) => BG.dungeon(p, r, { torches: false }) + K.godrays(500, 40, '#fff2c0', 9, r) +
        put('sword', 420, 290, -32, 1.05) + put('sword', 580, 290, 32, 1.05) + K.groundShadow(500, 455, 130) + put('shield', 500, 320, 0, 1.1) +
        K.motes(r, 40, '#fff6c8', [250, 80, 500, 360]));

    scene('Beacon', 'night', (r, p) => BG.city(p, r) +
        (() => { const [d, u] = K.grad([[0, '#bff4ff', 0], [1, '#bff4ff', .55]], 0, 0, 0, 1); return d + P('M470 0 L530 0 L560 300 L440 300 Z', { fill: u }); })() +
        K.glowAt(500, 300, 200, '#7ae0ff', .5) + K.groundShadow(500, 450, 120) + put('crystal', 500, 320, 0, 1.15) + K.motes(r, 40, '#bff4ff', [380, 40, 240, 300]));

    scene('Parry', 'forge', (r, p) => BG.dungeon(p, r) +
        put('sword', 430, 330, -40, 1.15) + put('sword', 570, 330, 40, 1.15, { flip: true }) +
        K.burst(500, 228, 60, '#ffe080', 12, r) + K.sparks(r, 500, 228, 50, '#ffd070', 150));

    scene('Riposte', 'night', (r, p) => BG.street(p, r) +
        K.slash(260, 460, 420, 160, 760, 170, '#bfe0ff', 26) + put('sword', 520, 300, 62, 1.3) +
        K.speedLines(r, 420, 360, 12, 200, '#cfe8ff', -.48, 140));

    scene('Last Stand', 'dusk', (r, p) => BG.ruins(p, r) +
        K.groundShadow(500, 470, 200) + put('shield', 410, 340, -10, 1.05, { opts: { field: 'red' } }) + put('brokenSword', 600, 320, 8, 1.2) +
        line('M300 476 L700 476', '#000', 4, .3) + K.motes(r, 60, '#ffb070', [150, 120, 700, 330]) + K.smoke(r, 500, 520, 900, 80, '#3a2228', 20, .7));

    scene('Sidestep', 'night', (r, p) => BG.street(p, r) +
        G(put('hero', 360, 330, 0, 1.1, { shadow: false }), { opacity: .18 }) + G(put('hero', 450, 330, 0, 1.1, { shadow: false }), { opacity: .35 }) +
        K.groundShadow(600, 470, 80) + put('hero', 600, 330, 0, 1.1, { opts: { cape: 'green', tunic: 'red' } }) +
        K.slash(260, 200, 330, 320, 300, 470, '#ff6a50', 18) + K.speedLines(r, 520, 330, 14, 150, '#cfe8ff', 0, 200));

    scene('Lucky Charm', 'holy', (r, p) => BG.sky(p, r) +
        K.glowAt(500, 300, 240, '#fff0b0', .5) + put('horseshoe', 420, 300, -12, 1.15) + put('clover', 610, 300, 10, 1.1) +
        put('coin', 520, 440, 0, 1.1) + K.burst(330, 170, 22, '#fff6c0', 4, r) + K.burst(690, 190, 18, '#fff6c0', 4, r) + K.motes(r, 50, '#fff2b0', [200, 100, 600, 360]));

    scene('Flank', 'dusk', (r, p) => BG.ruins(p, r) +
        K.groundShadow(500, 470, 190) + put('beast', 500, 360, 0, .8, { opts: { fur: 'fur' } }) +
        put('hero', 200, 330, 0, 1.05, { opts: { cape: 'red', tunic: 'blue' } }) + put('hero', 810, 330, 0, 1.05, { flip: true, opts: { cape: 'green', tunic: 'red' } }) +
        K.slash(300, 170, 420, 300, 380, 460, '#ffe0a0', 16) + K.slash(700, 170, 580, 300, 620, 460, '#ffe0a0', 16));

    scene('Sunder', 'fire', (r, p) => BG.ruins(p, r) +
        K.burst(500, 270, 80, '#ffb060', 14, r) + put('shieldHalf', 430, 330, -14, 1.05) + put('shieldHalf', 570, 330, 14, 1.05, { flip: true }) +
        put('axe', 520, 250, -20, 1.05) + K.sparks(r, 500, 300, 60, '#ffc070', 240));

    scene('Shield Bash', 'night', (r, p) => BG.dungeon(PAL.night, r) +
        K.speedLines(r, 330, 300, 22, 260, '#cfe8ff', 0, 260) + put('shield', 470, 300, 12, 1.25) +
        K.rings(660, 300, 70, '#e0f0ff', 3, 1.3) + K.burst(640, 300, 50, '#e8f4ff', 10, r));

    scene('Cleave', 'blood', (r, p) => BG.ruins(p, r) +
        K.slash(180, 180, 520, 520, 860, 220, '#ff5a40', 30) + put('axe', 520, 290, -48, 1.3) + K.drops(r, 700, 300, 10, 260, 200));

    scene('War Cry', 'dusk', (r, p) => BG.ruins(p, r) +
        K.groundShadow(420, 450, 180) + put('horn', 420, 310, -8, 1.3) +
        K.rings(640, 230, 60, '#ffd090', 4, 1.25) + K.motes(r, 50, '#ffcf8a', [500, 100, 400, 300]));

    // ================= MONSTER CARDS =================
    scene('Frenzy', 'blood', (r, p) => BG.city(p, r, { moon: false }) +
        put('claws', 500, 360, 8, 1.05) + K.slash(330, 130, 470, 300, 380, 520, '#ff3020', 18) + K.slash(450, 120, 590, 300, 500, 520, '#ff3020', 18) + K.slash(570, 130, 710, 300, 620, 520, '#ff3020', 18) +
        K.drops(r, 500, 250, 14, 600, 260));

    scene('Thick Hide', 'dusk', (r, p) => BG.ruins(p, r) +
        put('hide', 500, 360, 0, 1.25) + put('arrow', 280, 220, 30, .7) + put('arrow', 720, 200, 150, .7) +
        K.sparks(r, 400, 250, 16, '#ffd090', 60) + K.sparks(r, 610, 240, 16, '#ffd090', 60));

    scene('Carapace', 'poison', (r, p) => BG.cave(p, r) +
        K.glowAt(500, 330, 260, '#b5ff4a', .3) + put('hide', 500, 360, 0, 1.3) + put('sword', 640, 210, 50, .75) +
        K.burst(600, 260, 40, '#d8ff9a', 10, r) + K.rings(500, 330, 180, '#b5ff4a', 2, .5));

    scene('Savage Blow', 'blood', (r, p) => BG.ruins(p, r) +
        K.rings(600, 250, 80, '#ff5a40', 3, .9) + put('claws', 450, 380, 28, 1.05) + K.burst(600, 250, 56, '#ff8060', 10, r) + K.drops(r, 640, 260, 12, 260, 200));

    scene('Dark Ritual', 'void', (r, p) => BG.dungeon(p, r, { torches: false }) +
        K.runeCircle(500, 440, 340, '#c87bff', r) + K.glowAt(500, 400, 220, '#c87bff', .35) +
        put('minion', 330, 370, 0, .7, { opacity: .85 }) + put('minion', 670, 370, 0, .7, { flip: true, opacity: .85 }) +
        put('skull', 500, 300, 0, .95, { opts: { glow: '#d090ff', eyes: '#2a0840' } }) + put('candle', 380, 470, 0, .8) + put('candle', 620, 470, 0, .8) +
        K.motes(r, 60, '#d8a0ff', [250, 120, 500, 320]));

    scene('Feeding Frenzy', 'blood', (r, p) => BG.street(p, r, { moon: false }) +
        put('bone', 400, 500, 10, .8) + put('bone', 620, 510, -14, .7) +
        put('minion', 290, 340, -6, .95) + put('minion', 710, 340, 6, .95, { flip: true }) + put('minion', 500, 320, 0, 1.15) + K.drops(r, 500, 470, 8, 500, 60));

    scene('Relentless', 'dusk', (r, p) => BG.street(p, r) +
        K.smoke(r, 200, 470, 320, 100, '#6a4040', 16, .7) + K.speedLines(r, 260, 320, 22, 280, '#ffd0a0', 0, 220) + put('beast', 520, 330, -4, 1.2));

    scene('Overrun', 'fire', (r, p) => BG.city(p, r, { moon: false }) +
        K.cracks(r, 500, 480, 10, '#ff8a2a', 230) + K.smoke(r, 500, 490, 700, 70, '#6a3a20', 22, .8) + put('beast', 500, 320, 12, 1.15) +
        K.sparks(r, 500, 470, 40, '#ffb040', 260, -1.57));

    scene('Ambush', 'forest', (r, p) => BG.forest(p, r, { moon: false }) +
        put('hood', 500, 330, 0, 1.25, { opts: { eyes: '#ffd040' } }) +
        G(['M130 250', 'M240 330', 'M760 280', 'M860 360', 'M180 420', 'M820 450'].map((m, i) => { const [x, y] = m.slice(1).split(' ').map(Number); return E(x - 9, y, 7, 3.5, { fill: '#ffd040' }) + E(x + 9, y, 7, 3.5, { fill: '#ffd040' }); }).join(''), { filter: 'url(#f-glow)' }));

    scene('Wall of Bone', 'mist', (r, p) => BG.ruins(p, r) +
        K.groundShadow(500, 480, 260) + [[460, 455, 4], [560, 455, -3], [400, 420, -6], [500, 420, 2], [600, 420, 6], [450, 385, 3], [550, 385, -4], [500, 350, 1]].map(([x, y, a]) => put('bone', x, y, a, .72)).join('') +
        put('skull', 370, 290, -10, .55) + put('skull', 500, 270, 0, .6) + put('skull', 630, 290, 10, .55) + K.smoke(r, 500, 520, 900, 80, '#9aa8ae', 20, .6));

    scene('Mind Fog', 'mist', (r, p) => BG.city(p, r) +
        put('card', 380, 300, -20, 1, { opts: { mat: 'blue' } }) + G(put('card', 520, 290, 4, 1, { opts: { mat: 'red' } }), { opacity: .6 }) + G(put('card', 650, 300, 22, 1, { opts: { mat: 'green' } }), { opacity: .3 }) +
        K.smoke(r, 600, 330, 700, 340, '#c8d2d6', 40, .7));

    scene('Nightmare', 'void', (r, p) => BG.void(p, r) +
        K.swirl(r, 500, 300, 280, '#c87bff', 12, -.1) + put('skull', 500, 300, 0, 1.25, { opts: { glow: '#c87bff', eyes: '#1a0630' } }) +
        G([[180, 200], [820, 220], [200, 430], [800, 420]].map(([x, y]) => E(x - 9, y, 7, 3.5, { fill: '#e0a0ff' }) + E(x + 9, y, 7, 3.5, { fill: '#e0a0ff' })).join(''), { filter: 'url(#f-glow)' }));

    scene('Terrify', 'blood', (r, p) => BG.void(p, r) +
        K.burst(500, 290, 210, '#ff3020', 18, r) + put('eye', 500, 290, 0, 1.4) +
        G(put('hero', 500, 500, 0, .45, { opts: { cape: 'blue' } }), { opacity: .9 }));

    scene('Scatter', 'void', (r, p) => BG.ruins(p, r) +
        K.burst(500, 290, 90, '#c87bff', 14, r) + put('crystal', 500, 320, 0, 1, { opts: { rune: '#c87bff' } }) +
        put('shard', 300, 220, -30, 1.3) + put('shard', 700, 200, 40, 1.2) + put('shard', 260, 380, 70, 1) + put('shard', 740, 380, -60, 1.1) +
        K.speedLines(r, 280, 220, 6, 90, '#d8b0ff', .6, 40) + K.speedLines(r, 720, 200, 6, 90, '#d8b0ff', 2.6, 40));

    scene('Blood Price', 'blood', (r, p) => BG.dungeon(p, r, { torches: false }) +
        K.runeCircle(500, 470, 300, '#ff3020', r) + put('chalice', 500, 400, 0, 1.1) + put('dagger', 500, 200, 180, 1.1) +
        K.drops(r, 500, 300, 5, 16, 70));

    scene('Cataclysm', 'fire', (r, p) => BG.city(p, r, { moon: false }) +
        K.fire(r, 500, 520, 1000, 200, 24) + K.cracks(r, 500, 500, 10, '#ffb040', 300) +
        put('meteor', 300, 160, 0, 1.1, { shadow: false }) + put('meteor', 620, 120, 0, .9, { shadow: false }) + put('meteor', 820, 260, 0, 1.2, { shadow: false }) + put('meteor', 470, 320, 0, 1.3, { shadow: false }));

    scene('Spite', 'blood', (r, p) => BG.ruins(p, r) +
        put('dagger', 380, 320, -40, 1.1) + put('dagger', 620, 320, 40, 1.1) + put('skull', 500, 290, 0, .95, { opts: { glow: '#ff3020' } }) + K.drops(r, 500, 430, 8, 300, 60));

    scene('Retaliate', 'poison', (r, p) => BG.cave(p, r) +
        K.groundShadow(500, 480, 240) + put('tentacle', 380, 320, -8, 1.15, { opts: { mat: 'ooze' } }) + put('tentacle', 600, 330, 10, 1, { flip: true, opts: { mat: 'ooze' } }) +
        put('brokenSword', 760, 240, 70, .7) + K.burst(700, 220, 44, '#d8ff9a', 10, r) + K.slash(420, 170, 560, 120, 740, 220, '#b5ff4a', 16));

    scene('Snare', 'forest', (r, p) => BG.forest(p, r) +
        K.groundShadow(500, 470, 220) + put('trap', 500, 380, 0, 1.25) +
        ['#7a5a20', '#9a6a20', '#5a7a20'].map((c, i) => P(`M${300 + i * 180} ${480 + (i % 2) * 20} q10 -14 24 -8 q-6 14 -24 8 Z`, { fill: c, class: 'o' })).join(''));

    // ================= SIGNATURE CARDS =================
    scene('Meteor Shower', 'fire', (r, p) => BG.city(p, r, { moon: false }) +
        [[260, 140, .9], [450, 230, 1.2], [700, 120, .8], [820, 300, 1], [580, 360, 1.1]].map(([x, y, k]) => put('meteor', x, y, 0, k, { shadow: false })).join('') +
        K.rings(560, 470, 90, '#ffa040', 3, .25));

    scene('Flare', 'fire', (r, p) => BG.sky(p, r) +
        K.rings(500, 300, 120, '#ffb040', 4, .55) + K.burst(500, 300, 170, '#ff9030', 16, r) +
        K.flame(500, 400, 170, 300) + K.sparks(r, 500, 300, 60, '#ffd070', 300));

    scene('Scorched Earth', 'fire', (r, p) => BG.ruins(p, r) +
        K.cracks(r, 500, 450, 14, '#ffa030', 300) + K.fire(r, 500, 480, 900, 220, 22) + K.motes(r, 80, '#ffb050', [100, 80, 800, 350]));

    scene('Choking Mist', 'poison', (r, p) => BG.street(p, r) +
        K.smoke(r, 500, 360, 1000, 380, '#5a7a3a', 60, .75) + G(put('skull', 500, 290, 0, 1.1, { shadow: false, opts: { eyes: '#1a3010' } }), { opacity: .45 }) +
        K.smoke(r, 500, 480, 1000, 160, '#7aa050', 30, .6));

    scene('Seep', 'mist', (r, p) => BG.street(p, r) +
        K.smoke(r, 420, 480, 900, 120, '#aebcc2', 40, .85) + K.glowAt(560, 360, 160, '#e8f4f8', .35) +
        G(put('hand', 560, 370, -38, 1.45, { shadow: false, opts: { mat: 'ghost', claws: true } }), { opacity: .82 }) +
        K.smoke(r, 500, 520, 900, 80, '#c8d4d8', 24, .8));

    scene('Smother', 'mist', (r, p) => BG.street(p, r) +
        K.groundShadow(500, 470, 80) + put('hero', 500, 330, 0, 1.15, { opts: { cape: 'red', tunic: 'blue' } }) +
        K.smoke(r, 500, 430, 1000, 260, '#b4c2c8', 50, .7) +
        G(put('hand', 330, 250, -24, 1.1, { shadow: false, opts: { mat: 'ghost', claws: true } }) + put('hand', 670, 250, 24, 1.1, { shadow: false, flip: true, opts: { mat: 'ghost', claws: true } }), { opacity: .8 }));

    scene('Pounce', 'forest', (r, p) => BG.forest(p, r) +
        K.speedLines(r, 260, 330, 18, 240, '#d8ffcf', -.3, 200) + K.groundShadow(500, 480, 220) + put('beast', 520, 300, -16, 1.3));

    scene('Blood Trail', 'blood', (r, p) => BG.street(p, r, { moon: false, lampX: 90, lampX2: 330 }) +
        [[160, 560, 30], [290, 530, 26], [410, 505, 22], [520, 485, 18], [610, 470, 15]].map(([x, y, k]) => K.puddle(x, y, k * 1.7, k * .5)).join('') +
        [[220, 548], [350, 520], [466, 496], [566, 478]].map(([x, y]) => G(C(0, 0, 9, { fill: '#8a0a14' }) + C(-10, -12, 4.5, { fill: '#8a0a14' }) + C(0, -16, 4.5, { fill: '#8a0a14' }) + C(10, -12, 4.5, { fill: '#8a0a14' }), { transform: `translate(${x} ${y}) rotate(70) scale(1 .6)` })).join('') +
        put('beast', 740, 330, -4, .72));

    scene('Maul', 'blood', (r, p) => BG.void(p, r) +
        put('jaws', 500, 330, 0, 1.12) + K.drops(r, 500, 470, 8, 300, 40));

    scene('Spawn Pool', 'poison', (r, p) => BG.cave(p, r) +
        E(500, 470, 330, 70, { fill: K.rad('ooze'), class: 'o' }) + E(500, 462, 280, 50, { fill: '#e2ff9e', opacity: .35 }) +
        put('minion', 380, 370, -8, .75) + put('minion', 620, 360, 8, .85, { flip: true }) + put('blob', 500, 420, 0, .5) +
        K.bubbles(r, 500, 440, 24, 520, 80, '#d8ff9a'));

    scene('Absorb', 'poison', (r, p) => BG.cave(p, r) +
        K.swirl(r, 500, 330, 240, '#b5ff4a', 10, -.15) + K.groundShadow(500, 470, 200) + put('blob', 500, 340, 0, 1.15) +
        K.bubbles(r, 500, 300, 18, 700, 300, '#d8ff9a') + K.drops(r, 240, 330, 4, 120, 120, '#8ad040') + K.drops(r, 760, 330, 4, 120, 120, '#8ad040'));

    scene('Hive Mind', 'poison', (r, p) => BG.cave(p, r) +
        put('tentacle', 330, 360, 30, .9) + put('tentacle', 670, 360, -30, .9, { flip: true }) + put('eye', 500, 280, 0, 1) +
        G([[180, 200], [820, 200], [240, 460], [760, 460], [140, 340], [860, 340]].map(([x, y]) => E(x - 8, y, 6, 3.5, { fill: '#b5ff4a' }) + E(x + 8, y, 6, 3.5, { fill: '#b5ff4a' })).join(''), { filter: 'url(#f-glow)' }));

    scene('Misdirection', 'void', (r, p) => BG.city(p, r) +
        G(put('crystal', 360, 320, 0, .95, { shadow: false }), { opacity: .25 }) + K.speedLines(r, 520, 300, 16, 180, '#d8b0ff', 0, 200) +
        K.groundShadow(620, 460, 110) + put('crystal', 620, 320, 0, .95, { opts: { rune: '#c87bff' } }) + K.swirl(r, 620, 300, 160, '#c87bff', 6));

    scene('Mirror Image', 'void', (r, p) => BG.dungeon(p, r, { torches: false }) +
        K.groundShadow(500, 480, 140) + put('mirror', 500, 300, 0, 1.15, { opts: { inner: K.G(K.parts.hood({ eyes: '#e0a0ff' }), { transform: 'translate(0 10) scale(.55)', opacity: .85 }) } }) +
        K.swirl(r, 500, 300, 220, '#c87bff', 8) + K.motes(r, 50, '#e0b8ff', [250, 80, 500, 400]));

    scene('Pickpocket', 'void', (r, p) => BG.street(p, r) +
        K.groundShadow(560, 470, 120) + put('pouch', 580, 370, 8, .95) + put('hand', 420, 290, 24, 1.25, { opts: { mat: 'leather' } }) +
        put('coin', 660, 470, 0, .8) + K.motes(r, 30, '#ffd080', [480, 250, 260, 200]));

    // ================= TOKENS =================
    const TOKENS = {
        'players/hawk': r => { const pal = PAL.dawn; return { pal, crop: { x: 194, y: 0, width: 611, height: 611 }, body: BG.sky(pal, r, { lx: 500, ly: 200 }) + K.put('hawk', 500, 300, 0, 1.3) }; },
    };

    root.CardScenes = S; root.TokenScenes = TOKENS;
    if (typeof module !== 'undefined') module.exports = { CardScenes: S, TokenScenes: TOKENS };
})(typeof window !== 'undefined' ? window : globalThis);
