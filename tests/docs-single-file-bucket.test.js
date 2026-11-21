'use strict';

// A docs.json bucket may name one file rather than a directory: a tool's own
// page at the root (impeccable's PRODUCT.md) is filed by `{ path: 'PRODUCT.md' }`.
// Until docs-22, roleOf and bucketOf skipped `p === b.path`, so a page declared
// that way stayed unfiled for ever and onboard's unfiled row never passed.

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const docs = require('../lib/docs.js');
const tmp = require('./tmp.js');

test('a bucket naming one file files that file and nothing beside it', () => {
  const t = docs.normalise({ buckets: [{ path: 'docs', role: 'reference' }, { path: 'PRODUCT.md', role: 'reference' }] });
  assert.equal(docs.roleOf(t, 'PRODUCT.md'), 'reference');
  assert.equal(docs.bucketOf(t, 'PRODUCT.md').path, 'PRODUCT.md');
  assert.equal(docs.roleOf(t, 'PRODUCT-old.md'), null);
  assert.equal(docs.bucketOf(t, 'PRODUCT-old.md'), null);
  assert.deepEqual(docs.unfiledOf(t, ['PRODUCT.md', 'NOTES.md', 'docs/a.md']), ['NOTES.md']);
});

test('a single-file bucket inside a directory bucket keeps its own role', () => {
  const t = docs.normalise({ buckets: [{ path: 'docs', role: 'reference' }, { path: 'docs/old.md', role: 'archive' }] });
  assert.equal(docs.roleOf(t, 'docs/old.md'), 'archive');
  assert.equal(docs.bucketOf(t, 'docs/old.md').role, 'archive');
  assert.equal(docs.roleOf(t, 'docs/new.md'), 'reference');
});

test('on disk, declaring PRODUCT.md takes it off the unfiled count onboard reports', () => {
  const root = tmp('fankeel-docs-file-bucket-');
  fs.mkdirSync(path.join(root, 'docs'), { recursive: true });
  fs.writeFileSync(path.join(root, 'docs', 'a.md'), '# a\n');
  fs.writeFileSync(path.join(root, 'PRODUCT.md'), '# product\n');
  docs.write(root, { buckets: [{ path: 'docs', role: 'reference' }] });
  assert.equal(docs.unfiledCount(root), 1);
  docs.write(root, { buckets: [{ path: 'docs', role: 'reference' }, { path: 'PRODUCT.md', role: 'reference' }] });
  assert.equal(docs.unfiledCount(root), 0);
});
