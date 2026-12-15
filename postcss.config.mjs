import path from 'node:path';
// These are the only transforms in addition to Next's own CSS processing.
const config = { plugins: { [path.resolve('tools/font-sheet.cjs')]: {} } };
export default config;
