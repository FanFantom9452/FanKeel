'use strict';
// station-v2 design §1: station-ui sits on shadcn's Radix base, every package is a devDependency,
// Vaul is pinned to one version, no motion library and no Base UI, and the repo's own
// package.json still has no dependencies. The button carries the rule-module fixes.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const UI = path.join(__dirname, '..', 'station-ui');
const read = (rel) => fs.readFileSync(path.join(UI, rel), 'utf8');
const pkg = () => JSON.parse(read('package.json'));

test('station-ui has only devDependencies and the repo root has none', () => {
    assert.equal(pkg().dependencies, undefined);
    const root = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'package.json'), 'utf8'));
    assert.equal(root.dependencies, undefined);
});

test('the stack: React 19, Vite 8, Tailwind 4, TypeScript, Sonner, cmdk, NumberFlow; Vaul pinned', () => {
    const d = pkg().devDependencies;
    const major = (n) => Number(String(d[n]).replace(/^[^\d]*/, '').split('.')[0]);
    assert.equal(major('react'), 19);
    assert.equal(major('react-dom'), 19);
    assert.equal(major('vite'), 8);
    assert.equal(major('tailwindcss'), 4);
    for (const n of ['typescript', 'sonner', 'cmdk', '@number-flow/react', 'lucide-react']) assert.ok(d[n], n);
    assert.match(d.vaul, /^\d+\.\d+\.\d+$/, 'vaul is pinned to one exact version');
});

test('no motion library, no Base UI, no next-themes', () => {
    const d = pkg().devDependencies;
    for (const n of ['motion', 'framer-motion', '@base-ui/react', '@base-ui-components/react', 'next-themes']) assert.equal(d[n], undefined, n);
});

test('components.json is shadcn with lucide icons, src/index.css and the @/ aliases', () => {
    const c = JSON.parse(read('components.json'));
    assert.equal(c.tailwind.css, 'src/index.css');
    assert.equal(c.iconLibrary, 'lucide');
    assert.equal(c.aliases.ui, '@/components/ui');
    assert.equal(c.aliases.utils, '@/lib/utils');
});

test('every ui primitive sits on Radix, Vaul, cmdk or Sonner, none on Base UI', () => {
    for (const f of ['button', 'sheet', 'drawer', 'dialog', 'command', 'sonner', 'radio-group']) {
        assert.doesNotMatch(read('src/components/ui/' + f + '.tsx'), /@base-ui/, f);
    }
    assert.match(read('src/components/ui/sheet.tsx'), /from ["'](radix-ui|@radix-ui\/react-dialog)["']/);
    assert.match(read('src/components/ui/radio-group.tsx'), /from ["'](radix-ui|@radix-ui\/react-radio-group)["']/);
    assert.match(read('src/components/ui/drawer.tsx'), /from ["']vaul["']/);
    assert.match(read('src/components/ui/command.tsx'), /from ["']cmdk["']/);
    assert.doesNotMatch(read('src/components/ui/sonner.tsx'), /next-themes/);
});

test('the button presses in 150 ms and keeps a 44 px coarse-pointer target in every size', () => {
    const b = read('src/components/ui/button.tsx');
    assert.match(b, /duration-150/);
    assert.match(b, /active:/);
    assert.match(b, /aria-busy:/);
    for (const s of ['default', 'sm', 'lg', 'icon']) {
        assert.match(b, new RegExp('\\b' + s + ':\\s*"[^"]*pointer-coarse:(?:h|size)-11'), s);
    }
    assert.doesNotMatch(b, /\bpx-3\b|\bgap-1\.5\b|\bpx-2\.5\b/);
});

test('tsconfig reads the JS model files and resolves @/', () => {
    const t = JSON.parse(read('tsconfig.json'));
    assert.equal(t.compilerOptions.allowJs, true);
    assert.deepEqual(t.compilerOptions.paths['@/*'], ['./src/*']);
});
