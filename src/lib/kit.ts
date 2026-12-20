/**
 * The kit's check (docs/DESIGN.md, "The kit"): src/styles/tokens.css is the one source of the site's colours, type
 * sizes, easing and durations, and no other stylesheet writes one of its own. Pure: it reads a stylesheet's text and
 * says what in it is off the kit (tests/unit/kit.test.ts runs it over every stylesheet in src/; tools/check-kit.ts
 * prints the same).
 *
 *   colour     no hex, no rgb()/hsl()/oklch()… with channels of its own, no named colour: var(--ink), or a kit
 *              colour at a strength, rgb(var(--azure-rgb) / 0.2). transparent, currentColor and the system colours
 *              of forced colours are not colours of the site's own. Cinnabar is the seal's alone (SEAL).
 *   type       a font size is a step of the scale, var(--t-…), and only that (or inherit, 1em, 100%): in font-size
 *              and in the font shorthand. A --t-… step is made in tokens.css alone.
 *   easing     var(--ease); no cubic-bezier(), steps(), ease, ease-out…. linear is not an easing: it is the scroll's
 *              or the clock's own progress, as a scroll-driven animation needs.
 *   duration   var(--dur-…), or whole multiples of one (calc(var(--dur-settle) * 2)); never a time of its own. 0s
 *              is no time.
 *
 * Print is its own medium (points on white paper, set to fit the résumé on two pages, checked by print.spec.ts and
 * the PDF gate): an `@media print` block is not checked. Anything else outside the kit is named in EXCUSED, with why.
 */

export interface OffKit {
  file: string;
  line: number;
  kind: 'colour' | 'type' | 'easing' | 'duration';
  text: string;
}

interface Declaration {
  prop: string;
  value: string;
  line: number;
  context: string[];
}

/** The values that are the painting's own or are needed, each with its reason. Matched on the file and the
 * declaration's own text. */
export const EXCUSED: { file: string; has?: string; in?: string; kind?: OffKit['kind']; why: string }[] = [
  {
    file: 'src/styles/band.css',
    in: '.inscription',
    kind: 'type',
    why: "the painting's own: the English beside Home's inscription is sized to the sky of each cut of the painting",
  },
  {
    file: 'src/styles/band.css',
    has: 'color: #142c39',
    why: "the painting's own: the ink of the English beside Home's inscription, in the painting's sky",
  },
  {
    file: 'src/styles/prose.css',
    has: 'fill: #000',
    why: "a mask's value, not a colour: black cuts the seal's glyph out of its stone",
  },
  {
    file: 'src/components/ui/Diagram.module.css',
    has: 'px',
    kind: 'type',
    why: "a drawing's own: a diagram's labels are in its SVG's units and scale with its viewBox",
  },
  {
    file: 'src/features/craft/craft.module.css',
    in: '.svgLabel',
    kind: 'type',
    why: "a drawing's own: a label in an SVG's units, scaled with its viewBox",
  },
  {
    file: 'src/features/home/home.module.css',
    has: 'cq',
    kind: 'type',
    why: "fitted to its own box (a container's width): a game's name on its fold, a caption across its panel",
  },
  {
    file: 'src/features/projects/projects.module.css',
    has: 'cq',
    kind: 'type',
    why: "fitted to its own box (a container's width): a measured figure and the notes beside a project's drawing",
  },
  {
    file: 'src/features/contact/contact.module.css',
    in: '.address',
    has: 'vw',
    kind: 'type',
    why: 'fitted to the column: the address stands whole on one line on a phone and a tablet held upright',
  },
  {
    file: 'src/components/ui/Diagram.module.css',
    has: 'steps(1, jump-end)',
    why: 'a latch, not a motion: a diagram flips to seen once it enters the window',
  },
  {
    file: 'src/components/ui/Diagram.module.css',
    has: '99999s',
    why: 'a latch, not a time: an edge waits (for ever) until its diagram is seen',
  },
  {
    file: 'src/features/projects/projects.module.css',
    has: 'revealNotes 1ms step-end',
    why: "a switch, not a motion: one millisecond restarts the notes' reveal",
  },
  {
    file: 'src/styles/band.css',
    has: 'translate 350ms cubic-bezier(0.3, 0.18, 0.32, 1)',
    why: "the painting's own: the strip under a page change settles to the water's new line (features/navigation)",
  },
  {
    file: 'src/styles/band.css',
    has: 'animation-duration: 1s',
    why: 'not a time: the band is scrubbed by the scroll (animation-delay is minus the scroll read, --read-time)',
  },
  {
    file: 'src/styles/shell.css',
    has: 'animation: header-in 1s ease-in-out var(--read-time, 0s) both paused',
    why: "the band's own: the header's paper follows the scroll as the painting sinks, scrubbed (--read-time)",
  },
  {
    file: 'src/styles/shell.css',
    has: 'animation: header-in ease-in-out both',
    why: "the band's own: the header's paper comes up over the run of the scroll the painting sinks in",
  },
];

/** Cinnabar is the seal's and nothing else's (docs/PATH.md): the places it may stand. */
export const SEAL: { file: string; in: string }[] = [
  { file: 'src/styles/prose.css', in: '.seal__stone' },
  { file: 'src/styles/shell.css', in: '.site-header__home .seal' },
  // the red dot the inscription in Home's sky carries beside its column: the painting's own
  { file: 'src/styles/band.css', in: '.inscription__column::before' },
];

const COLOUR_PROP = /(^|-)(color|background|border|outline|fill|stroke|shadow|caret|accent|decoration|rule)(-|$)|^--/;
const NAMED =
  /\b(white|black|red|green|blue|gray|grey|silver|yellow|orange|purple|navy|teal|maroon|olive|lime|aqua|fuchsia|pink|brown|gold|ivory|beige)\b/i;
const MOTION_PROP = /^(transition|animation)(-timing-function|-duration|-delay)?$/;
const SIZE_UNIT = /\d*\.?\d+(px|rem|em|pt|pc|vw|vh|svh|lvh|dvh|vmin|vmax|cqw|cqh|cqi|cqb|cqmin|cqmax|ch|ex|%)/;
const SIZE_WORD = /\b(xx-small|x-small|small|medium|large|x-large|xx-large|smaller|larger)\b(?!-)/;

/** The declarations of a stylesheet, each with its line and the preludes of the blocks it stands in. */
export function declarations(css: string): Declaration[] {
  const src = css.replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '));
  const out: Declaration[] = [];
  const stack: string[] = [];
  let buf = '';
  let at = 0;
  let depth = 0;
  let quote = '';
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (quote) {
      buf += c;
      if (c === quote && src[i - 1] !== '\\') quote = '';
      continue;
    }
    if (c === '"' || c === "'") quote = c;
    else if (c === '(') depth++;
    else if (c === ')') depth--;
    else if (depth === 0 && c === '{') {
      stack.push(buf.trim().replace(/\s+/g, ' '));
      buf = '';
      continue;
    } else if (depth === 0 && (c === ';' || c === '}')) {
      const m = /^(--[\w-]+|[a-z-]+)\s*:([\s\S]*)$/i.exec(buf.trim());
      if (m) {
        const line = src.slice(0, at).split('\n').length;
        out.push({ prop: m[1].toLowerCase(), value: m[2].trim().replace(/\s+/g, ' '), line, context: [...stack] });
      }
      buf = '';
      if (c === '}') stack.pop();
      continue;
    }
    if (!buf.trim() && /\S/.test(c)) at = i;
    buf += c;
  }
  return out;
}

/** What in one stylesheet is off the kit. `file` is its path from the repository's root. */
export function offKit(css: string, file: string): OffKit[] {
  const found: OffKit[] = [];
  for (const d of declarations(css)) {
    if (d.context.some((c) => /^@media\s+print\b/.test(c) || c.startsWith('@font-face'))) continue;
    const text = `${d.prop}: ${d.value}`;
    const where = d.context.filter((c) => !c.startsWith('@')).join(' ');
    const add = (kind: OffKit['kind']) => {
      const excused = EXCUSED.some(
        (e) =>
          e.file === file &&
          (!e.has || text.includes(e.has)) &&
          (!e.in || where.includes(e.in)) &&
          (!e.kind || e.kind === kind),
      );
      if (!excused) found.push({ file, line: d.line, kind, text });
    };
    // (a var()'s name and a url()'s address are not values)
    const value = d.value
      .replace(/!important/g, '')
      .replace(/url\((?:"[^"]*"|'[^']*'|[^)]*)\)/g, 'url()')
      .replace(/var\(--[\w-]+/g, 'var(');

    if (
      /#[0-9a-f]{3,8}\b/i.test(value) ||
      /\b(?:rgba?|hsla?|hwb|lab|lch|oklab|oklch|color)\(\s*(?!var\(|from\b)/i.test(value) ||
      (COLOUR_PROP.test(d.prop) && NAMED.test(value)) ||
      (/var\(--cinnabar\b/.test(d.value) && !SEAL.some((s) => s.file === file && where.includes(s.in)))
    )
      add('colour');

    if (d.prop === 'font-size') {
      if (!/^(var\(--t-[\w-]+\)|inherit|1em|100%|initial|unset)$/.test(d.value.replace(/\s*!important/, '')))
        add('type');
    } else if (d.prop === 'font') {
      const shorthand = value.replace(/\/\s*[\d.]+[a-z%]*/g, '');
      if (!/^(inherit|initial|unset)$/.test(value) && (SIZE_UNIT.test(shorthand) || SIZE_WORD.test(shorthand)))
        add('type');
      else if (!/^(inherit|initial|unset)$/.test(value) && !d.value.includes('var(--t-')) add('type');
    } else if (d.prop.startsWith('--t-')) add('type');

    if (/\b(cubic-bezier|steps|linear)\(/.test(value)) add('easing');
    else if (MOTION_PROP.test(d.prop) && /\b(ease(-in-out|-in|-out)?|step-start|step-end)\b/.test(value)) add('easing');

    if (
      (MOTION_PROP.test(d.prop) || d.prop.startsWith('--')) &&
      /(?<![\w.#-])(?!0+(\.0+)?m?s\b)\d*\.?\d+m?s\b/.test(value)
    )
      add('duration');
  }
  return found;
}

/** The steps a stylesheet names that tokens.css does not make (a mistyped step falls back to nothing). */
export function unknownSteps(css: string, tokens: string): string[] {
  const made = new Set([...tokens.matchAll(/(--(?:t|dur|ease)[\w-]*)\s*:/g)].map((m) => m[1]));
  const used = [...css.matchAll(/var\((--(?:t|dur|ease)(?:-[\w-]+)?)\b/g)].map((m) => m[1]);
  return [...new Set(used.filter((u) => !made.has(u)))];
}
