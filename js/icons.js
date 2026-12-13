/*
 * Heroes vs Monster — game icon set.
 *
 * Each icon depicts the game MECHANIC or OBJECT it stands for (attack = a sword
 * strike, rolls = tumbling dice, flee = a figure running off, move = footsteps,
 * speed = a winged boot…). Flat two-tone glyphs in the same family as the
 * objective gem, coloured per meaning in css (.gi-<key>).
 *
 * Use: GameIcons.svg('attack') in templates, <span data-gi="attack"></span> in
 * static HTML. Glyphs that live inside rules TEXT (⚔ 🛡 ☠ ❤ in card and hero
 * text) are swapped for their icon automatically by a MutationObserver.
 * GameIcons.image(key, color) gives an Image for canvas drawing (board tokens).
 */
(function (g) {
    'use strict';
    const C = 'currentColor';
    const DARK = 'fill="#000" fill-opacity=".3"';
    const LIGHT = 'fill="#fff" fill-opacity=".32"';
    const ST = (w) => `fill="none" stroke="${C}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;

    // cog outline (generated)
    const cog = (() => {
        let d = '';
        for (let i = 0; i < 16; i++) {
            const a0 = i / 16 * Math.PI * 2 + .07, a1 = (i + 1) / 16 * Math.PI * 2 - .07, r = i % 2 ? 7.6 : 10.4;
            const p = (a) => `${(12 + r * Math.cos(a)).toFixed(2)} ${(12 + r * Math.sin(a)).toFixed(2)}`;
            d += (i ? 'L' : 'M') + p(a0) + 'L' + p(a1);
        }
        return d + 'Z';
    })();
    const die = (x, y, s, rot, pips) => {
        const cx = x + s / 2, cy = y + s / 2, q = s * .27;
        const P = { 1: [[0, 0]], 2: [[-1, -1], [1, 1]], 3: [[-1, -1], [0, 0], [1, 1]], 4: [[-1, -1], [1, -1], [-1, 1], [1, 1]], 5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]] }[pips];
        return `<g transform="rotate(${rot} ${cx} ${cy})"><rect x="${x}" y="${y}" width="${s}" height="${s}" rx="${s * .22}" fill="${C}"/>` +
            `<rect x="${x}" y="${y}" width="${s}" height="${s * .45}" rx="${s * .22}" ${LIGHT}/>` +
            P.map(([dx, dy]) => `<circle cx="${cx + dx * q}" cy="${cy + dy * q}" r="${s * .095}" fill="#1b1410"/>`).join('') + `</g>`;
    };
    const boot = `<path d="M7 3.5h5.2v8.2c0 .7.4 1.2 1.1 1.5l4.6 1.9c1.5.6 2.4 1.7 2.4 3.2v1.4H5.6c-.8 0-1.4-.6-1.4-1.4v-2.6c0-.9.4-1.6 1.2-2.1.5-.3.6-.7.6-1.2z" fill="${C}"/>` +
        `<path d="M4.2 17.4h16.1v1.2H4.2z" ${DARK}/>`;

    const SYM = {
        // ⚔ attack — a sword mid-swing with its slash arc
        attack: `<path d="M3.2 11.2C4 6 8.6 2.8 14 3.2" ${ST(1.7)} opacity=".6"/><path d="M5.6 13.2C6.4 9.2 9.6 6.8 13.4 6.6" ${ST(1.2)} opacity=".4"/>` +
            `<polygon points="20.7,3.3 20,7 10.6,16.4 7.6,13.4 17,4" fill="#eef2f5"/><polygon points="20.7,3.3 20,7 10.6,16.4 9.1,14.9" fill="#000" fill-opacity=".18"/>` +
            `<path d="M6.2 12.2l5.6 5.6" ${ST(2.4)}/><path d="M8.7 15.3l-3 3" ${ST(2.3)}/><circle cx="4.7" cy="19.3" r="1.7" fill="${C}"/>`,
        // 🛡 defense — a shield taking a blow
        defense: `<path d="M12.6 2.6 20 5.4v5.9c0 5-3.1 8.6-7.4 10.1-4.3-1.5-7.4-5.1-7.4-10.1V5.4z" fill="${C}"/>` +
            `<path d="M12.6 2.6v18.8c-4.3-1.5-7.4-5.1-7.4-10.1V5.4z" ${LIGHT}/><path d="M12.6 6.4v11M8.6 10.6h8" stroke="#000" stroke-opacity=".28" stroke-width="1.4"/>` +
            `<path d="M1.6 6.6l2.2 1M1.2 10.4h2.4M1.8 14.2l2-.8" ${ST(1.2)} opacity=".75"/>`,
        // ☠ skull face of the combat die (a hit)
        skull: `<path fill-rule="evenodd" fill="${C}" d="M12 2.6c-4.6 0-7.8 3.1-7.8 7.4 0 2.5 1.1 4.4 2.8 5.5v2.4c0 .7.5 1.2 1.2 1.2h7.6c.7 0 1.2-.5 1.2-1.2v-2.4c1.7-1.1 2.8-3 2.8-5.5 0-4.3-3.2-7.4-7.8-7.4zM7.5 9.6h3.4l-.5 3.2H8zm5.6 0h3.4L16 12.8h-2.4zM12 13.8l-1.1 2h2.2z"/>` +
            `<path d="M8.2 20h7.6v.4c0 .7-.5 1.2-1.2 1.2H9.4c-.7 0-1.2-.5-1.2-1.2z" fill="${C}"/><path d="M10.4 18.6v2.8M13.6 18.6v2.8" stroke="#1b1410" stroke-width=".9"/>`,
        // ❤ life — heart with a pulse
        life: `<path d="M12 21.2S4 16.5 2.6 10.8C1.6 6.9 4.2 3.8 7.6 3.8c1.9 0 3.4 1 4.4 2.5 1-1.5 2.5-2.5 4.4-2.5 3.4 0 6 3.1 5 7-1.4 5.7-9.4 10.4-9.4 10.4z" fill="${C}"/>` +
            `<path d="M3.6 11.6h4.2l1.6-3.2 2.6 6.2 1.8-3.6h6.4" fill="none" stroke="#fff" stroke-width="1.5" stroke-linejoin="round" stroke-linecap="round"/>`,
        // 🎲 rolls — a pair of tumbling dice
        roll: die(2.4, 3.2, 10.4, -18, 3) + die(10.2, 9.6, 11.6, 9, 5) + `<path d="M2.2 17.2c.9 2 2.6 3.4 4.8 3.9M1.2 13.8c.2 1 .5 1.8 1 2.6" ${ST(1.1)} opacity=".6"/>`,
        // grid roll — the monster drops onto a square of the grid
        grid: `<path d="M3 6.5h18M3 12.5h18M3 18.5h18M6 3.5v18M12 3.5v18M18 3.5v18" ${ST(1.1)} opacity=".55"/>` +
            `<rect x="12" y="12.5" width="6" height="6" fill="${C}" opacity=".55"/><circle cx="15" cy="15.5" r="5" ${ST(1.6)}/><path d="M15 8.6v3.2M15 19.2v3.2M8.1 15.5h3.2M18.7 15.5h3.2" ${ST(1.6)}/>`,
        // 🔒 locked (not unlocked yet)
        lock: `<path d="M8 10.6V7.8a4 4 0 0 1 8 0v2.8" ${ST(2.2)}/><rect x="5" y="10.2" width="14" height="11" rx="2.2" fill="${C}"/>` +
            `<circle cx="12" cy="14.6" r="1.6" fill="#1b1410"/><path d="M12 15.4v2.6" stroke="#1b1410" stroke-width="1.4" stroke-linecap="round"/>`,
        // 🧱 wall — a stretch of brick wall
        wall: `<rect x="2" y="5" width="20" height="15" rx="1" fill="${C}"/>` +
            `<path d="M2 10h20M2 15h20M7 5v5M14 5v5M20 5v5M4 10v5M10.5 10v5M17 10v5M7 15v5M14 15v5" stroke="#1b1410" stroke-opacity=".55" stroke-width="1.1"/><rect x="2" y="5" width="20" height="2" ${LIGHT}/>`,
        // Ghathag's barrier — a spiked wooden barricade
        barrier: `<path d="M3.5 21 9 5.5M20.5 21 15 5.5" ${ST(2.2)}/><rect x="1.5" y="10" width="21" height="3.6" rx=".8" fill="${C}"/><rect x="1.5" y="15.2" width="21" height="3" rx=".8" fill="${C}"/>` +
            `<path d="M3 10 1.6 6.6 5 10M8.4 10l-.6-4.2L10.8 10M13.6 10l1-4 2 4M19 10l2.4-3.4-.2 3.4" fill="${C}"/><rect x="1.5" y="10" width="21" height="1.2" ${LIGHT}/>`,
        // 🦅 the Hunter's hawk — wings spread in flight
        pet: `<path fill="${C}" d="M12 4.3c1.1 0 1.8.8 1.8 1.8 0 .8-.3 1.4-.5 1.9q4.8-1.6 9.7-.5l-1.2 2.5-.8-.6-.8 2.2-1-.8-1 2-1.2-.8-1 1.6-2.4-.6v2.4l1 4.2L12 21l-2.6-1.4 1-4.2V13l-2.4.6-1-1.6-1.2.8-1-2-1 .8-.8-2.2-.8.6L1 7.5q4.9-1.1 9.7.5c-.2-.5-.5-1.1-.5-1.9 0-1 .7-1.8 1.8-1.8z"/>` +
            `<path d="M11.2 7.1h1.6L12 8.7z" fill="#ffd23a"/><circle cx="11.1" cy="5.9" r=".5" fill="#1b1410"/><circle cx="12.9" cy="5.9" r=".5" fill="#1b1410"/>` +
            `<path d="M4.6 9.2l2.6 1.2M7.4 8.9l2.4 1.4M19.4 9.2l-2.6 1.2M16.6 8.9l-2.4 1.4M12 13.6v5.6" stroke="#000" stroke-opacity=".28" stroke-width="1" fill="none"/>`,
        // 👹 the monster — horned, fanged
        monster: `<path fill="${C}" d="M22 21.6c.6-5.4.6-11-.6-15.4-2.2-2.6-5.8-3.4-8.6-2.4L14.4 1l-3.8 2.4C8.4 4.1 6.6 5.4 5.2 7L1.6 8.2l2.2 1.6-1.8 1.6 4 .4 1.4-1 1.6 1.6-3.4 3.2-3.2-.2 2.2 2 3.4.2 3-2.2c1 2.8 2.6 4.8 5.2 6.2z"/>` +
            `<path d="M9.6 6.8l3.2.8-2.6 1z" fill="#ffd23a"/><path d="M3.4 9.6l.8 1.4.6-1.6M5.8 15.4l.8-1.4.7 1.3" fill="#fff"/><path d="M15 8.6c1.6 2.6 1.8 6 .8 9.4M18.6 7c1.4 3.6 1.4 8 .2 12" stroke="#000" stroke-opacity=".28" stroke-width="1.1" fill="none"/>`,
        minion: `<path fill-rule="evenodd" fill="${C}" d="M12 2.6c1.9 0 3.3 1.4 3.3 3.2 0 .5-.1 1-.3 1.4l2.2-2.6-.4 3.6c.5.6 1.2 1.8 1.8 3.6l2.4 2.6-1.4 1.2-2-1.6V21h-2.6l-.8-4.4h-2.4L11 21H8.4v-7.6l-2 1.6L5 13.8l2.4-2.6c.6-1.8 1.3-3 1.8-3.6l-.4-3.6L11 7.2c-.2-.4-.3-.9-.3-1.4 0-1.8 1.4-3.2 3.3-3.2zM11 5.2l1.6.9-1.4.5zm4 0-1.6.9 1.4.5z" transform="translate(-2 0)"/>`,
        // 👁 sight / range
        sight: `<path d="M1.5 12C4.2 7.4 7.8 5.3 12 5.3s7.8 2.1 10.5 6.7c-2.7 4.6-6.3 6.7-10.5 6.7S4.2 16.6 1.5 12z" fill="${C}"/>` +
            `<circle cx="12" cy="12" r="4.3" fill="#10302f"/><circle cx="12" cy="12" r="2.6" fill="${C}" opacity=".55"/><circle cx="12" cy="12" r="1.3" fill="#081010"/><circle cx="13.4" cy="10.7" r=".9" fill="#fff"/>`,
        // 📜 the event log — an open chronicle
        log: `<path d="M12 6.2C9.6 4.4 6.4 3.8 2.6 4.2v14.6c3.8-.4 7 .2 9.4 2 2.4-1.8 5.6-2.4 9.4-2V4.2c-3.8-.4-7 .2-9.4 2z" fill="${C}"/>` +
            `<path d="M12 6.2v14.6" stroke="#000" stroke-opacity=".35" stroke-width="1.1"/><path d="M4.8 8.2c1.8 0 3.4.3 4.8 1M4.8 11.2c1.8 0 3.4.3 4.8 1M4.8 14.2c1.8 0 3.4.3 4.8 1M14.4 9.2c1.4-.7 3-1 4.8-1M14.4 12.2c1.4-.7 3-1 4.8-1M14.4 15.2c1.4-.7 3-1 4.8-1" stroke="#1b1410" stroke-opacity=".55" stroke-width=".9" fill="none"/>`,
        // ☼ action — a hand doing something
        action: `<path d="M8.6 18.6c-1.6-1.2-2.8-3-3.6-5L3.8 10.8c-.3-.8.6-1.4 1.3-.9l2 1.7V5.8c0-.8.6-1.3 1.3-1.3s1.3.6 1.3 1.3v4.6h.6V4.2c0-.8.6-1.3 1.3-1.3s1.3.6 1.3 1.3v6.2h.6V5c0-.8.6-1.3 1.3-1.3s1.3.6 1.3 1.3v5.6h.6V7.2c0-.8.6-1.3 1.3-1.3s1.3.6 1.3 1.3v6.2c0 2.2-.8 4-2.2 5.2z" fill="${C}"/>` +
            `<rect x="7.4" y="18.4" width="10.6" height="4" rx="1" fill="${C}"/><rect x="7.4" y="18.4" width="10.6" height="1.3" ${DARK}/><circle cx="9.6" cy="20.8" r=".7" fill="#1b1410"/><circle cx="15.8" cy="20.8" r=".7" fill="#1b1410"/>` +
            `<path d="M20.6 1.4l.6 1.8 1.8.6-1.8.6-.6 1.8-.6-1.8-1.8-.6 1.8-.6z" fill="${C}"/><path d="M8.2 11.6V5.8c0-.5.3-.9.7-1.1v6.9z" ${LIGHT}/>`,
        // ֍ move — footsteps
        move: `<path d="M7.6 2.6c1.9 0 3 2 2.9 4.8-.1 2.5-1 4.1-2.7 4.2-1.8.1-2.9-1.6-2.9-4.3 0-2.7 1.1-4.7 2.7-4.7z" fill="${C}"/><ellipse cx="7.9" cy="14.2" rx="1.9" ry="1.4" fill="${C}"/>` +
            `<path d="M16.6 8.6c1.6 0 2.7 2 2.7 4.7 0 2.7-1.1 4.4-2.9 4.3-1.7-.1-2.6-1.7-2.7-4.2-.1-2.8 1-4.8 2.9-4.8z" fill="${C}"/><ellipse cx="16.3" cy="20.2" rx="1.9" ry="1.4" fill="${C}"/>`,
        // speed — a winged boot
        speed: boot + `<path d="M7 5.6C4.4 5.2 2.6 4 1.8 2.2c1.9.6 3.5.7 5.2.6M7 8.6C4 8.4 2.2 7.4 1.1 6c2 .4 3.9.5 5.9.4M7 11.4c-2.6 0-4.4-.8-5.6-2 2 .2 3.8.2 5.6 0" fill="${C}" opacity=".7"/>`,
        // 🏃 flee — a figure running away
        flee: `<circle cx="16" cy="4.2" r="2.2" fill="${C}"/><path d="M14.4 7.6 11.8 13M14.4 8.6l3.4 2 1.6-1.2M14 8.4l-3.6.6-1.6 2.4M11.8 13l3.4 2.6-1.2 4.8M11.8 13l-3 3.6H5.2" ${ST(2.4)}/>` +
            `<path d="M1.2 8h3.6M.6 12h3.4M1.6 16h2.4" ${ST(1.3)} opacity=".6"/>`,
        // ⚡ any time — an instant reaction, on anyone's turn
        anytime: `<path d="M20.2 9.4A8.6 8.6 0 0 0 5 6.4M3.8 14.6A8.6 8.6 0 0 0 19 17.6" ${ST(1.6)} opacity=".6"/><path d="M5 2.6v3.8h3.8M19 21.4v-3.8h-3.8" ${ST(1.6)} opacity=".6"/>` +
            `<path d="M13.4 4 7.4 13h4l-1.2 7 6.4-9.4h-4.2z" fill="${C}"/>`,
        // ★ monster signature — the monster's claw mark
        claw: `<path d="M4.2 2.6c3.4 5.2 4.6 11 3.6 19 2.8-6.4 2.6-13.4-3.6-19zM10.2 1.6c3.4 5.6 4.4 11.6 3 19.6 3.2-6.8 3-14-3-19.6zM16.4 2.6c3 5.2 3.8 10.6 2.6 18 3-6.4 2.8-13-2.6-18z" fill="${C}" stroke="${C}" stroke-width="1.2" stroke-linejoin="round"/>`,
        // ⚖ balanced fighter
        balance: `<rect x="11" y="3.4" width="2" height="15.6" fill="${C}"/><rect x="3.4" y="5.4" width="17.2" height="1.8" rx=".9" fill="${C}"/><circle cx="12" cy="4" r="1.6" fill="${C}"/>` +
            `<path d="M4.4 7.2 2 13.2M4.4 7.2l2.4 6M19.6 7.2 17.2 13.2M19.6 7.2l2.4 6" ${ST(.9)}/><path d="M1.4 13.2h6a3 2.2 0 0 1-6 0zM16.6 13.2h6a3 2.2 0 0 1-6 0z" fill="${C}"/><rect x="7.6" y="19" width="8.8" height="2.6" rx="1" fill="${C}"/>`,
        // ✦ resolves when drawn — a card drawn off the deck
        draw: `<rect x="3" y="9" width="11" height="13" rx="1.6" fill="${C}" opacity=".45"/><rect x="5.4" y="7" width="11" height="13" rx="1.6" fill="${C}" opacity=".7"/>` +
            `<rect x="9.6" y="3.6" width="11" height="13" rx="1.6" fill="${C}" transform="rotate(12 15 10)"/><path d="M15.4 12.6V6.8M12.9 9.1l2.5-2.5 2.5 2.5" stroke="#1b1410" stroke-width="1.5" fill="none" stroke-linecap="round" stroke-linejoin="round" transform="rotate(12 15 10)"/>`,
        // 🌐 online play
        online: `<circle cx="12" cy="12" r="9.2" fill="${C}" opacity=".3"/><circle cx="12" cy="12" r="9.2" ${ST(1.5)}/><path d="M2.8 12h18.4M12 2.8c-3.2 2.6-3.2 15.8 0 18.4M12 2.8c3.2 2.6 3.2 15.8 0 18.4M4.6 6.8h14.8M4.6 17.2h14.8" ${ST(1.1)}/>`,
        // 🔗 invite link
        link: `<path d="M10.2 13.8a4 4 0 0 0 5.7 0l3.5-3.5a4 4 0 0 0-5.7-5.7l-1.4 1.4" ${ST(2.2)}/><path d="M13.8 10.2a4 4 0 0 0-5.7 0l-3.5 3.5a4 4 0 0 0 5.7 5.7l1.4-1.4" ${ST(2.2)}/>`,
        warn: `<path d="M12 2.4 22.4 20.6H1.6z" fill="${C}"/><path d="M12 8.6v6" stroke="#1b1410" stroke-width="2.2" stroke-linecap="round"/><circle cx="12" cy="17.6" r="1.3" fill="#1b1410"/>`,
        gear: `<path fill-rule="evenodd" fill="${C}" d="${cog}M12 8.6a3.4 3.4 0 1 0 0 6.8 3.4 3.4 0 0 0 0-6.8z"/>`,
        // board editor — a map grid and a pencil
        board: `<rect x="2.4" y="4.4" width="15" height="15" rx="1.2" fill="${C}" opacity=".35"/><path d="M2.4 9.4h15M2.4 14.4h15M7.4 4.4v15M12.4 4.4v15" ${ST(1)}/><path d="M2.4 4.4h15v15h-15z" ${ST(1.4)}/>` +
            `<path d="M21.6 6.8 13 15.4l-3 .8.8-3 8.6-8.6z" fill="${C}"/><path d="M10.8 13.2l1.6 1.6" stroke="#1b1410" stroke-width="1"/>`,
        // card designer — a card and a quill pen
        cards: `<rect x="2.6" y="3" width="12.4" height="17.4" rx="1.8" fill="${C}"/><rect x="4.6" y="5" width="8.4" height="6.4" rx=".8" ${DARK}/><path d="M4.8 13.8h8M4.8 16.4h6" stroke="#1b1410" stroke-opacity=".5" stroke-width="1.1"/>` +
            `<path d="M21.8 2.6c-4 1-7.4 4.6-8.6 10.2l-.8 3.6 1.4-.2c1.6-3.4 3.4-5.4 5.4-6.2l-2.2-.4c1.8-.8 3-1.6 3.6-2.6l-1.8-.2c1.4-1.2 2.4-2.6 3-4.2z" fill="${C}" opacity=".85"/>`,
        // paint-bucket fill tool
        bucket: `<path d="M11 2.6 19.8 11.4l-7.6 7.6c-.8.8-2 .8-2.8 0L3.6 13.2c-.8-.8-.8-2 0-2.8z" fill="${C}"/><path d="M3.6 10.4h14.8" stroke="#000" stroke-opacity=".3" stroke-width="1.2"/>` +
            `<path d="M20.6 14.4c1 1.6 1.6 2.7 1.6 3.6a1.6 1.6 0 0 1-3.2 0c0-.9.6-2 1.6-3.6z" fill="${C}"/><path d="M11 2.6 8.2 5.4" ${ST(1.4)}/>`,
        // ✚ add a clone — the piece and its dashed copy
        clone: `<path d="M9.4 4.2a3.2 3.2 0 1 1 0 6.4 3.2 3.2 0 0 1 0-6.4zM3.4 20.2c0-3.6 2.6-6.6 6-6.6s6 3 6 6.6z" fill="${C}"/>` +
            `<path d="M15.6 6.2a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM12.6 15.2c.9-.6 1.9-.9 3-.9 3.2 0 5.6 2.8 5.6 6.2H17" ${ST(1.3)} stroke-dasharray="2 1.6"/>`,
        // ⚔ play mode — a game pawn
        play: `<circle cx="12" cy="5.6" r="3.4" fill="${C}"/><path d="M8.8 10.4h6.4l-1 3.4 3.4 5.4H6.4l3.4-5.4z" fill="${C}"/><rect x="4.6" y="18.8" width="14.8" height="2.8" rx="1.2" fill="${C}"/><path d="M9.6 5.6a2.4 2.4 0 0 1 2.4-2.4" stroke="#fff" stroke-opacity=".45" stroke-width="1.1" fill="none"/>`,
        // a fallen hero's gravestone
        grave: `<path d="M6 21V9.6C6 5.8 8.6 3 12 3s6 2.8 6 6.6V21z" fill="${C}"/><rect x="3.6" y="19.4" width="16.8" height="2.4" rx="1" fill="${C}" opacity=".7"/>` +
            `<path d="M12 7.4v7.2M9.2 10h5.6" stroke="#1b1410" stroke-opacity=".55" stroke-width="1.6" stroke-linecap="round"/><path d="M15.4 5.6l-1.4 2.6 1 1.4" stroke="#1b1410" stroke-opacity=".4" stroke-width=".8" fill="none"/>`,
    };

    // Glyphs in rules TEXT (card / hero / monster text, guide strings) → icon.
    const GLYPH = {
        '⚔': 'attack', '🗡': 'attack', '🛡': 'defense', '⛨': 'defense', '☠': 'skull', '💀': 'skull', '❤': 'life', '♥': 'life',
        '🎲': 'roll', '🔒': 'lock', '🧱': 'barrier', '🐾': 'pet', '👹': 'monster', '👁': 'sight', '📜': 'log',
        '⏳': 'action', '⌛': 'action', '⚡': 'anytime', '★': 'claw', '⭐': 'claw', '🎯': 'roll', '🏃': 'flee', '⚖': 'balance',
        '👣': 'move', '✦': 'draw', '🌐': 'online', '🔗': 'link', '⚠': 'warn', '⚙': 'gear', '🛠': 'board', '🎴': 'cards',
        '🪣': 'bucket', '✚': 'clone',
    };
    const RE = new RegExp('(' + Object.keys(GLYPH).map(k => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')\\uFE0F?', 'gu');

    const svg = key => `<svg class="gi gi-p gi-${key}" viewBox="0 0 24 24" aria-hidden="true"><use href="#gi-${key}"/></svg>`;
    function html(s) { return String(s).replace(RE, (m, ch) => svg(GLYPH[ch])); }

    function installSprite() {
        if (document.getElementById('gi-sprite')) return;
        const div = document.createElement('div');
        div.innerHTML = `<svg id="gi-sprite" xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute;width:0;height:0;overflow:hidden" aria-hidden="true">` +
            Object.entries(SYM).map(([k, v]) => `<symbol id="gi-${k}" viewBox="0 0 24 24">${v}</symbol>`).join('') + `</svg>`;
        document.body.insertBefore(div.firstChild, document.body.firstChild);
    }

    // ---- placeholders + glyph swap -------------------------------------------
    const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'CANVAS', 'svg', 'SVG', 'TITLE', 'CODE', 'PRE']);
    function skip(el) {
        for (let e = el; e && e !== document.body; e = e.parentNode)
            if (e.nodeType === 1 && (SKIP.has(e.nodeName) || e.isContentEditable || (e.classList && e.classList.contains('no-icons')))) return true;
        return false;
    }
    function swapText(node) {
        const txt = node.nodeValue; RE.lastIndex = 0;
        if (!txt || !RE.test(txt)) return;
        const parent = node.parentNode; if (!parent || skip(parent)) return;
        if (parent.nodeName === 'OPTION' || parent.nodeName === 'SELECT') { node.nodeValue = txt.replace(RE, '').replace(/^\s+/, ''); return; }
        const span = document.createElement('span');
        span.innerHTML = html(txt.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])));
        const frag = document.createDocumentFragment();
        while (span.firstChild) frag.appendChild(span.firstChild);
        parent.replaceChild(frag, node);
    }
    function fillPlaceholders(root) {
        if (!root.querySelectorAll) return;
        const list = root.matches && root.matches('[data-gi]') ? [root] : [];
        root.querySelectorAll('[data-gi]').forEach(e => list.push(e));
        list.forEach(e => { if (!e.firstChild) e.innerHTML = svg(e.getAttribute('data-gi')); });
    }
    function sweep(root) {
        if (!root) return;
        if (root.nodeType === 3) return swapText(root);
        if (root.nodeType !== 1 || skip(root)) return;
        fillPlaceholders(root);
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
        const list = []; let n; while ((n = walker.nextNode())) list.push(n);
        list.forEach(swapText);
    }
    function start() {
        installSprite();
        sweep(document.body);
        new MutationObserver(muts => muts.forEach(m => {
            if (m.type === 'characterData') swapText(m.target); else m.addedNodes.forEach(sweep);
        })).observe(document.body, { childList: true, subtree: true, characterData: true });
    }

    // ---- canvas images (board tokens) ----------------------------------------
    const imgCache = {};
    function image(key, color) {
        const id = key + '|' + (color || '');
        if (imgCache[id]) return imgCache[id];
        const s = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="96" height="96" style="color:${color || '#eee'}">${SYM[key] || ''}</svg>`;
        const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
        return (imgCache[id] = img);
    }

    g.GameIcons = { html, svg, image, sweep, keys: Object.keys(SYM), glyphs: GLYPH, raw: SYM };
    if (typeof document !== 'undefined') {
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
    }
})(typeof window !== 'undefined' ? window : globalThis);
