/* global require */

const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync('src/search_engines.js', 'utf8');
const Result = vm.runInNewContext(source + '\nSearchResult');

// A Google featured snippet can have a link without a nested h3.
const link = {heading: null};
const snippet = new Result(link, null, 'focused', (n) => n.heading, null);
assert.equal(snippet.highlightedElement, link);
link.heading = {};
assert.equal(snippet.highlightedElement, link.heading);

// The matched element and its anchor can be different nodes.
const item = {link, row: null};
const result = new Result(
    item, (n) => n.link, 'focused', (n) => n.row, (n) => n.row,
);
assert.equal(result.highlightedElement, link);
assert.equal(result.container, link);
item.row = {};
assert.equal(result.highlightedElement, item.row);
assert.equal(result.container, item.row);

// Without custom selectors the matched element remains the default.
const plain = new Result(item, (n) => n.link, 'focused', null, null);
assert.equal(plain.highlightedElement, item);
assert.equal(plain.container, item);
