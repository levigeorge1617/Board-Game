/*
 * Prefab buildings — ready-made templates for the Board editor's stamp tool.
 *
 * Every building is drawn on a 2x2 module grid (all widths, heights and arms are
 * even), so each one can be built from the same physical kit of 2x2 tiles:
 * floor, edge (1 wall), corner (2 walls), corridor (2 opposite walls), end
 * (3 walls), plus door variants of edge/corner. That keeps the printed prefab
 * buildings and the "build your own" kit interchangeable.
 *
 * Layout legend (one character per square):
 *   .  outside (not part of the building)
 *   w  wood floor    t  tile floor    s  stone floor
 * Walls are generated automatically around every inside square that borders an
 * outside square. `doors` turn one wall segment into a door; `inner` adds walls
 * (or doors) between two inside squares to split rooms.
 *   { x, y, side }  — a square of the layout and which of its edges:
 *                     'top' | 'bottom' | 'left' | 'right'
 */
const PREFAB_SPECS = [
    {
        id: 'shed', name: 'Shed', blurb: 'Small hideout, one way in.',
        layout: [
            'ww',
            'ww',
            'ww',
            'ww',
        ],
        doors: [{ x: 1, y: 3, side: 'bottom' }],
    },
    {
        id: 'cottage', name: 'Cottage', blurb: 'Square home with a stone hearth.',
        layout: [
            'wwws',
            'wwww',
            'wwww',
            'wwww',
        ],
        doors: [{ x: 1, y: 3, side: 'bottom' }],
    },
    {
        id: 'tavern', name: 'Tavern', blurb: 'L-shape: bar room and hall, joined inside.',
        layout: [
            'wwwwww',
            'wwwwww',
            'tttt..',
            'tttt..',
            'tttt..',
            'tttt..',
        ],
        doors: [{ x: 5, y: 1, side: 'right' }, { x: 0, y: 4, side: 'left' }],
        inner: [
            { x: 0, y: 1, side: 'bottom' }, { x: 1, y: 1, side: 'bottom', door: true },
            { x: 2, y: 1, side: 'bottom' }, { x: 3, y: 1, side: 'bottom' },
        ],
    },
    {
        id: 'shrine', name: 'Crossroads Shrine', blurb: 'Plus-shaped: four short arms, no straight sightline through.',
        layout: [
            '..ss..',
            '..ss..',
            'ssttss',
            'ssttss',
            '..ss..',
            '..ss..',
        ],
        doors: [{ x: 2, y: 0, side: 'top' }, { x: 3, y: 5, side: 'bottom' }],
    },
    {
        id: 'chapel', name: 'Chapel', blurb: 'T-shape: long nave, wide transept, tiled altar.',
        layout: [
            'sssttsss',
            'ssssssss',
            '..ssss..',
            '..ssss..',
            '..ssss..',
            '..ssss..',
        ],
        doors: [{ x: 3, y: 5, side: 'bottom' }, { x: 7, y: 1, side: 'right' }],
    },
    {
        id: 'manor', name: 'Manor', blurb: 'U-shape around an open courtyard — both doors face it.',
        layout: [
            'tttttttt',
            'tttttttt',
            'tt....tt',
            'tt....tt',
            'tt....tt',
            'tt....tt',
        ],
        doors: [{ x: 1, y: 4, side: 'right' }, { x: 6, y: 4, side: 'left' }],
        inner: [
            { x: 0, y: 1, side: 'bottom' }, { x: 1, y: 1, side: 'bottom', door: true },
            { x: 6, y: 1, side: 'bottom', door: true }, { x: 7, y: 1, side: 'bottom' },
        ],
    },
];

const PREFAB_FLOOR = { w: 'wood', t: 'tile', s: 'stone' };

// Turn a spec into a stamp template: { name, width, height, floors, edges }.
// edges use the board's encoding — "x,y" → { top, left } with 1 = wall, 2 = door,
// where `top` is the edge above square (x,y) and `left` the edge to its left.
function buildPrefab(spec) {
    const rows = spec.layout, h = rows.length, w = Math.max(...rows.map(r => r.length));
    const inside = (x, y) => y >= 0 && y < h && x >= 0 && x < w && PREFAB_FLOOR[rows[y][x]] !== undefined;
    const floors = {}, edges = {};
    const set = (x, y, k, v) => { const key = `${x},${y}`; edges[key] = edges[key] || { top: 0, left: 0 }; edges[key][k] = v; };
    // an edge of square (x,y) → the board edge record that stores it
    const edgeOf = (x, y, side) => side === 'top' ? [x, y, 'top'] : side === 'bottom' ? [x, y + 1, 'top']
        : side === 'left' ? [x, y, 'left'] : [x + 1, y, 'left'];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        if (!inside(x, y)) continue;
        floors[`${x},${y}`] = PREFAB_FLOOR[rows[y][x]];
        if (!inside(x, y - 1)) set(...edgeOf(x, y, 'top'), 1);
        if (!inside(x, y + 1)) set(...edgeOf(x, y, 'bottom'), 1);
        if (!inside(x - 1, y)) set(...edgeOf(x, y, 'left'), 1);
        if (!inside(x + 1, y)) set(...edgeOf(x, y, 'right'), 1);
    }
    (spec.inner || []).forEach(e => set(...edgeOf(e.x, e.y, e.side), e.door ? 2 : 1));
    (spec.doors || []).forEach(e => set(...edgeOf(e.x, e.y, e.side), 2));
    return { name: spec.name, width: w, height: h, floors, edges };
}

const PREFAB_BUILDINGS = PREFAB_SPECS.map(spec => Object.assign(buildPrefab(spec), {
    id: spec.id, blurb: spec.blurb, doors: (spec.doors || []).length, squares: 0,
})).map(p => Object.assign(p, { squares: Object.keys(p.floors).length }));

// Floor colors shared by the board renderer and the prefab thumbnails.
const FLOOR_COLORS = {
    grass: '#345e37', mud: '#5c4033', path: '#7a6b58',
    tile: '#94442a', wood: '#9a5a32', stone: '#5b5e62',
};

// A small SVG picture of a template (floors, walls, doors) for the sidebar.
function prefabThumb(t, px) {
    px = px || 9;
    const W = t.width * px, H = t.height * px;
    let s = `<svg class="prefab-thumb" viewBox="-2 -2 ${W + 4} ${H + 4}" width="${W + 4}" height="${H + 4}">`;
    Object.keys(t.floors).forEach(k => {
        const [x, y] = k.split(',').map(Number);
        s += `<rect x="${x * px}" y="${y * px}" width="${px}" height="${px}" fill="${FLOOR_COLORS[t.floors[k]] || '#444'}"/>`;
    });
    Object.keys(t.edges).forEach(k => {
        const [x, y] = k.split(',').map(Number), e = t.edges[k];
        const col = v => v === 2 ? '#ffcc00' : '#d7dde2', wd = v => v === 2 ? 2.6 : 1.8;
        if (e.top) s += `<line x1="${x * px}" y1="${y * px}" x2="${(x + 1) * px}" y2="${y * px}" stroke="${col(e.top)}" stroke-width="${wd(e.top)}" stroke-linecap="square"/>`;
        if (e.left) s += `<line x1="${x * px}" y1="${y * px}" x2="${x * px}" y2="${(y + 1) * px}" stroke="${col(e.left)}" stroke-width="${wd(e.left)}" stroke-linecap="square"/>`;
    });
    return s + '</svg>';
}
