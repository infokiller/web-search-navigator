/* global require, process */

const fs = require('node:fs');
const path = require('node:path');
const manifest = require('../src/manifest.json');

const output = process.argv[2];
const files = new Set([
  ...manifest.background.scripts,
  ...Object.values(manifest.icons),
  manifest.options_ui.page,
  'browser-polyfill.js',
  'options.js',
  'options_page.js',
  'options_page.css',
]);

// Granting access to an open tab can trigger both Safari's static injection
// and webext-dynamic-content-scripts. Scope all declarations and initialize
// the entire group (including Mousetrap) once per isolated document.
manifest.content_scripts.forEach((script, index) => {
  const name = `content-${index}.js`;
  const source = script.js.map((file) => fs.readFileSync(
      path.join('src', file), 'utf8',
  )).join('\n;\n');
  fs.writeFileSync(path.join(output, name), `(() => {
  if (globalThis.wsnDocument${index} === document) return;
  globalThis.wsnDocument${index} = document;
${source}
})();
`);
  script.js = [name];
  for (const file of script.css || []) {
    files.add(file);
  }
});

for (const file of files) {
  fs.copyFileSync(path.join('src', file), path.join(output, file));
}
delete manifest.options_ui.chrome_style;
fs.writeFileSync(path.join(output, 'manifest.json'),
    JSON.stringify(manifest, null, 2) + '\n');
