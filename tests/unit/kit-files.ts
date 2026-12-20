import { readdirSync } from 'node:fs';
import path from 'node:path';

/** The kit's one source. */
export const TOKENS = 'src/styles/tokens.css';

/** Every stylesheet the kit governs: all of src/ but the kit itself. Paths from the repository's root. */
export function stylesheets(dir = 'src'): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.posix.join(dir, e.name);
    if (e.isDirectory()) return stylesheets(p);
    return e.name.endsWith('.css') && p !== TOKENS ? [p] : [];
  });
}
