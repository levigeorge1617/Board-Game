// The suspicious face. Pupils dart left/right, linger, blink, and can react.
// Geometry is drawn on a 760x300 canvas (matches the header band in the mockups).

export type Mood = 'shifty' | 'down' | 'wide' | 'smug' | 'center';

const LEFT_WHITE = 'M36,138 Q175,146 314,156 Q322,205 292,252 Q178,226 58,234 Q28,192 36,138 Z';
const RIGHT_WHITE = 'M430,164 Q578,158 726,154 Q734,200 716,246 Q580,234 446,266 Q418,214 430,164 Z';

export function eyesSVG(opts: { mouth?: boolean; id?: string } = {}): string {
  const id = opts.id ?? 'e' + Math.random().toString(36).slice(2, 7);
  const h = opts.mouth ? 470 : 300;
  return `
<svg class="eyes" viewBox="0 0 760 ${h}" preserveAspectRatio="xMidYMid meet" aria-hidden="true" data-mood="shifty">
  <defs>
    <clipPath id="${id}L"><path d="${LEFT_WHITE}"/></clipPath>
    <clipPath id="${id}R"><path d="${RIGHT_WHITE}"/></clipPath>
  </defs>
  <g class="lids" stroke="var(--ink)" stroke-width="7" stroke-linecap="round" fill="none">
    <path d="M378,6 Q362,26 370,50"/>
    <path d="M46,60 Q150,70 228,94 Q302,112 334,70"/>
    <path d="M392,52 Q396,104 438,112 Q520,104 566,86 Q622,68 680,74"/>
    <path d="M314,104 Q330,180 292,252"/>
    <path d="M718,98 Q740,172 716,246"/>
  </g>
  <g class="eye eye-l">
    <path class="white" d="${LEFT_WHITE}" fill="var(--eye-white)"/>
    <g clip-path="url(#${id}L)"><g class="pupil"><circle cx="172" cy="188" r="19" fill="var(--ink)"/><circle cx="178" cy="181" r="5" fill="#fff" opacity=".8"/></g>
      <g class="lid"><path d="M10,-80 H340 V156 Q175,146 10,134 Z" fill="currentColor"/>
        <path d="M30,137.6 Q175,146 320,156.4" stroke="var(--ink)" stroke-width="8" fill="none" stroke-linecap="round"/></g></g>
    <path d="${LEFT_WHITE}" fill="none" stroke="var(--ink)" stroke-width="7" stroke-linejoin="round"/>
  </g>
  <g class="eye eye-r">
    <path class="white" d="${RIGHT_WHITE}" fill="var(--eye-white)"/>
    <g clip-path="url(#${id}R)"><g class="pupil"><circle cx="578" cy="196" r="19" fill="var(--ink)"/><circle cx="584" cy="189" r="5" fill="#fff" opacity=".8"/></g>
      <g class="lid"><path d="M410,-80 H745 V154 Q578,158 410,164.4 Z" fill="currentColor"/>
        <path d="M424,164.3 Q578,158 732,153.8" stroke="var(--ink)" stroke-width="8" fill="none" stroke-linecap="round"/></g></g>
    <path d="${RIGHT_WHITE}" fill="none" stroke="var(--ink)" stroke-width="7" stroke-linejoin="round"/>
  </g>
  ${opts.mouth ? `<path class="mouth" d="M350,420 Q330,380 352,372 Q372,366 380,392 Q392,416 412,402 Q426,392 436,398" stroke="var(--ink)" stroke-width="8" fill="none" stroke-linecap="round"/>` : ''}
</svg>`;
}

// Pupil offsets (x, y) in SVG units for each glance target.
const GLANCES: Record<string, [number, number]> = {
  left: [-118, 0], right: [112, 2], center: [0, 4], down: [-40, 30], downR: [40, 28],
};

/** Drives every .eyes SVG currently on the page. One loop, many faces. */
class EyeDirector {
  private timer = 0;
  private svgs: SVGSVGElement[] = [];

  attach(scope: ParentNode = document) {
    this.svgs = Array.from(scope.querySelectorAll<SVGSVGElement>('svg.eyes'));
    this.applyMood();
  }

  setMood(m: Mood) {
    this.svgs.forEach(s => (s.dataset.mood = m));
    this.applyMood();
  }

  private look(target: keyof typeof GLANCES, ms = 320) {
    const [x, y] = GLANCES[target];
    this.svgs.forEach(s => s.querySelectorAll<SVGGElement>('.pupil').forEach(p => {
      p.style.transition = `transform ${ms}ms cubic-bezier(.3,.7,.2,1)`;
      p.style.transform = `translate(${x}px, ${y}px)`;
    }));
  }

  blink() {
    this.svgs.forEach(s => {
      s.classList.add('blink');
      setTimeout(() => s.classList.remove('blink'), 140);
    });
  }

  private applyMood() {
    clearTimeout(this.timer);
    const mood = (this.svgs[0]?.dataset.mood ?? 'shifty') as Mood;
    if (mood === 'center' || mood === 'wide') { this.look('center'); return; }
    if (mood === 'down') { this.look('down'); this.loopDown(); return; }
    if (mood === 'smug') { this.look('right', 500); return; }
    this.loopShifty();
  }

  // Sneaky rhythm: dart to one side, hold, dart back, sometimes a double-take.
  private loopShifty(prev: 'left' | 'right' = 'right') {
    const next = prev === 'left' ? 'right' : 'left';
    const doubleTake = Math.random() < 0.22;
    this.look(next, doubleTake ? 180 : 360);
    let hold = 900 + Math.random() * 1500;
    if (doubleTake) {
      setTimeout(() => this.look(prev, 160), 260);
      setTimeout(() => this.look(next, 160), 620);
      hold += 700;
    }
    if (Math.random() < 0.3) setTimeout(() => this.blink(), hold * 0.6);
    this.timer = window.setTimeout(() => this.loopShifty(next), hold);
  }

  private loopDown(flip = false) {
    this.look(flip ? 'downR' : 'down', 700);
    this.timer = window.setTimeout(() => this.loopDown(!flip), 1400 + Math.random() * 1200);
  }
}

export const eyes = new EyeDirector();
