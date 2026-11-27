'use strict';
// design-22: an unknown nature: word is an error that names the word, on
// both paths — the users.md line and --nature — instead of being dropped.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const tmp = require('./tmp.js');
const { traits } = require('../lib/designtraits.js');

const SCRIPT = path.join(__dirname, '..', 'scripts', 'design-traits.js');
const project = (line) => {
  const dir = tmp('designtraits-');
  fs.mkdirSync(path.join(dir, 'docs'));
  fs.writeFileSync(path.join(dir, 'docs', 'users.md'), '# users\n\n' + line + '\n');
  return dir;
};
const run = (args) => spawnSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8' });
const names = (list) => list.map((t) => t.name);

test('nature: sass in users.md: design-traits exits 1 and prints sass', () => {
  const r = run(['--root', project('nature: sass')]);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /unknown nature: sass/);
  assert.equal(r.stdout, '');
});

test('--nature saas,sass: design-traits exits 1 and prints sass, whatever users.md says', () => {
  const r = run(['--root', project('nature: saas'), '--nature', 'saas,sass']);
  assert.equal(r.status, 1);
  assert.match(r.stderr, /unknown nature: sass\b/);
  assert.equal(r.stdout, '');
});

test('traits() throws on an unknown word and names every one', () => {
  assert.throws(() => traits(project('nature: sass, shop'), {}), { code: 'FANKEEL_NATURE', message: /^unknown nature: sass, shop/ });
  assert.throws(() => traits(project('nature: saas'), { nature: 'landing,shop' }), { message: /^unknown nature: shop/ });
});

test('known words load as before, in any case, split by commas or spaces', () => {
  assert.deepEqual(names(traits(project('nature: SaaS, landing'), {})), ['operate', 'saas', 'universal', 'a11y', 'data-extremes']);
  assert.deepEqual(names(traits(project('nature: tool app'), {})), ['operate', 'app', 'universal', 'a11y', 'data-extremes']);
  assert.deepEqual(names(traits(project('nature: saas'), { nature: 'landing' })), ['landing', 'universal', 'a11y', 'data-extremes']);
});
