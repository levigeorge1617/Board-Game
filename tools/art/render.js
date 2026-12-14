// Render the card illustrations: node tools/art/render.js [name ...]   (no names = all)
// Writes cards/<slug>.jpg for each card scene and players/hawk.jpg for the hawk token.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..');
require('./kit.js');
const { CardScenes, TokenScenes } = require('./scenes.js');
const K = globalThis.CardKit;
const slug = n => n.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

(async () => {
    const want = process.argv.slice(2);
    const jobs = [];
    for (const [name, fn] of Object.entries(CardScenes)) if (!want.length || want.includes(name)) jobs.push({ name, out: `cards/${slug(name)}.jpg`, fn });
    for (const [out, fn] of Object.entries(TokenScenes)) if (!want.length || want.includes(out)) jobs.push({ name: out, out: out + '.jpg', fn });
    const browser = await chromium.launch();
    const page = await browser.newPage({ viewport: { width: K.W, height: K.H } });
    for (const j of jobs) {
        const sc = j.fn(K.rng(K.hash(j.name)));
        await page.setContent(`<!doctype html><html><body style="margin:0;background:#000">${K.svg(sc.body, sc.pal)}</body></html>`);
        await page.screenshot({ path: path.join(ROOT, j.out), type: 'jpeg', quality: 90, clip: sc.crop || { x: 0, y: 0, width: K.W, height: K.H } });
        console.log(j.name, '->', j.out);
    }
    await browser.close();
})();
