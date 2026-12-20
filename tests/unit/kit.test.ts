import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { offKit, unknownSteps } from '../../src/lib/kit.ts';
import { stylesheets, TOKENS } from './kit-files.ts';

/** docs/DESIGN.md, "The kit": the site's colours, type sizes, easing and durations come from tokens.css alone. */
describe('the kit', () => {
  const tokens = readFileSync(TOKENS, 'utf8');
  for (const file of stylesheets())
    it(`${file} takes its values from the kit`, () => {
      const css = readFileSync(file, 'utf8');
      expect(offKit(css, file).map((f) => `${f.line} ${f.kind}: ${f.text}`)).toEqual([]);
      expect(unknownSteps(css, tokens)).toEqual([]);
    });

  it('finds a value of a stylesheet’s own', () => {
    const css = `.a { color: #a83323; font-size: 17px; transition: color 300ms ease; }
      .b { font: 500 1.2rem/1.3 var(--font-ink); background: rgb(46 121 176 / 0.2); animation: x 1s cubic-bezier(0, 0, 1, 1); }
      .c { border-color: white; --t-own: 3rem; }`;
    expect(offKit(css, 'x.css').map((f) => f.kind)).toEqual([
      'colour',
      'type',
      'easing',
      'duration',
      'type',
      'colour',
      'easing',
      'duration',
      'colour',
      'type',
    ]);
  });

  it('lets the kit, its strengths and print be', () => {
    const css = `.a { color: var(--ink); font: 500 var(--t-lead) / 1.4 var(--font-ink); background: rgb(var(--azure-rgb) / 0.2);
        transition: opacity var(--dur-take) var(--ease), translate calc(var(--dur-settle) * 2) linear; }
      .b { color: transparent; border-color: currentColor; font-size: inherit; animation: read linear both; transition-delay: 0s; }
      @media print { .c { color: #000; font-size: 11pt; } }
      @media (forced-colors: active) { .d { color: LinkText; background: Canvas; } }`;
    expect(offKit(css, 'x.css')).toEqual([]);
  });

  it('keeps cinnabar to the seal', () => {
    expect(offKit('.x:hover { color: var(--cinnabar); }', 'src/styles/shell.css').map((f) => f.kind)).toEqual([
      'colour',
    ]);
    expect(offKit('.seal__stone { fill: var(--cinnabar); }', 'src/styles/prose.css')).toEqual([]);
  });

  it('knows a step the kit does not make', () => {
    expect(unknownSteps('.a { font-size: var(--t-huge); transition: x var(--dur-take) var(--ease) }', tokens)).toEqual([
      '--t-huge',
    ]);
  });
});
