// Surprise tile art: one hand-drawn card per surprise, each with its own colour,
// picture and animation, so it's obvious at a glance what you just found.
// Drawn in the game's style: flat fills, thick ink outlines.
import { SPECIALS, type Special, type Tile } from './board';

const INK = '#231f20';
const o = `stroke="${INK}" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"`;

interface Art { color: string; deep: string; tagline: string; svg: string }

export const ART: Record<Special | 'golden', Art> = {
  twist: {
    color: '#7b2ff7', deep: '#4b10b0', tagline: 'The tile decides for you.',
    svg: `<g class="a-spin"><path d="M63.0 60.0 L63.3 60.2 L63.5 60.5 L63.7 60.8 L63.9 61.2 L64.0 61.5 L64.1 62.0 L64.2 62.4 L64.3 62.8 L64.2 63.3 L64.2 63.8 L64.1 64.3 L63.9 64.8 L63.7 65.2 L63.5 65.7 L63.2 66.2 L62.8 66.7 L62.4 67.1 L61.9 67.5 L61.4 67.9 L60.9 68.2 L60.3 68.5 L59.6 68.8 L59.0 69.0 L58.3 69.2 L57.5 69.3 L56.8 69.3 L56.0 69.3 L55.2 69.2 L54.4 69.1 L53.6 68.8 L52.8 68.5 L52.0 68.2 L51.2 67.7 L50.5 67.2 L49.7 66.7 L49.0 66.0 L48.4 65.3 L47.8 64.5 L47.2 63.7 L46.7 62.8 L46.3 61.9 L45.9 60.9 L45.7 59.8 L45.4 58.8 L45.3 57.7 L45.3 56.5 L45.3 55.4 L45.4 54.2 L45.7 53.1 L46.0 51.9 L46.4 50.7 L46.9 49.6 L47.5 48.5 L48.2 47.4 L49.0 46.4 L49.9 45.4 L50.8 44.5 L51.9 43.6 L53.0 42.8 L54.2 42.1 L55.4 41.5 L56.8 40.9 L58.2 40.5 L59.6 40.1 L61.1 39.9 L62.6 39.7 L64.1 39.7 L65.6 39.8 L67.2 40.0 L68.7 40.4 L70.3 40.8 L71.8 41.4 L73.3 42.1 L74.7 42.9 L76.1 43.9 L77.5 44.9 L78.7 46.1 L79.9 47.4 L81.0 48.7 L82.0 50.2 L82.9 51.7 L83.7 53.4 L84.4 55.1 L85.0 56.8 L85.4 58.7 L85.7 60.5 L85.8 62.4 L85.9 64.4 L85.7 66.3 L85.4 68.3 L85.0 70.2 L84.4 72.1 L83.7 74.0 L82.8 75.9 L81.8 77.7 L80.7 79.4 L79.4 81.1 L77.9 82.6 L76.4 84.1 L74.7 85.5 L72.9 86.7 L71.0 87.8 L69.0 88.8 L67.0 89.6 L64.8 90.3 L62.6 90.9 L60.3 91.2 L58.0 91.4 L55.7 91.5 L53.3 91.3 L51.0 91.0 L48.7 90.5 L46.3 89.8 L44.1 89.0 L41.8 88.0 L39.7 86.8 L37.6 85.4 L35.6 83.9 L33.7 82.2 L32.0 80.4 L30.3 78.4 L28.8 76.3 L27.5 74.1 L26.3 71.7 L25.2 69.3 L24.4 66.8 L23.7 64.2 L23.3 61.5 L23.0 58.8 L22.9 56.1 L23.0 53.3 L23.4 50.6 L23.9 47.8 L24.6 45.1 L25.6 42.5 L26.7 39.9 L28.1 37.3 L29.6 34.9 L31.4 32.5 L33.3 30.3 L35.4 28.2 L37.6 26.3 L40.0 24.5 L42.5 22.9 L45.2 21.5 L48.0 20.2 L50.9 19.2 L53.9 18.4 L56.9 17.8 L60.0 17.4 L63.1 17.3 L66.3 17.4 L69.5 17.7 L72.6 18.2 L75.7 19.0 L78.8 20.0 L81.8 21.3 L84.7 22.8 L87.6 24.5 L90.3 26.4 L92.8 28.5 L95.3 30.8 L97.5 33.3 L99.6 36.0 L101.5 38.9 L103.1 41.9 L104.6 45.0 L105.8 48.2 L106.8 51.6 L107.6 55.0 L108.1 58.5 L108.3 62.0 L108.3 65.6 L108.1 69.2 L107.5 72.7 L106.7 76.3 L105.6 79.7 L104.3 83.2 L102.7 86.5 L100.9 89.7" fill="none" stroke="${INK}" stroke-width="15" stroke-linecap="round" stroke-linejoin="round"/>
      <path d="M63.0 60.0 L63.3 60.2 L63.5 60.5 L63.7 60.8 L63.9 61.2 L64.0 61.5 L64.1 62.0 L64.2 62.4 L64.3 62.8 L64.2 63.3 L64.2 63.8 L64.1 64.3 L63.9 64.8 L63.7 65.2 L63.5 65.7 L63.2 66.2 L62.8 66.7 L62.4 67.1 L61.9 67.5 L61.4 67.9 L60.9 68.2 L60.3 68.5 L59.6 68.8 L59.0 69.0 L58.3 69.2 L57.5 69.3 L56.8 69.3 L56.0 69.3 L55.2 69.2 L54.4 69.1 L53.6 68.8 L52.8 68.5 L52.0 68.2 L51.2 67.7 L50.5 67.2 L49.7 66.7 L49.0 66.0 L48.4 65.3 L47.8 64.5 L47.2 63.7 L46.7 62.8 L46.3 61.9 L45.9 60.9 L45.7 59.8 L45.4 58.8 L45.3 57.7 L45.3 56.5 L45.3 55.4 L45.4 54.2 L45.7 53.1 L46.0 51.9 L46.4 50.7 L46.9 49.6 L47.5 48.5 L48.2 47.4 L49.0 46.4 L49.9 45.4 L50.8 44.5 L51.9 43.6 L53.0 42.8 L54.2 42.1 L55.4 41.5 L56.8 40.9 L58.2 40.5 L59.6 40.1 L61.1 39.9 L62.6 39.7 L64.1 39.7 L65.6 39.8 L67.2 40.0 L68.7 40.4 L70.3 40.8 L71.8 41.4 L73.3 42.1 L74.7 42.9 L76.1 43.9 L77.5 44.9 L78.7 46.1 L79.9 47.4 L81.0 48.7 L82.0 50.2 L82.9 51.7 L83.7 53.4 L84.4 55.1 L85.0 56.8 L85.4 58.7 L85.7 60.5 L85.8 62.4 L85.9 64.4 L85.7 66.3 L85.4 68.3 L85.0 70.2 L84.4 72.1 L83.7 74.0 L82.8 75.9 L81.8 77.7 L80.7 79.4 L79.4 81.1 L77.9 82.6 L76.4 84.1 L74.7 85.5 L72.9 86.7 L71.0 87.8 L69.0 88.8 L67.0 89.6 L64.8 90.3 L62.6 90.9 L60.3 91.2 L58.0 91.4 L55.7 91.5 L53.3 91.3 L51.0 91.0 L48.7 90.5 L46.3 89.8 L44.1 89.0 L41.8 88.0 L39.7 86.8 L37.6 85.4 L35.6 83.9 L33.7 82.2 L32.0 80.4 L30.3 78.4 L28.8 76.3 L27.5 74.1 L26.3 71.7 L25.2 69.3 L24.4 66.8 L23.7 64.2 L23.3 61.5 L23.0 58.8 L22.9 56.1 L23.0 53.3 L23.4 50.6 L23.9 47.8 L24.6 45.1 L25.6 42.5 L26.7 39.9 L28.1 37.3 L29.6 34.9 L31.4 32.5 L33.3 30.3 L35.4 28.2 L37.6 26.3 L40.0 24.5 L42.5 22.9 L45.2 21.5 L48.0 20.2 L50.9 19.2 L53.9 18.4 L56.9 17.8 L60.0 17.4 L63.1 17.3 L66.3 17.4 L69.5 17.7 L72.6 18.2 L75.7 19.0 L78.8 20.0 L81.8 21.3 L84.7 22.8 L87.6 24.5 L90.3 26.4 L92.8 28.5 L95.3 30.8 L97.5 33.3 L99.6 36.0 L101.5 38.9 L103.1 41.9 L104.6 45.0 L105.8 48.2 L106.8 51.6 L107.6 55.0 L108.1 58.5 L108.3 62.0 L108.3 65.6 L108.1 69.2 L107.5 72.7 L106.7 76.3 L105.6 79.7 L104.3 83.2 L102.7 86.5 L100.9 89.7" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></g>`,
  },
  pick2: {
    color: '#00a6a6', deep: '#00706f', tagline: 'Twice the weird. Pick your favourite.',
    svg: `<g class="a-fan-l"><g transform="rotate(-14 40 62)"><rect x="14" y="26" width="52" height="64" rx="4" fill="#fff" ${o}/><rect x="21" y="33" width="38" height="38" fill="#ffd23f" ${o}/>
        <text x="40" y="64" text-anchor="middle" font-family="Luckiest Guy" font-size="30" fill="${INK}">1</text></g></g>
      <g class="a-fan-r"><g transform="rotate(12 80 62)"><rect x="54" y="26" width="52" height="64" rx="4" fill="#fff" ${o}/><rect x="61" y="33" width="38" height="38" fill="#7de0ff" ${o}/>
        <text x="80" y="64" text-anchor="middle" font-family="Luckiest Guy" font-size="30" fill="${INK}">2</text></g></g>`,
  },
  blind: {
    color: '#2b2d42', deep: '#14151f', tagline: 'Commit first. Look later.',
    svg: `<circle cx="60" cy="64" r="44" fill="#a683e8" ${o}/>
      <path d="M38 30 q10 -8 20 -2 M62 28 q10 -6 20 2" fill="none" ${o}/>
      <g class="a-drop"><path d="M10 48 Q60 38 110 48 L110 72 Q60 62 10 72 Z" fill="#ff3d6e" ${o}/>
        <path d="M104 54 l12 20 l-15 -2 Z M100 58 l2 26 l10 -10 Z" fill="#ff3d6e" ${o}/>
        <path d="M34 58 q8 6 16 0 M70 58 q8 6 16 0" fill="none" stroke="${INK}" stroke-width="3" stroke-linecap="round" opacity=".5"/></g>
      <ellipse cx="60" cy="92" rx="8" ry="7" fill="${INK}"/>`,
  },
  blur: {
    color: '#2fa8ff', deep: '#0a6fbf', tagline: 'Guessers get a smudgy peek.',
    svg: `<defs><filter id="sblur"><feGaussianBlur stdDeviation="4"/></filter><clipPath id="slens"><circle cx="50" cy="50" r="30"/></clipPath></defs>
      <g class="a-wobble"><line x1="72" y1="72" x2="104" y2="104" stroke="${INK}" stroke-width="16" stroke-linecap="round"/>
        <line x1="74" y1="74" x2="102" y2="102" stroke="#a86b32" stroke-width="7" stroke-linecap="round"/>
        <circle cx="50" cy="50" r="30" fill="#dff3ff"/>
        <g clip-path="url(#slens)" filter="url(#sblur)"><circle cx="40" cy="44" r="12" fill="#ff7a1a"/><circle cx="60" cy="58" r="14" fill="#19b36b"/><rect x="34" y="58" width="16" height="14" fill="#6a0ce8"/></g>
        <circle cx="50" cy="50" r="30" fill="none" stroke="${INK}" stroke-width="7"/><path d="M34 36 Q40 28 50 27" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round"/></g>`,
  },
  speed: {
    color: '#ff7a1a', deep: '#c24f00', tagline: 'Talk fast!',
    svg: `<g stroke="#fff" stroke-width="5" stroke-linecap="round" class="a-lines"><line x1="8" y1="40" x2="30" y2="40"/><line x1="4" y1="60" x2="28" y2="60"/><line x1="10" y1="80" x2="30" y2="80"/></g>
      <g class="a-zap"><polygon points="66,6 30,64 56,64 44,114 96,44 68,44 82,6" fill="#ffe45c" ${o}/></g>`,
  },
  sentence: {
    color: '#ff5cc8', deep: '#c22592', tagline: 'Make every word count.',
    svg: `<g class="a-pop"><path d="M18 22 h84 a10 10 0 0 1 10 10 v42 a10 10 0 0 1 -10 10 h-48 l-20 20 v-20 h-16 a10 10 0 0 1 -10 -10 v-42 a10 10 0 0 1 10 -10z" fill="#fff" ${o}/>
      <text x="60" y="76" text-anchor="middle" font-family="Luckiest Guy" font-size="50" fill="#ff5cc8" stroke="${INK}" stroke-width="3" paint-order="stroke">1</text>
      <circle cx="86" cy="70" r="5" fill="${INK}"/></g>`,
  },
  silent: {
    color: '#6d7cff', deep: '#3a48c9', tagline: 'Zip it, guessers.',
    svg: `<path d="M12 60 Q30 30 60 42 Q90 30 108 60 Q90 92 60 88 Q30 92 12 60 Z" fill="#ff7aa2" ${o}/>
      <line x1="16" y1="60" x2="104" y2="60" stroke="${INK}" stroke-width="5"/>
      <g stroke="${INK}" stroke-width="3">${Array.from({ length: 10 }, (_, i) => `<line x1="${22 + i * 8.6}" y1="55" x2="${22 + i * 8.6}" y2="65"/>`).join('')}</g>
      <g class="a-zip"><rect x="84" y="52" width="12" height="16" rx="3" fill="#ffd23f" ${o}/><circle cx="90" cy="80" r="7" fill="#ffd23f" ${o}/></g>`,
  },
  character: {
    color: '#b04dff', deep: '#7414c7', tagline: 'Stay in character!',
    svg: `<g class="a-tilt"><path d="M24 44 Q60 34 96 44 Q100 86 60 108 Q20 86 24 44 Z" fill="#fff" ${o}/>
      <path d="M36 62 Q44 52 52 62 M68 62 Q76 52 84 62" fill="none" ${o}/>
      <path d="M38 78 Q60 100 82 78 Z" fill="#ff3d6e" ${o}/>
      <path d="M44 72 q-8 2 -12 -4 M76 72 q8 2 12 -4" fill="none" ${o}/>
      <rect x="40" y="6" width="40" height="30" rx="3" fill="${INK}"/><rect x="28" y="32" width="64" height="9" rx="4" fill="${INK}"/><rect x="40" y="24" width="40" height="6" fill="#ff3d6e"/></g>`,
  },
  allin: {
    color: '#c1121f', deep: '#7a0a13', tagline: 'Feeling lucky?',
    svg: `<g class="a-throb"><circle cx="56" cy="70" r="36" fill="${INK}"/><ellipse cx="42" cy="56" rx="9" ry="6" fill="#fff" opacity=".35" transform="rotate(-30 42 56)"/>
      <rect x="66" y="28" width="18" height="14" rx="3" transform="rotate(35 75 35)" fill="#555" ${o}/>
      <text x="56" y="84" text-anchor="middle" font-family="Luckiest Guy" font-size="34" fill="#fff">2×</text></g>
      <path d="M82 28 Q92 12 104 16" fill="none" stroke="#c8a26b" stroke-width="6" stroke-linecap="round"/>
      <g class="a-spark"><polygon points="106,4 109,13 118,14 111,19 113,28 106,23 99,28 101,19 94,14 103,13" fill="#ffd23f" stroke="#ff7a1a" stroke-width="2"/></g>`,
  },
  lucky: {
    color: '#19b36b', deep: '#0b7a46', tagline: 'Free point. You’re welcome.',
    svg: `<g class="a-spin-in">${[0, 90, 180, 270].map(r => `<path transform="rotate(${r} 60 58)" d="M60 58 C 42 40, 34 20, 50 16 C 57 15, 60 24, 60 26 C 60 24, 63 15, 70 16 C 86 20, 78 40, 60 58Z" fill="#4be07a" ${o}/>`).join('')}
      <path d="M60 60 Q62 88 78 106" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M60 60 Q62 88 78 106" fill="none" stroke="#2f9a4d" stroke-width="3" stroke-linecap="round"/></g>
      <g class="a-twinkle" fill="#ffd23f" stroke="${INK}" stroke-width="2"><polygon points="100,20 103,28 111,30 103,33 100,41 97,33 89,30 97,28"/><polygon points="16,84 18,90 24,92 18,94 16,100 14,94 8,92 14,90"/></g>`,
  },
  thief: {
    color: '#ef476f', deep: '#b0123f', tagline: 'Your rival’s tile? Yours now.',
    svg: `<g transform="rotate(-90 44 62)"><path d="M24 34 v30 a20 20 0 0 0 40 0 v-30" fill="none" stroke="${INK}" stroke-width="26"/>
        <path d="M24 34 v30 a20 20 0 0 0 40 0 v-30" fill="none" stroke="#ff3d6e" stroke-width="16"/>
        <rect x="13" y="22" width="22" height="14" fill="#cfd6dd" ${o}/><rect x="53" y="22" width="22" height="14" fill="#cfd6dd" ${o}/></g>
      <g class="a-pull"><rect x="80" y="42" width="34" height="34" rx="5" fill="#e6dc17" ${o}/><circle cx="97" cy="59" r="10" fill="#1f0047"/></g>
      <g fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" class="a-lines"><path d="M68 44 q6 -6 0 -12"/><path d="M68 80 q6 6 0 12"/></g>`,
  },
  heist: {
    color: '#264653', deep: '#132830', tagline: 'Rob the leader blind.',
    svg: `<g class="a-sneak"><path d="M10 38 Q60 22 110 38 Q112 62 92 64 Q76 64 62 52 Q60 50 58 52 Q44 64 28 64 Q8 62 10 38 Z" fill="${INK}" stroke="#fff" stroke-width="3"/>
        <ellipse cx="34" cy="46" rx="11" ry="7" fill="#e7e0e2"/><ellipse cx="86" cy="46" rx="11" ry="7" fill="#e7e0e2"/>
        <circle cx="38" cy="46" r="4" fill="${INK}"/><circle cx="90" cy="46" r="4" fill="${INK}"/></g>
      <g class="a-bag"><path d="M44 78 Q36 72 48 68 L72 68 Q84 72 76 78 Q96 92 86 110 Q60 120 34 110 Q24 92 44 78 Z" fill="#e6c36b" ${o}/>
        <text x="60" y="104" text-anchor="middle" font-family="Luckiest Guy" font-size="24" fill="#7a5a14">$</text></g>`,
  },
  golden: {
    color: '#ffb020', deep: '#c98a00', tagline: 'Every point counts double.',
    svg: `<g class="a-spin-in"><polygon points="60,8 74,42 112,44 82,68 92,106 60,84 28,106 38,68 8,44 46,42" fill="#ffe45c" ${o}/>
      <text x="60" y="76" text-anchor="middle" font-family="Luckiest Guy" font-size="26" fill="#c98a00">×2</text></g>`,
  },
};

/** Small coloured badge with the art (chips, board tiles, How to Play). */
export function badge(kind: Special | 'golden', size = 28) {
  const a = ART[kind];
  return `<span class="s-badge" style="--sc:${a.color};width:${size}px;height:${size}px"><svg viewBox="0 0 120 120" aria-hidden="true">${a.svg}</svg></span>`;
}

/** The big reveal card the Fibber sees when they punch out a surprise. */
export type Surprise = Special | 'golden';
export const surpriseName = (sp: Surprise) => (sp === 'golden' ? 'Golden photo' : SPECIALS[sp].name.replace('!', ''));
export const surpriseRule = (sp: Surprise, t: Tile) =>
  sp === 'golden' ? 'Big stakes for the whole table' : SPECIALS[sp].text(t);
export const surpriseScore = (sp: Surprise) =>
  sp === 'golden' ? 'Every point scored this turn is <b>doubled</b>, for everyone' : SPECIALS[sp].score;

export function surpriseCard(sp: Surprise, t: Tile) {
  const a = ART[sp];
  return `<div class="s-card s-${sp}" style="--sc:${a.color};--sd:${a.deep}">
      <div class="s-rays"></div>
      <p class="s-kicker">Surprise!</p>
      <div class="s-art"><svg viewBox="0 0 120 120" aria-hidden="true">${a.svg}</svg></div>
      <h2 class="s-name">${surpriseName(sp)}</h2>
      <p class="s-tag">${a.tagline}</p>
      ${sp === 'twist'
        ? `<div class="s-verdict ${t.twist}">You must ${t.twist === 'truth' ? 'tell the TRUTH' : 'FIB'}</div>`
        : `<p class="s-rule">${surpriseRule(sp, t)}</p>`}
      <p class="s-score"><i>🏆</i><span>${surpriseScore(sp)}</span></p>
    </div>`;
}
