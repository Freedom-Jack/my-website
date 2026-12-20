/**
 * The kit's check (src/lib/kit.ts, docs/DESIGN.md "The kit"): every stylesheet in src/ takes its colours, type
 * sizes, easing and durations from src/styles/tokens.css. Prints each value that does not, and fails on one.
 *
 *   npm run check:kit
 *
 * (tests/unit/kit.test.ts runs the same check inside `npm test`, so `npm run ci` fails on an off-kit value too.)
 */
import { readFileSync } from 'node:fs';
import { offKit, unknownSteps } from '../src/lib/kit.ts';
import { stylesheets, TOKENS } from '../tests/unit/kit-files.ts';

const tokens = readFileSync(TOKENS, 'utf8');
let failed = 0;
for (const file of stylesheets()) {
  const css = readFileSync(file, 'utf8');
  for (const f of offKit(css, file)) {
    failed++;
    console.log(`${f.file}:${f.line}  off the kit (${f.kind}): ${f.text}`);
  }
  for (const step of unknownSteps(css, tokens)) {
    failed++;
    console.log(`${file}  ${step} is not a step of the kit (src/styles/tokens.css)`);
  }
}
if (failed) {
  console.log(
    `check:kit: ${failed} value(s) off the kit. Take them from src/styles/tokens.css (docs/DESIGN.md, "The kit").`,
  );
  process.exit(1);
}
console.log(`check:kit: ${stylesheets().length} stylesheets, every colour, type size, easing and duration on the kit`);
