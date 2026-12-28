/* global require, process */

const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const fs = require('node:fs');
const vm = require('node:vm');
const expected = require('../src/manifest.json');

const archive = process.argv[2];
const read = (file) => execFileSync('unzip', ['-p', archive, file]);
const manifest = JSON.parse(read('manifest.json'));
const scripts = manifest.content_scripts.flatMap(({js}) => js.map(read));

// Simulate two injections in each of two tabs. Pause startup at the first
// storage reads so this test doesn't depend on a particular search layout.
for (let tab = 0; tab < 2; tab++) {
  const reads = [];
  const storage = {};
  for (const area of ['local', 'sync']) {
    storage[area] = {get() {
      reads.push(area);
      return new Promise(() => {});
    }};
  }
  const runtime = {id: 'test'};
  const context = vm.createContext({
    browser: {runtime, storage},
    chrome: {runtime},
    document: {addEventListener() {}},
    navigator: {platform: 'MacIntel'},
  });
  vm.runInContext('window = globalThis', context);
  for (let injection = 0; injection < 2; injection++) {
    for (const script of scripts) {
      vm.runInContext(script.toString(), context);
    }
    assert.deepEqual(reads.sort(), ['local', 'sync']);
    assert.equal(typeof context.Mousetrap.prototype.bindGlobal, 'function');
  }
}

const files = new Set([
  ...expected.background.scripts,
  ...Object.values(expected.icons),
  expected.options_ui.page,
]);
const html = read(expected.options_ui.page).toString();
for (const [, file] of html.matchAll(/(?:src|href)="([^"]+\.(?:css|js))"/g)) {
  files.add(file);
}
expected.content_scripts.forEach((script, index) => {
  const name = `content-${index}.js`;
  const source = script.js.map((file) =>
    fs.readFileSync('src/' + file, 'utf8'),
  );
  assert.ok(read(name).toString().includes(source.join('\n;\n')), name);
  script.js = [name];
  for (const file of script.css || []) files.add(file);
});
delete expected.options_ui.chrome_style;
assert.deepEqual(manifest, expected);
for (const file of files) {
  assert.deepEqual(read(file), fs.readFileSync('src/' + file), file);
}
const entries = execFileSync('unzip', ['-Z1', archive], {encoding: 'utf8'});
const names = manifest.content_scripts.flatMap(({js}) => js);
assert.deepEqual(entries.trim().split('\n').sort(),
    ['manifest.json', ...names, ...files].sort());
