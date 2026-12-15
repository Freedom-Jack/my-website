// Embed the two local WOFF2 files once in the cached stylesheet.
const { readFileSync } = process.getBuiltinModule('fs');

const path = process.getBuiltinModule('path');

module.exports = function fontSheet() {
  return {
    postcssPlugin: 'local-font-sheet',
    Declaration: {
      src(decl, { result }) {
        // Match only this site's two subset files. Declare the source to
        // PostCSS so a new subset invalidates the generated sheet.
        const local = decl.value.match(/^url\(['"]?\.\/fonts\/(hanken-grotesk|shippori-mincho-b1-500)\.woff2['"]?\)/);
        if (!local) return;
        const file = path.resolve('src/app/fonts', local[1] + '.woff2');
        result.messages.push({ type: 'dependency', plugin: 'local-font-sheet', file });
        decl.value = decl.value.replace(
          local[0],
          'url("data:font/woff2;base64,' + readFileSync(file).toString('base64') + '")',
        );
      },
    },
  };
};
module.exports.postcss = true;
