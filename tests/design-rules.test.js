'use strict';
// skills/fankeel-design/rules/: what holds across every module, and the
// precedence the guide, the mockup agent and the design skill state.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { designSkillText } = require('./design-skill-text.js');

const ROOT = path.join(__dirname, '..');
const RULES = path.join(ROOT, 'skills', 'fankeel-design', 'rules');
const MODULES = ['operate', 'saas', 'mobile-web', 'motion', 'a11y', 'data-extremes', 'screen-jobs', 'universal', 'landing', 'app'];
const TAGS = new Set(['interface-design', 'build-dashboard', 'better-layout', 'refactoring-ui', 'taste', 'impeccable', 'mobile-native', 'ios-hig', 'emil', 'animation-performance', 'addy-a11y', 'better-accessibility', 'wcag', 'break-ui', 'owasp', 'nist', 'govuk', 'nngroup', 'baymard', 'mdn', 'webdev', 'apg', 'material', 'primer', 'cloudscape', 'patternfly', 'github', 'linear', 'stripe', 'workbox', 'pleo', 'uxerflow', 'newspaper', 'menu-engineering', 'ux-snacks', 'ux-dose', 'designmotionhq']);
const read = (m) => fs.readFileSync(path.join(RULES, m + '.md'), 'utf8');

test('the modules exist and tag every rule from the known sources', () => {
    assert.deepEqual(fs.readdirSync(RULES).filter((f) => f.endsWith('.md')).sort(), MODULES.map((m) => m + '.md').sort());
    for (const m of MODULES) {
        for (const line of read(m).split('\n').filter((l) => l.startsWith('- '))) {
            const tag = line.match(/\[([a-z0-9-]+)\]\s*$/);
            assert.ok(tag && TAGS.has(tag[1]), `${m}: unknown or missing tag: ${line}`);
        }
    }
});

test('no module sets line-height or letter-spacing, and none draws from an excluded source', () => {
    for (const m of MODULES) {
        const text = read(m);
        assert.doesNotMatch(text, /line-height\s*:?\s*[\d.]/, m + ' sets a line-height');
        assert.doesNotMatch(text, /letter-spacing\s*:?\s*-?[\d.]/, m + ' sets a letter-spacing');
        assert.doesNotMatch(text, /transitions\.dev|ceorkm/i, m + ' names an excluded source');
    }
    const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]));
    for (const f of [...walk(path.join(ROOT, 'skills')), ...walk(path.join(ROOT, 'agents'))].filter((p) => p.endsWith('.md'))) {
        assert.doesNotMatch(fs.readFileSync(f, 'utf8'), /transitions\.dev/i, f + ' names transitions.dev');
    }
});

test('across the guide and every module, the only CJK line-heights are the guide\'s two', () => {
    const files = [path.join(ROOT, 'skills', 'fankeel-design', 'design-guide.md'), ...MODULES.map((m) => path.join(RULES, m + '.md'))];
    const hits = [];
    for (const f of files) {
        for (const line of fs.readFileSync(f, 'utf8').split('\n')) {
            if (/CJK/.test(line) && /line-height/.test(line) && /\d/.test(line)) hits.push({ f: path.basename(f), line });
        }
    }
    assert.deepEqual(hits.map((h) => h.f), ['design-guide.md', 'design-guide.md']);
    assert.match(hits[0].line, /1\.3 to 1\.4/);
    assert.match(hits[1].line, /1\.7 to 1\.8/);
});

test('the guide, the agent and the design skill say CJK type wins and name the modules', () => {
    const guide = fs.readFileSync(path.join(ROOT, 'skills', 'fankeel-design', 'design-guide.md'), 'utf8').replace(/\s+/g, ' ');
    assert.match(guide, /CJK text win over every rule module and every named skill/);
    const agent = fs.readFileSync(path.join(ROOT, 'agents', 'fankeel-mockup.md'), 'utf8').replace(/\s+/g, ' ');
    assert.match(agent, /skills\/fankeel-design\/rules\//);
    assert.match(agent, /CJK text win/);
    const design = designSkillText(ROOT).replace(/\s+/g, ' ');
    assert.match(design, /scripts\/design-traits\.js/);
    assert.match(design, /one `fankeel:fankeel-reviewer` per module/);
});
