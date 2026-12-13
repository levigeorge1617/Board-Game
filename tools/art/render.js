// Render card art: node tools/art/render.js [name ...]   (no names = every scene)
// Writes cards/<slug>.jpg (and players/hawk.jpg) and prints a name → path map.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..');
const { CARD_SCENES, EXTRA_SCENES } = require('./specs.js');
const slug = n => n.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

(async () => {
    const want = process.argv.slice(2);
    const jobs = [];
    for (const [name, spec] of Object.entries(CARD_SCENES)) if (!want.length || want.includes(name)) jobs.push({ name, out: `cards/${slug(name)}.jpg`, spec });
    for (const [out, spec] of Object.entries(EXTRA_SCENES)) if (!want.length || want.includes(out)) jobs.push({ name: out, out: out + '.jpg', spec });
    const browser = await chromium.launch();
    const page = await browser.newPage();
    page.on('pageerror', e => console.error('page error:', e.message));
    await page.setContent('<canvas id=c></canvas>');
    for (const f of ['painter.js', 'shapes.js']) await page.addScriptTag({ content: fs.readFileSync(path.join(__dirname, f), 'utf8') });
    for (const j of jobs) {
        const url = await page.evaluate(({ name, spec }) => {
            const c = document.getElementById('c');
            CardPainter.paint(c, Object.assign({ name }, spec));
            return c.toDataURL('image/jpeg', 0.86);
        }, j);
        fs.writeFileSync(path.join(ROOT, j.out), Buffer.from(url.split(',')[1], 'base64'));
        console.log(j.name, '->', j.out);
    }
    await browser.close();
})();
