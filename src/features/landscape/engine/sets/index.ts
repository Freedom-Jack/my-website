// sets/index.ts — the registry of figure sets: one module per set, one set per stretch (figures.ts, THE SET API).
// The figure worker (figures.worker.ts) and the main-thread fallback (figure-source.ts) register this list with
// figures.ts. To add a set: write sets/<name>.ts (export const meta, export function* draw), add one line here and
// its meta to figure-meta.ts METAS (tests/unit/figure-meta.test.ts keeps the two equal); index.ts, the worker, the
// shaders and Canvas2D are generic.
// One set per place, in the handscroll's order: every stretch is a page's place. Each set places itself by its own
// stretch constant K (the stretch it was written on).

import type { SetEntry } from '../figures';
import * as home from './home';
import * as retreat from './retreat';
import * as market from './market';
import * as pavilion from './pavilion';
import * as terraces from './terraces';
import * as ferry from './ferry';
import * as path from './path';

// (About's stretch was let in after Home's: the sets east of it were written one stretch west of where their places
// stand now, and are placed by `shift`, untouched: figures.ts SHIFTS)
export const SETS: SetEntry[] = [
  { stretch: 0, name: 'home', module: home },                    // Home
  { stretch: 1, name: 'retreat', module: retreat },              // About
  { stretch: 2, name: 'market', module: market, shift: 1 },      // Work
  { stretch: 3, name: 'pavilion', module: pavilion, shift: 1 },  // Writing and the Note
  { stretch: 4, name: 'terraces', module: terraces, shift: 1 },  // Résumé
  { stretch: 5, name: 'ferry', module: ferry, shift: 1 },        // Contact
  { stretch: 6, name: 'path', module: path, shift: 1 },          // the 404
];
