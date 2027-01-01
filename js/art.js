/*
 * Art: small copies of the game art for everywhere it is shown small (board
 * pieces, seat chips, hand cards, deck backs). tools/thumbs.py makes them. Art
 * added later has no small copy until that is run again, so both helpers fall
 * back to the original file.
 */
window.Art = {
    small(src) { return /^(players|cards|css)\/[^/]+\.(jpe?g|png)$/i.test(src || '') ? `thumbs/${src}.jpg` : src; },
    // <img> markup for a small copy
    img(src, cls, alt) {
        const e = s => String(s || '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
        return `<img class="${e(cls)}" src="${e(this.small(src))}" data-full="${e(src)}" alt="${e(alt)}" draggable="false" ` +
            `onerror="this.onerror=null;this.src=this.dataset.full">`;
    },
};
